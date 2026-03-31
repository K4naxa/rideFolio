import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { MediaAsset, MediaFile, Prisma } from 'prisma/generated/client';
import { Readable } from 'stream';
import { AppNotFoundException } from '../../exceptions';
import { S3Service } from '../s3/s3.service';
import { FileTransformerService } from './file-transformer.service';
import { ImageProcessingService } from '../image/image-processing.service';
import { IMAGE_PROCESSING_QUEUE } from '../image/image-processing.constants';
import { EncryptionService } from '../encryption.service';

export type ParentRef = {
  feedbackId?: string;
  // vehicleId?: string;
};

export type ImageProcessingJobData = {
  assetId: string;
  originalFileId: string;
  s3Key: string;
  originalName: string;
};

export type FileUploadContext = {
  tx: Prisma.TransactionClient;
  connectAssets: (parentRef: ParentRef) => void;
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
    @InjectQueue(IMAGE_PROCESSING_QUEUE) private readonly imageQueue: Queue<ImageProcessingJobData>,
  ) {}

  async getFile(
    fileId: string,
    userSession: UserSession,
  ): Promise<{ stream: Readable; mimeType: string; originalName: string }> {
    const file = await this.prisma.mediaFile.findUnique({
      where: { id: fileId },
      include: { asset: true },
    });

    if (!file || !this.hasAccess(file.asset, userSession)) {
      throw new AppNotFoundException();
    }

    let s3Stream: Readable;

    try {
      s3Stream = await this.s3.downloadStream(file.s3Key);
    } catch (error) {
      if (error instanceof Error && error.name === 'NoSuchKey') {
        this.logger.warn(`S3 object missing for file ${fileId} (key: ${file.s3Key})`);
        throw new AppNotFoundException();
      }
      throw error;
    }

    // Decrypt the file buffer
    const decryptStream = this.encryption.getDecryptStream(s3Stream, file);

    return { stream: decryptStream, mimeType: file.mimeType, originalName: file.asset.originalName };
  }

  async uploadFile(file: Express.Multer.File) {
    const assetType = this.transformer.getAssetType(file.mimetype);

    // Encrypt the file buffer
    const { encryptedBlob, ...encryptionData } = this.encryption.encryptBuffer(file.buffer);

    // Upload the file to S3
    const s3Key = await this.s3.upload(encryptedBlob);

    // Get metadata
    let metadata: { width?: number; height?: number } = {};
    if (assetType === 'IMAGE') {
      metadata = await this.imageProcess.getImageMetadata(file.buffer);
    }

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
   * Wraps file uploads with a Prisma transaction and automatic S3 cleanup.
   * Handles the full lifecycle: S3 upload → DB insert → enqueue image processing.
   *
   * Usage:
   *   await this.files.withFileUpload(files, async ({ tx, connectAssets }) => {
   *     const entity = await tx.feedback.create({ data: { ... } });
   *     connectAssets({ feedbackId: entity.id });
   *   });
   */
  async withFileUpload(files: Express.Multer.File[], fn: (ctx: FileUploadContext) => Promise<void>): Promise<void> {
    if (!files.length) {
      // No files — just run the callback in a plain transaction
      await this.prisma.$transaction(async (tx) => {
        await fn({ tx, connectAssets: () => {} });
      });
      return;
    }

    const start = performance.now();

    // Upload all files to S3 in parallel (outside the transaction for speed)
    const uploads = await Promise.all(files.map((file) => this.uploadFile(file)));
    const s3Keys = uploads.map(({ s3Key }) => ({ s3Key }));

    let parentRef: ParentRef = {};
    const pendingAssets: { assetId: string; originalFileId: string; s3Key: string; originalName: string }[] = [];

    try {
      await this.prisma.$transaction(async (tx) => {
        // Let the caller create its entity and tell us how to connect the assets
        await fn({
          tx,
          connectAssets: (ref) => {
            parentRef = ref;
          },
        });

        // Create MediaAsset + MediaFile records for each uploaded file
        for (const upload of uploads) {
          const { assetType, s3Key, originalName, mimeType, sizeBytes, width, height, ...encryptionData } = upload;
          const isImage = assetType === 'IMAGE';

          const asset = await tx.mediaAsset.create({
            data: {
              assetType,
              originalName,
              mimeType,
              sizeBytes,
              processingStatus: isImage ? 'PENDING' : 'READY',
              ...parentRef,
              files: {
                create: {
                  s3Key,
                  mimeType,
                  sizeBytes,
                  variant: 'ORIGINAL',
                  width: width ?? null,
                  height: height ?? null,
                  ...encryptionData,
                },
              },
            },
            include: { files: true },
          });

          if (isImage) {
            pendingAssets.push({
              assetId: asset.id,
              originalFileId: asset.files[0].id,
              s3Key,
              originalName,
            });
          }
        }
      });
    } catch (error) {
      // Transaction rolled back — clean up S3 objects
      await this.deleteS3Files(s3Keys);
      throw error;
    }

    this.logger.log(
      `withFileUpload: ${files.length} file(s) (${pendingAssets.length} images pending) in ${(performance.now() - start).toFixed(0)}ms`,
    );

    // Enqueue background processing AFTER transaction commits
    if (pendingAssets.length) {
      await this.enqueueImageProcessing(pendingAssets);
    }
  }

  private async enqueueImageProcessing(pendingAssets: ImageProcessingJobData[]) {
    for (const job of pendingAssets) {
      await this.imageQueue.add('process-variants', job, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      });
    }
    this.logger.debug(`Enqueued ${pendingAssets.length} image processing job(s)`);
  }

  /**
   * Background job: download original from S3, generate 3 WebP variants,
   * encrypt and upload them, and update the DB atomically.
   * Called by the BullMQ processor.
   */
  async processAndFinalizeImage(asset: MediaAsset, originalFile: MediaFile) {
    const start = performance.now();

    // Download and decrypt the original
    const encryptedBuffer = await this.s3.downloadBuffer(originalFile.s3Key);
    const originalBuffer = this.encryption.decryptFile(encryptedBuffer, originalFile);

    // Generate 3 WebP variants + blurhash
    const processed = await this.imageProcess.processVariants(originalBuffer, asset.originalName);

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
        // Create variant MediaFile rows under the same asset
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
          data: { blurHash: processed.blurHash, processingStatus: 'READY' },
        }),
      ]);
    } catch (error) {
      // Transaction rolled back — clean up orphaned S3 objects
      await this.deleteS3Files(uploadedVariants);
      throw error;
    }

    this.logger.log(
      `processAndFinalizeImage "${asset.originalName}" completed in ${(performance.now() - start).toFixed(0)}ms`,
    );
  }

  async deleteS3Files(files: { s3Key: string }[]) {
    const results = await Promise.allSettled(files.map((file) => this.s3.delete(file.s3Key)));
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn('Failed to delete S3 file', result.reason);
      }
    }
  }

  private hasAccess(asset: MediaAsset, userSession: UserSession): boolean {
    if (asset.feedbackId) {
      return userSession.user.role === 'admin';
    }

    return false;
  }

  private getParentRef(asset: MediaAsset): ParentRef {
    return {
      feedbackId: asset.feedbackId ?? undefined,
    };
  }
}
