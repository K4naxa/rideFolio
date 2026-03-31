import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type CreateFeedbackBodyType, Feedback } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';
import { FilesService } from '../encryption/files/files.service';
import { FileTransformerService } from '../encryption/files/file-transformer.service';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  async createFeedback(userSession: UserSession, dto: CreateFeedbackBodyType, files: Express.Multer.File[]) {
    await this.files.withFileUpload(files, async ({ tx, connectAssets }) => {
      const newFeedback = await tx.feedback.create({
        data: {
          userId: userSession.user.id,
          ...dto,
        },
      });

      connectAssets({ feedbackId: newFeedback.id });
    });
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const rawFeedback = await this.prisma.feedback.findMany({
      include: this.fileTransformer.DBInclude_NestedAssets(),
      orderBy: { createdAt: 'desc' },
    });

    return this.fileTransformer.transformManyEntitiesAssets(rawFeedback);
  }

  async deleteFeedback(feedbackId: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
      include: { assets: { include: { files: { select: { s3Key: true } } } } },
    });

    if (!feedback) throw new NotFoundException('Feedback with id: ' + feedbackId + ' Not found');

    // Collect all S3 keys across all assets and their files
    const s3Files = feedback.assets.flatMap((asset) => asset.files);

    await this.prisma.feedback.delete({ where: { id: feedbackId } });

    if (s3Files.length) {
      await this.files.deleteS3Files(s3Files);
    }
  }
}
