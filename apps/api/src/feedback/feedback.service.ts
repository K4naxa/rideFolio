import { Injectable, Logger } from '@nestjs/common';
import { type CreateFeedbackBodyType } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(private readonly prisma: PrismaService) {}

  async createFeedback(userSession: UserSession, dto: CreateFeedbackBodyType) {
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
