import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { EncryptedFile, Prisma } from 'prisma/generated/client';
import { Readable } from 'stream';
import { AppNotFoundException } from '../../exceptions';
import { S3Service } from '../s3/s3.service';
import { FileTransformerService } from './file-transformer.service';
import { ImageProcessingService } from './image-processing.service';
import { IMAGE_PROCESSING_QUEUE } from './image-processing.constants';

export type ParentRef = {
  feedbackId?: string;
  refillId?: string;
  maintenanceId?: string;
  vehicleId?: string;
};

export type ImageProcessingJobData = {
  fileId: string;
  s3Key: string;
  originalName: string;
};

@Injectable()
export class FilesService {
  logger = new Logger(FilesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly transformer: FileTransformerService,
    private readonly imageProcess: ImageProcessingService,
    @InjectQueue(IMAGE_PROCESSING_QUEUE) private readonly imageQueue: Queue<ImageProcessingJobData>,
  ) {}

  DUMMY_CRYPTO = {
    encryptedDek: Buffer.alloc(32), // 32 bytes (DEK length)
    dekIv: Buffer.alloc(12), // 12 bytes
    dekAuthTag: Buffer.alloc(16), // 16 bytes
    fileIv: Buffer.alloc(12), // 12 bytes
    fileAuthTag: Buffer.alloc(16), // 16 bytes
  } as const;

  async getFile(
    fileId: string,
    userSession: UserSession,
  ): Promise<{ stream: Readable; mimeType: string; originalName: string }> {
    const file = await this.prisma.encryptedFile.findUnique({
      where: { id: fileId },
    });

    if (!file || !this.hasAccess(file, userSession)) {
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

    return { stream: s3Stream, mimeType: file.mimeType, originalName: file.originalName };
  }

  /**
   * Upload all files to S3 and create DB records inside the transaction.
   * - Images: uploaded as ORIGINAL with PENDING status (need background variant generation)
   * - Other files: uploaded as-is with READY status (no further processing needed)
   *
   * Returns only the PENDING image records that need background processing.
   * Call enqueueImageProcessing() with the result AFTER the transaction commits.
   */
  async uploadOriginalFiles(
    files: Express.Multer.File[],
    parentRef: ParentRef,
    tx: Prisma.TransactionClient,
  ): Promise<EncryptedFile[]> {
    const start = performance.now();
    if (!files.length) return [];

    const pendingImages: EncryptedFile[] = [];

    // Upload all files to S3 in parallel
    const uploads = await Promise.all(
      files.map(async (file) => {
        const fileType = this.transformer.getFileType(file.mimetype);
        const s3Key = await this.s3.upload(file.buffer);

        if (fileType === 'IMAGE') {
          const metadata = await this.imageProcess.getImageMetadata(file.buffer);
          return { file, s3Key, fileType, metadata } as const;
        }

        return { file, s3Key, fileType, metadata: null } as const;
      }),
    );

    // Create DB records inside the transaction
    for (const { file, s3Key, fileType, metadata } of uploads) {
      const isImage = fileType === 'IMAGE';

      const record = await tx.encryptedFile.create({
        data: {
          s3Key,
          originalName: file.originalname,
          mimeType: file.mimetype,
          sizeBytes: file.size,
          variant: 'ORIGINAL',
          processingStatus: isImage ? 'PENDING' : 'READY',
          imageWidth: metadata?.width,
          imageHeight: metadata?.height,
          ...parentRef,
          ...this.DUMMY_CRYPTO,
        },
      });

      if (isImage) {
        pendingImages.push(record);
      }
    }

    this.logger.log(
      `uploadOriginalFiles: ${files.length} file(s) (${pendingImages.length} images pending) in ${(performance.now() - start).toFixed(0)}ms`,
    );

    return pendingImages;
  }

  /**
   * Enqueue background processing jobs for PENDING image records.
   * Call this AFTER the transaction commits to avoid processing orphaned records.
   */
  async enqueueImageProcessing(records: EncryptedFile[]) {
    for (const record of records) {
      await this.imageQueue.add(
        'process-variants',
        {
          fileId: record.id,
          s3Key: record.s3Key,
          originalName: record.originalName,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 5000 },
        },
      );
    }
    this.logger.debug(`Enqueued ${records.length} image processing job(s)`);
  }

  /**
   * Background job: download original from S3, generate 3 WebP variants,
   * upload them, and update the DB. Called by the BullMQ processor.
   */
  async processAndFinalizeImage(data: ImageProcessingJobData) {
    const start = performance.now();
    const { fileId, s3Key, originalName } = data;

    // Download the original from S3
    const originalBuffer = await this.s3.downloadBuffer(s3Key);

    // Generate 3 variants + blurhash
    const processed = await this.imageProcess.processVariants(originalBuffer, originalName);

    const groupId = crypto.randomUUID();

    // Upload variants to S3 and create DB records
    await Promise.all(
      processed.variants.map(async (variant) => {
        const variantS3Key = await this.s3.upload(variant.buffer);
        await this.prisma.encryptedFile.create({
          data: {
            s3Key: variantS3Key,
            originalName,
            mimeType: variant.mimeType,
            sizeBytes: variant.sizeBytes,
            variant: variant.variant,
            processingStatus: 'READY',
            groupId,
            blurHash: processed.blurHash,
            imageWidth: variant.imageWidth,
            imageHeight: variant.imageHeight,
            // Copy parent ref from the original record
            ...(await this.getParentRef(fileId)),
            ...this.DUMMY_CRYPTO,
          },
        });
      }),
    );

    // Update the original record: set groupId, blurHash, and mark READY
    await this.prisma.encryptedFile.update({
      where: { id: fileId },
      data: {
        groupId,
        blurHash: processed.blurHash,
        processingStatus: 'READY',
      },
    });

    this.logger.log(
      `processAndFinalizeImage "${originalName}" completed in ${(performance.now() - start).toFixed(0)}ms`,
    );
  }

  private async getParentRef(fileId: string): Promise<ParentRef> {
    const file = await this.prisma.encryptedFile.findUniqueOrThrow({
      where: { id: fileId },
      select: { feedbackId: true },
    });
    return { feedbackId: file.feedbackId ?? undefined };
  }

  async deleteS3Files(files: { s3Key: string }[]) {
    const results = await Promise.allSettled(files.map((file) => this.s3.delete(file.s3Key)));
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn('Failed to delete S3 file', result.reason);
      }
    }
  }

  private hasAccess(file: EncryptedFile, userSession: UserSession): boolean {
    if (file.feedbackId) {
      return userSession.user.role === 'admin';
    }

    return false;
  }
}
