import { Injectable, Logger } from '@nestjs/common';
import { type CreateFeedbackBodyType } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createFeedback(userSession: UserSession, dto: CreateFeedbackBodyType, files: Express.Multer.File[]) {
    // Files are already validated by FileValidationPipe (magic bytes + mimetype + size)
    if (files?.length) {
      // TODO: Upload files to S3 and store URLs in the database
      this.logger.warn(
        `S3 is not configured - received ${files.length} validated image(s) but not storing them. ` +
          'Image upload will be available once S3 storage is set up.',
      );
    }

    return this.prisma.feedback.create({
      data: {
        userId: userSession.user.id,
        type: dto.type,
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
