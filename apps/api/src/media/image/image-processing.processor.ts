import { OnWorkerEvent, Processor, WorkerHost } from "@nestjs/bullmq";
import { Logger } from "@nestjs/common";
import { Job } from "bullmq";
import { IMAGE_PROCESSING_QUEUE } from "./image-processing.constants";
import { FilesService, ImageProcessingJobData } from "../files/files.service";
import { PrismaService } from "../../prisma/prisma.service";

@Processor(IMAGE_PROCESSING_QUEUE, { concurrency: 3 })
export class ImageProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessingProcessor.name);

  constructor(
    private readonly filesService: FilesService,
    private readonly prisma: PrismaService,
  ) {
    super();
  }

  async process(job: Job<ImageProcessingJobData>): Promise<void> {
    this.logger.log(`Processing job ${job.id} for "${job.data.originalName}"`);

    const asset = await this.prisma.mediaAsset.findUnique({
      where: { id: job.data.assetId },
    });

    // Asset was deleted before we got to it (e.g., parent feedback deleted) — skip silently
    if (!asset) {
      this.logger.warn(
        `Job ${job.id}: asset ${job.data.assetId} no longer exists, skipping`,
      );
      return;
    }

    // Already processed (e.g., duplicate job) — skip
    if (asset.processingStatus !== "PENDING") {
      this.logger.warn(
        `Job ${job.id}: asset ${job.data.assetId} is ${asset.processingStatus}, skipping`,
      );
      return;
    }

    const originalFile = await this.prisma.mediaFile.findUnique({
      where: { id: job.data.originalFileId },
    });

    if (!originalFile) {
      this.logger.warn(
        `Job ${job.id}: original file ${job.data.originalFileId} no longer exists, skipping`,
      );
      return;
    }

    await this.filesService.processAndFinalizeImage(asset, originalFile);
  }

  @OnWorkerEvent("failed")
  async onFailed(job: Job<ImageProcessingJobData>, error: Error) {
    this.logger.error(
      `Job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts ?? 1}): ${error.message}`,
    );

    // Final attempt exhausted — mark as FAILED so the image doesn't stay PENDING forever
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      try {
        await this.prisma.mediaAsset.update({
          where: { id: job.data.assetId },
          data: { processingStatus: "FAILED" },
        });
        this.logger.error(
          `Job ${job.id}: marked asset ${job.data.assetId} as FAILED after exhausting retries`,
        );
      } catch {
        // Asset may have been deleted — nothing to mark
        this.logger.warn(
          `Job ${job.id}: could not mark asset ${job.data.assetId} as FAILED (possibly deleted)`,
        );
      }
    }
  }
}
