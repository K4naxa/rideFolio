import { Injectable, Logger } from '@nestjs/common';
import { type CreateFeedbackBodyType } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';
import { S3Service } from 'src/encryption/s3/s3.service';
import { FilesService } from '../encryption/files/files.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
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

    return this.prisma.feedback.create({
      data: {
        userId: userSession.user.id,
        message: dto.message,
      },
    });
  }

  getAllFeedback() {
    return this.prisma.feedback.findMany({
      orderBy: { createdAt: 'desc' },
    });
  }

  getUserFeedback(userSession: UserSession) {
    return this.prisma.feedback.findMany({
      where: { userId: userSession.user.id },
      orderBy: { createdAt: 'desc' },
    });
  }
}
