import { Injectable } from "@nestjs/common";
import type { AdminFeedback, AdminFeedbackStatusInput } from "@repo/validation";
import { AppNotFoundException } from "src/exceptions";
import { PrismaService } from "src/prisma/prisma.service";
import { FilesService } from "src/media/files/files.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";

@Injectable()
export class AdminFeedbackService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly files: FilesService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  /*
    Every report, newest first. The triage view filters, searches and counts
    statuses on the client, so it needs the whole set; feedback stays small.
  */
  async list(): Promise<AdminFeedback[]> {
    const rows = await this.prisma.feedback.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { id: true, name: true, email: true, ...this.fileTransformer.DBSelect_UserImage() },
        },
        attachments: { select: this.fileTransformer.DBSelect_AssetWithFiles() },
      },
    });

    return rows.map(({ user: { externalImage, imageAsset, ...user }, attachments, ...feedback }) => ({
      ...feedback,
      user: { ...user, image: this.fileTransformer.resolveUserImage({ externalImage, imageAsset }) },
      files: this.fileTransformer.toMediaAssets(attachments),
    }));
  }

  async setStatus(feedbackId: string, { status }: AdminFeedbackStatusInput): Promise<void> {
    const { count } = await this.prisma.feedback.updateMany({ where: { id: feedbackId }, data: { status } });
    if (!count) throw new AppNotFoundException();
  }

  /*
    The attachments cascade with the report. Their S3 keys are read first so the
    objects go right away; the nightly orphan sweep would catch them otherwise.
  */
  async delete(feedbackId: string): Promise<void> {
    const feedback = await this.prisma.feedback.findUnique({
      where: { id: feedbackId },
      select: { attachments: { select: { files: { select: { s3Key: true } } } } },
    });
    if (!feedback) throw new AppNotFoundException();

    await this.prisma.feedback.delete({ where: { id: feedbackId } });

    const s3Files = feedback.attachments.flatMap((asset) => asset.files);
    if (s3Files.length) await this.files.deleteS3Files(s3Files);
  }
}
