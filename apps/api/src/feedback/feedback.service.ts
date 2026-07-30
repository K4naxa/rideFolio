import { Injectable, Logger, NotFoundException } from "@nestjs/common";
import { type FeedbackBodyInput, Feedback } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { FilesService } from "../media/files/files.service";
import { FileTransformerService } from "../media/files/file-transformer.service";

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  async createFeedback(
    userSession: UserSession,
    dto: FeedbackBodyInput,
    files: Express.Multer.File[],
  ) {
    await this.files.withFileUpload(files, async ({ tx }) => {
      const feedback = await tx.feedback.create({
        data: { userId: userSession.user.id, ...dto },
      });
      return {
        parentType: "FEEDBACK" as const,
        parentId: feedback.id,
        accessScope: "ADMIN_ONLY" as const,
      };
    });
  }

  async getAllFeedback(): Promise<Feedback[]> {
    const rawFeedback = await this.prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
    });

    // Query assets by parentType+parentId (no direct relation)
    const feedbackIds = rawFeedback.map((f) => f.id);
    const assets = await this.prisma.mediaAsset.findMany({
      where: { parentType: "FEEDBACK", parentId: { in: feedbackIds } },
      select: {
        ...this.fileTransformer.DBSelect_AssetWithFiles(),
        parentId: true,
      },
    });

    // Prisma.GroupModel assets by feedbackId
    const assetsByFeedbackId = new Map<string, typeof assets>();
    for (const asset of assets) {
      const existing = assetsByFeedbackId.get(asset.parentId) ?? [];
      existing.push(asset);
      assetsByFeedbackId.set(asset.parentId, existing);
    }

    return rawFeedback.map((feedback) => ({
      ...feedback,
      files: this.fileTransformer.toMediaAssets(
        assetsByFeedbackId.get(feedback.id) ?? [],
      ),
    }));
  }

  async deleteFeedback(feedbackId: string) {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
    });

    if (!feedback)
      throw new NotFoundException(
        "Feedback with id: " + feedbackId + " Not found",
      );

    // Find assets by parentType+parentId (no direct relation)
    const assets = await this.prisma.mediaAsset.findMany({
      where: { parentType: "FEEDBACK", parentId: feedbackId },
      include: { files: { select: { s3Key: true } } },
    });

    const s3Files = assets.flatMap((asset) => asset.files);

    // Delete assets, then feedback (no FK cascade)
    await this.prisma.$transaction([
      this.prisma.mediaAsset.deleteMany({
        where: { parentType: "FEEDBACK", parentId: feedbackId },
      }),
      this.prisma.feedback.delete({ where: { id: feedbackId } }),
    ]);

    if (s3Files.length) {
      await this.files.deleteS3Files(s3Files);
    }
  }
}
