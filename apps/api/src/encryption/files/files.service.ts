import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { EncryptedFile, Prisma } from 'prisma/generated/client';
import { Readable } from 'stream';
import { AppNotFoundException } from '../../exceptions';
import { S3Service } from '../s3/s3.service';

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

    return { stream: s3Stream, mimeType: file.mimeType, originalName: file.originalName };
  }

  async attachFiles(files: Express.Multer.File[], parentRef: ParentRef, tx: Prisma.TransactionClient) {
    const uploadedFiles: EncryptedFileCreateInput[] = [];

    try {
      for (const file of files) {
        const s3Key = 'userFiles/' + crypto.randomUUID();

        const metadata = {
          s3Key: s3Key,
          originalName: file.originalname,
          mimeType: file.mimetype,
          sizeBytes: file.size,
        };

        const DUMMY_CRYPTO = {
          encryptedDek: Buffer.alloc(32), // 32 bytes (DEK length)
          dekIv: Buffer.alloc(12), // 12 bytes
          dekAuthTag: Buffer.alloc(16), // 16 bytes
          fileIv: Buffer.alloc(12), // 12 bytes
          fileAuthTag: Buffer.alloc(16), // 16 bytes
        } as const;

        await this.s3.upload(s3Key, file.buffer);
        uploadedFiles.push({
          ...metadata,
          ...DUMMY_CRYPTO,
          ...parentRef,
        });
      }

      await tx.encryptedFile.createMany({ data: uploadedFiles });
    } catch (error) {
      await Promise.allSettled(uploadedFiles.map(async (file) => this.s3.delete(file.s3Key)));
      this.logger.error('Failed to upload files', error);
      throw error;
    }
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
