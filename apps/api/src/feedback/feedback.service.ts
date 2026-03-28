import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { type CreateFeedbackBodyType, Feedback } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { EncryptedFile } from 'prisma/generated/client';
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
    let pendingImages: EncryptedFile[] = [];

    await this.prisma.$transaction(async (tx) => {
      const newFeedback = await tx.feedback.create({
        data: {
          userId: userSession.user.id,
          ...dto,
        },
      });

      if (files?.length) {
        pendingImages = await this.files.uploadOriginalFiles(files, { feedbackId: newFeedback.id }, tx);
      }
    });

    // Enqueue background processing AFTER transaction commits
    if (pendingImages.length) {
      await this.files.enqueueImageProcessing(pendingImages);
    }
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const rawFeedback = await this.prisma.feedback.findMany({
      include: this.fileTransformer.DBInclude_NestedEncryptedFiles(),
      orderBy: { createdAt: 'desc' },
    });

    return this.fileTransformer.transformManyEntitiesFiles(rawFeedback);
  }

  async deleteFeedback(feedbackId: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
      include: { encryptedFiles: { select: { s3Key: true } } },
    });

    if (!feedback) throw new NotFoundException('Feedback with id: ' + feedbackId + ' Not found');

    const s3Files = feedback.encryptedFiles;

    await this.prisma.feedback.delete({ where: { id: feedbackId } });

    if (s3Files.length) {
      await this.files.deleteS3Files(s3Files);
    }
  }
}
