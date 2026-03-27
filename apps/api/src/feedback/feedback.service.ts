import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type CreateFeedbackBodyType, Feedback } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';
import { S3Service } from 'src/encryption/s3/s3.service';
import { FilesService } from '../encryption/files/files.service';
import { FileTransformerService } from '../encryption/files/file-transformer.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
    private readonly fileTransformer: FileTransformerService,
    private readonly s3: S3Service,
  ) {}

  async createFeedback(userSession: UserSession, dto: CreateFeedbackBodyType, files: Express.Multer.File[]) {
    await this.prisma.$transaction(async (tx) => {
      const newFeedback = await tx.feedback.create({
        data: {
          userId: userSession.user.id,
          ...dto,
        },
      });

      if (files?.length) {
        await this.files.attachFiles(files, { feedbackId: newFeedback.id }, tx);
      }
    });
    if (files?.length) {
      for (const file of files) {
        const key = `test/${crypto.randomUUID()}-${file.originalname}`;
        await this.s3.upload(key, file.buffer);
        this.logger.log(`Uploaded ${file.originalname} to S3 as ${key} (${file.size} bytes)`);
      }
    }
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const rawFeedback = await this.prisma.feedback.findMany({
      include: this.fileTransformer.DBInclude_NestedEncryptedFiles(),
      orderBy: { createdAt: 'desc' },
    });

    return rawFeedback.map((feedback) => {
      return {
        ...feedback,
        files: this.fileTransformer.toFileAttachments(feedback.encryptedFiles),
      };
    });
  }
}
