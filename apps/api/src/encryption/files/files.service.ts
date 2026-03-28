import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { EncryptedFile, Prisma } from 'prisma/generated/client';
import { Readable } from 'stream';
import { AppNotFoundException } from '../../exceptions';
import { S3Service } from '../s3/s3.service';
import { FileTransformerService } from './file-transformer.service';
import { ImageProcessingService } from './image-processing.service';

type ParentRef = {
  feedbackId?: string;
  refillId?: string;
  maintenanceId?: string;
  vehicleId?: string;
};

type EncryptedFileCreateInput = Prisma.EncryptedFileCreateManyInput;

@Injectable()
export class FilesService {
  logger = new Logger(FilesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly transformer: FileTransformerService,
    private readonly imageProcess: ImageProcessingService,
  ) {}

  /** Max images processed in parallel — keeps peak memory manageable on the CAX21 */
  private readonly IMAGE_CONCURRENCY = 5;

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
   * Process files and upload to S3. Call this BEFORE starting a transaction.
   * Returns prepared DB records ready for insertion.
   */
  async prepareFiles(files: Express.Multer.File[]): Promise<EncryptedFileCreateInput[]> {
    const start = performance.now();
    const uploadedFiles: EncryptedFileCreateInput[] = [];

    try {
      const imageFiles: Express.Multer.File[] = [];

      for (const file of files) {
        const fileType = this.transformer.getFileType(file.mimetype);

        switch (fileType) {
          case 'IMAGE':
            imageFiles.push(file);
            break;
          case 'VIDEO':
            this.logger.warn('Video files are not supported yet');
            break;
          case 'AUDIO':
            this.logger.warn('Audio files are not supported yet');
            break;
          case 'PDF':
            this.logger.warn('PDF files are not supported yet');
            break;
          case 'OTHER':
            this.logger.warn('Other files are not supported yet');
            break;
          default:
            this.logger.error(`Something went wrong and we hit a default case in fileType switch`, file);
        }
      }

      if (imageFiles.length > 0) {
        const results = await this.processImagesWithConcurrency(imageFiles, this.IMAGE_CONCURRENCY);
        uploadedFiles.push(...results);
      }
    } catch (error) {
      await Promise.allSettled(uploadedFiles.map((file) => this.s3.delete(file.s3Key)));
      throw error;
    }

    this.logger.log(
      `prepareFiles: ${files.length} file(s), ${uploadedFiles.length} record(s) in ${(performance.now() - start).toFixed(0)}ms`,
    );
    return uploadedFiles;
  }

  /**
   * Process images in parallel with a concurrency limit.
   * Limits how many images are decoded/resized/uploaded simultaneously
   * to avoid memory spikes on resource-constrained environments.
   */
  private async processImagesWithConcurrency(
    files: Express.Multer.File[],
    concurrency: number,
  ): Promise<EncryptedFileCreateInput[]> {
    const results: EncryptedFileCreateInput[] = [];
    const executing = new Set<Promise<void>>();

    for (const file of files) {
      const task = this.uploadImageFile(file).then((uploaded) => {
        results.push(...uploaded);
      });

      const tracked = task.then(() => {
        executing.delete(tracked);
      });
      executing.add(tracked);

      if (executing.size >= concurrency) {
        await Promise.race(executing);
      }
    }

    await Promise.all(executing);
    return results;
  }

  /**
   * Insert pre-processed file records into the database. Call this INSIDE a transaction.
   * If insertion fails, cleans up the already-uploaded S3 objects.
   */
  async insertFiles(preparedFiles: EncryptedFileCreateInput[], parentRef: ParentRef, tx: Prisma.TransactionClient) {
    const start = performance.now();
    try {
      const filesWithParent = preparedFiles.map((file) => ({
        ...file,
        ...parentRef,
      }));

      await tx.encryptedFile.createMany({
        data: filesWithParent,
        skipDuplicates: true,
      });

      this.logger.log(`insertFiles: ${preparedFiles.length} record(s) in ${(performance.now() - start).toFixed(0)}ms`);
    } catch (error) {
      await Promise.allSettled(preparedFiles.map((file) => this.s3.delete(file.s3Key)));
      throw error;
    }
  }

  /**
   * Processes an image file and uploads all variants to S3
   * Creates THUMBNAIL, MEDIUM, LARGE, and ORIGINAL variants
   * @returns Array of EncryptedFileCreateInput objects ready for database insertion
   */
  private async uploadImageFile(image: Express.Multer.File): Promise<EncryptedFileCreateInput[]> {
    // Create variants and blurhash from the image
    const processed = await this.imageProcess.processImage(image);

    // Encryption logic goes here
    const encryptedVariants = processed.variants.map((variant) => ({
      ...this.DUMMY_CRYPTO,
      ...variant,
    }));

    // Upload all variants to S3 in parallel
    const s3Start = performance.now();
    const uploadPromises = encryptedVariants.map(async (variant) => {
      const s3Key = await this.s3.upload(variant.buffer);
      return {
        s3Key,
        originalName: processed.originalName,
        groupId: processed.groupId,
        blurHash: processed.blurHash,
        mimeType: variant.mimeType,
        sizeBytes: variant.sizeBytes,
        imageWidth: variant.imageWidth,
        imageHeight: variant.imageHeight,
        variant: variant.variant,
        ...this.DUMMY_CRYPTO,
      };
    });

    const results = await Promise.all(uploadPromises);
    this.logger.debug(
      `S3 upload (${encryptedVariants.length} variants): ${(performance.now() - s3Start).toFixed(0)}ms`,
    );
    return results;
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
