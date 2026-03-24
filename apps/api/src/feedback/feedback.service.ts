import { Injectable, Logger } from '@nestjs/common';
import { CreateFeedbackSchemaType } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createFeedback(userSession: UserSession, dto: CreateFeedbackSchemaType) {
    // TODO: Implement S3 image upload when storage is configured
    if (dto.images && dto.images.length > 0) {
      this.logger.warn(
        `S3 is not configured - received ${dto.images.length} image(s) but storing empty array. ` +
          'Image upload will be available once S3 storage is set up.',
      );
    }

    return this.prisma.feedback.create({
      data: {
        userId: userSession.user.id,
        type: dto.type,
        title: dto.title,
        message: dto.message,
        images: [], // TODO: Store actual image URLs once S3 is configured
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
