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
import { ImageProcessingService } from '../image/image-processing.service';
import { IMAGE_PROCESSING_QUEUE } from '../image/image-processing.constants';
import { EncryptionService } from '../encryption.service';

export type ParentRef = {
  feedbackId?: string;
  // refillId?: string;
  // maintenanceId?: string;
  // vehicleId?: string;
};

export type ImageProcessingJobData = {
  fileId: string;
  s3Key: string;
  originalName: string;
};

export type FileUploadContext = {
  tx: Prisma.TransactionClient;
  connectFiles: (parentRef: ParentRef) => void;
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

    // Decrypt the file buffer
    const decryptStream = this.encryption.getDecryptStream(s3Stream, file);

    return { stream: decryptStream, mimeType: file.mimeType, originalName: file.originalName };
  }

  async uploadFile(file: Express.Multer.File) {
    const fileType = this.transformer.getFileType(file.mimetype);

    // Encrypt the file buffer
    const { encryptedBlob, ...encryptionData } = this.encryption.encryptBuffer(file.buffer);

    //   Upload the file to S3
    const s3Key = await this.s3.upload(encryptedBlob);

    // Get metadata
    let metadata = {
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    };

    if (fileType === 'IMAGE') metadata = { ...metadata, ...(await this.imageProcess.getImageMetadata(file.buffer)) };

    return {
      s3Key,
      ...metadata,
      ...encryptionData,
      fileType,
    };
  }

  /**
   * Wraps file uploads with a Prisma transaction and automatic S3 cleanup.
   * Handles the full lifecycle: S3 upload → DB insert → enqueue image processing.
   *
   * Usage:
   *   await this.files.withFileUpload(files, async ({ tx, connectFiles }) => {
   *     const entity = await tx.feedback.create({ data: { ... } });
   *     connectFiles({ feedbackId: entity.id });
   *   });
   */
  async withFileUpload(files: Express.Multer.File[], fn: (ctx: FileUploadContext) => Promise<void>): Promise<void> {
    if (!files.length) {
      // No files — just run the callback in a plain transaction
      await this.prisma.$transaction(async (tx) => {
        await fn({ tx, connectFiles: () => {} });
      });
      return;
    }

    const start = performance.now();

    // Upload all files to S3 in parallel (outside the transaction for speed)
    const uploads = await Promise.all(files.map((file) => this.uploadFile(file)));
    const s3Keys = uploads.map(({ s3Key }) => ({ s3Key }));

    let parentRef: ParentRef = {};
    const pendingImages: EncryptedFile[] = [];

    try {
      await this.prisma.$transaction(async (tx) => {
        // Let the caller create its entity and tell us how to connect the files
        await fn({
          tx,
          connectFiles: (ref) => {
            parentRef = ref;
          },
        });

        // Create DB records for all uploaded files
        for (const upload of uploads) {
          const { fileType, ...data } = upload;
          const isImage = fileType === 'IMAGE';

          const record = await tx.encryptedFile.create({
            data: {
              ...data,
              ...parentRef,
              variant: 'ORIGINAL',
              processingStatus: isImage ? 'PENDING' : 'READY',
            },
          });

          if (isImage) pendingImages.push(record);
        }
      });
    } catch (error) {
      // Transaction rolled back — clean up S3 objects
      await this.deleteS3Files(s3Keys);
      throw error;
    }

    this.logger.log(
      `withFileUpload: ${files.length} file(s) (${pendingImages.length} images pending) in ${(performance.now() - start).toFixed(0)}ms`,
    );

    // Enqueue background processing AFTER transaction commits
    if (pendingImages.length) {
      await this.enqueueImageProcessing(pendingImages);
    }
  }

  private async enqueueImageProcessing(records: EncryptedFile[]) {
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
   * encrypt + upload them, and update the DB atomically.
   * Called by the BullMQ processor.
   */
  async processAndFinalizeImage(record: EncryptedFile) {
    const start = performance.now();

    // Download and decrypt the original
    const encryptedBuffer = await this.s3.downloadBuffer(record.s3Key);
    const originalBuffer = this.encryption.decryptFile(encryptedBuffer, record);

    // Generate 3 WebP variants + blurhash
    const processed = await this.imageProcess.processVariants(originalBuffer, record.originalName);

    // Encrypt and upload each variant to S3
    const uploadedVariants = await Promise.all(
      processed.variants.map(async ({ buffer, ...variant }) => {
        const { encryptedBlob, ...encryptData } = this.encryption.encryptBuffer(buffer);
        const s3Key = await this.s3.upload(encryptedBlob);
        return { ...variant, s3Key, ...encryptData };
      }),
    );

    // Write all DB records atomically — safe to retry without duplicates
    const groupId = crypto.randomUUID();
    const parentRef = this.getParentRef(record);

    try {
      await this.prisma.$transaction([
        ...uploadedVariants.map((variant) =>
          this.prisma.encryptedFile.create({
            data: {
              originalName: record.originalName,
              blurHash: processed.blurHash,
              processingStatus: 'READY',
              groupId,
              ...variant,
              ...(parentRef.feedbackId && { feedback: { connect: { id: parentRef.feedbackId } } }),
            },
          }),
        ),
        this.prisma.encryptedFile.update({
          where: { id: record.id },
          data: { groupId, blurHash: processed.blurHash, processingStatus: 'READY' },
        }),
      ]);
    } catch (error) {
      // Transaction rolled back — clean up orphaned S3 objects
      await this.deleteS3Files(uploadedVariants);
      throw error;
    }

    this.logger.log(
      `processAndFinalizeImage "${record.originalName}" completed in ${(performance.now() - start).toFixed(0)}ms`,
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

  private hasAccess(file: EncryptedFile, userSession: UserSession): boolean {
    if (file.feedbackId) {
      return userSession.user.role === 'admin';
    }

    return false;
  }

  private getParentRef(file: EncryptedFile): ParentRef {
    return {
      feedbackId: file.feedbackId ?? undefined,
    };
  }
}
