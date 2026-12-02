import { Injectable, Logger } from "@nestjs/common";
import { InjectQueue } from "@nestjs/bullmq";
import { Queue } from "bullmq";
import { PrismaService } from "src/prisma/prisma.service";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { Prisma } from "prisma/generated/client";
import { Readable } from "stream";
import { AppBadRequestException, AppNotFoundException } from "src/exceptions";
import { S3Service } from "../s3/s3.service";
import { FileTransformerService } from "./file-transformer.service";
import { FileAccessPrisma } from "./file-access.prisma";
import {
  IMAGE_PRESETS,
  ImageProcessingService,
  MAX_INPUT_PIXELS,
  type ImagePreset,
} from "../image/image-processing.service";
import { IMAGE_PROCESSING_QUEUE } from "../image/image-processing.constants";
import { EncryptionService } from "../encryption/encryption.service";

// Only a vehicle-paid file carries an owner id; PLATFORM never does.
export type AssetRef = (
  { storageOwnerType: "VEHICLE"; storageOwnerId: string } | { storageOwnerType: "PLATFORM"; storageOwnerId?: never }
) & {
  // The record the files belong to; they cascade with it.
  serviceRecordId?: string;
  serviceItemId?: string;
  feedbackId?: string;
};

export type ImageProcessingJobData = {
  assetId: string;
  originalFileId: string;
  s3Key: string;
  originalName: string;
  preset: ImagePreset;
};

@Injectable()
export class FilesService {
  logger = new Logger(FilesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly transformer: FileTransformerService,
    private readonly imageProcess: ImageProcessingService,
    private readonly encryption: EncryptionService,
    @InjectQueue(IMAGE_PROCESSING_QUEUE)
    private readonly imageQueue: Queue<ImageProcessingJobData>,
  ) {}

  async getFile(
    fileId: string,
    userSession: UserSession,
  ): Promise<{ stream: Readable; mimeType: string; originalName: string }> {
    const file = await this.prisma.mediaFile.findFirst({
      where: { id: fileId, asset: FileAccessPrisma.forUser(userSession.user) },
      include: { asset: true },
    });

    if (!file) {
      throw new AppNotFoundException();
    }

    let s3Stream: Readable;

    try {
      s3Stream = await this.s3.downloadStream(file.s3Key);
    } catch (error) {
      if (error instanceof Error && error.name === "NoSuchKey") {
        this.logger.warn(`S3 object missing for file ${fileId} (key: ${file.s3Key})`);
        throw new AppNotFoundException();
      }
      throw error;
    }

    // Decrypt the file buffer
    const decryptStream = this.encryption.getDecryptStream(s3Stream, file);

    return {
      stream: decryptStream,
      mimeType: file.mimeType,
      originalName: file.asset.originalName,
    };
  }

  async uploadFile(file: Express.Multer.File) {
    const assetType = this.transformer.getAssetType(file.mimetype);

    // Get metadata, and reject oversized images before anything is stored
    let metadata: { width?: number; height?: number } = {};
    if (assetType === "IMAGE") {
      const { width, height } = await this.imageProcess.getImageMetadata(file.buffer);
      metadata = { width, height };
      if (width * height > MAX_INPUT_PIXELS) {
        throw AppBadRequestException.fieldError(
          file.fieldname,
          `"${file.originalname}" is too large. Images can be at most ${MAX_INPUT_PIXELS / 1_000_000} megapixels.`,
        );
      }
    }

    // Encrypt the file buffer
    const { encryptedBlob, ...encryptionData } = this.encryption.encryptBuffer(file.buffer);

    // Upload the file to S3
    const s3Key = await this.s3.upload(encryptedBlob);

    return {
      s3Key,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      ...metadata,
      ...encryptionData,
      assetType,
    };
  }

  /**
   * Runs `fn` in a transaction with `files` already in S3, and returns what `fn` returns.
   * Inside it, `attach(files, ref, preset?)` creates an asset per file and returns their ids in order.
   * `preset` picks which image sizes are kept (IMAGE_PRESETS); it defaults to ATTACHMENT.
   * If anything throws, the transaction rolls back and every uploaded key is deleted.
   * Files never attached are deleted after commit. Images are queued for variants after commit.
   *
   * Usage:
   *   await this.files.withUploads(files, async (tx, attach) => {
   *     const feedback = await tx.feedback.create({ data: { ... } });
   *     await attach(files, { storageOwnerType: 'PLATFORM', feedbackId: feedback.id });
   *   });
   */
  async withUploads<T>(
    files: Express.Multer.File[],
    fn: (
      tx: Prisma.TransactionClient,
      attach: (files: Express.Multer.File[], ref: AssetRef, preset?: ImagePreset) => Promise<string[]>,
    ) => Promise<T>,
  ): Promise<T> {
    const start = performance.now();

    // Upload to S3 before the transaction, so it doesn't hold a connection while bytes move.
    const uploads = await Promise.all(files.map((file) => this.uploadFile(file)));
    const unattached = new Map(files.map((file, i) => [file, uploads[i]!]));
    const pendingImages: ImageProcessingJobData[] = [];

    let result: T;
    try {
      result = await this.prisma.$transaction((tx) =>
        fn(tx, async (toAttach, ref, preset = "ATTACHMENT") => {
          const assetIds: string[] = [];
          for (const file of toAttach) {
            const upload = unattached.get(file);
            // Two assets on one key would delete each other's bytes, so a file attaches once.
            if (!upload)
              throw new Error(`attach: "${file.originalname}" was not passed to withUploads or is already attached`);
            unattached.delete(file);
            assetIds.push(await this.createAsset(tx, upload, ref, preset, pendingImages));
          }
          return assetIds;
        }),
      );
    } catch (error) {
      await this.deleteS3Files(uploads);
      throw error;
    }

    await this.deleteS3Files([...unattached.values()]);

    if (files.length) {
      this.logger.log(
        `withUploads: ${files.length} file(s) (${pendingImages.length} images pending) in ${(performance.now() - start).toFixed(0)}ms`,
      );
    }
    if (pendingImages.length) {
      await this.enqueueImageProcessing(pendingImages);
    }
    return result;
  }

  private async createAsset(
    tx: Prisma.TransactionClient,
    upload: Awaited<ReturnType<FilesService["uploadFile"]>>,
    ref: AssetRef,
    preset: ImagePreset,
    pendingImages: ImageProcessingJobData[],
  ): Promise<string> {
    const { assetType, s3Key, originalName, mimeType, sizeBytes, width, height, ...encryptionData } = upload;
    const isImage = assetType === "IMAGE";

    const asset = await tx.mediaAsset.create({
      data: {
        assetType,
        originalName,
        mimeType,
        sizeBytes,
        processingStatus: isImage ? "PENDING" : "READY",
        ...ref,
        files: {
          create: {
            s3Key,
            mimeType,
            sizeBytes,
            variant: "ORIGINAL",
            width: width ?? null,
            height: height ?? null,
            ...encryptionData,
          },
        },
      },
      include: { files: true },
    });

    const originalFile = asset.files[0];
    if (isImage && originalFile) {
      pendingImages.push({ assetId: asset.id, originalFileId: originalFile.id, s3Key, originalName, preset });
    }
    return asset.id;
  }

  private async enqueueImageProcessing(pendingAssets: ImageProcessingJobData[]) {
    for (const job of pendingAssets) {
      await this.imageQueue.add("process-variants", job, {
        attempts: 3,
        backoff: { type: "exponential", delay: 5000 },
      });
    }
    this.logger.debug(`Enqueued ${pendingAssets.length} image processing job(s)`);
  }

  /**
   * Background job: download original from S3, generate the preset's WebP variants,
   * encrypt and upload them, and update the DB atomically. Presets that don't keep the
   * original delete it here; until then it is the fallback every variant slot shows.
   * Called by the BullMQ processor.
   */
  async processAndFinalizeImage(
    asset: Prisma.MediaAssetModel,
    originalFile: Prisma.MediaFileModel,
    preset: ImagePreset,
  ) {
    const start = performance.now();
    const { variants, keepOriginal } = IMAGE_PRESETS[preset];

    // Download and decrypt the original
    const encryptedBuffer = await this.s3.downloadBuffer(originalFile.s3Key);
    const originalBuffer = this.encryption.decryptFile(encryptedBuffer, originalFile);

    // Generate the preset's WebP variants + blurhash
    const processed = await this.imageProcess.processVariants(originalBuffer, asset.originalName, variants);

    // Encrypt and upload each variant to S3
    const uploadedVariants = await Promise.all(
      processed.variants.map(async ({ buffer, ...variant }) => {
        const { encryptedBlob, ...encryptData } = this.encryption.encryptBuffer(buffer);
        const s3Key = await this.s3.upload(encryptedBlob);
        return { ...variant, s3Key, ...encryptData };
      }),
    );

    try {
      await this.prisma.$transaction([
        // Create variant Prisma.MediaFileModel rows under the same asset
        ...uploadedVariants.map((variant) =>
          this.prisma.mediaFile.create({
            data: {
              assetId: asset.id,
              ...variant,
            },
          }),
        ),
        // Mark asset as READY with blurHash
        this.prisma.mediaAsset.update({
          where: { id: asset.id },
          data: { blurHash: processed.blurHash, processingStatus: "READY" },
        }),
        // deleteMany, so an already-missing row doesn't fail the whole transaction
        ...(keepOriginal ? [] : [this.prisma.mediaFile.deleteMany({ where: { id: originalFile.id } })]),
      ]);
    } catch (error) {
      // Transaction rolled back — always clean up the orphaned S3 objects we just uploaded.
      await this.deleteS3Files(uploadedVariants);

      // The asset (or its parent) may have been deleted between the processor's
      // initial existence check and the moment this transaction committed. When
      // that happens, Postgres rejects the Prisma.MediaFileModel inserts with a foreign-key
      // violation (Prisma error code "P2003").

      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === "P2003") {
          this.logger.warn(`parent media asset no longer exists, skipping  ${uploadedVariants.length} variant(s))`);
          return;
        }
      }
      throw error;
    }

    if (!keepOriginal) {
      await this.deleteS3Files([originalFile]);
    }

    this.logger.log(
      `processAndFinalizeImage "${asset.originalName}" completed in ${(performance.now() - start).toFixed(0)}ms`,
    );
  }

  async deleteS3Files(files: { s3Key: string }[]) {
    const results = await Promise.allSettled(files.map((file) => this.s3.delete(file.s3Key)));
    for (const result of results) {
      if (result.status === "rejected") {
        this.logger.warn("Failed to delete S3 file", result.reason);
      }
    }
  }
}
