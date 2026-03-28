import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { IMAGE_PROCESSING_QUEUE } from './image-processing.constants';
import { FilesService, ImageProcessingJobData } from '../files/files.service';
import { PrismaService } from '../../prisma/prisma.service';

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

    const record = await this.prisma.encryptedFile.findUnique({
      where: { id: job.data.fileId },
    });

    // Record was deleted before we got to it (e.g. parent feedback deleted) — skip silently
    if (!record) {
      this.logger.warn(`Job ${job.id}: file ${job.data.fileId} no longer exists, skipping`);
      return;
    }

    // Already processed (e.g. duplicate job) — skip
    if (record.processingStatus !== 'PENDING') {
      this.logger.warn(`Job ${job.id}: file ${job.data.fileId} is ${record.processingStatus}, skipping`);
      return;
    }

    await this.filesService.processAndFinalizeImage(record);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job<ImageProcessingJobData>, error: Error) {
    this.logger.error(`Job ${job.id} failed (attempt ${job.attemptsMade}/${job.opts.attempts ?? 1}): ${error.message}`);

    // Final attempt exhausted — mark as FAILED so the image doesn't stay PENDING forever
    if (job.attemptsMade >= (job.opts.attempts ?? 1)) {
      try {
        await this.prisma.encryptedFile.update({
          where: { id: job.data.fileId },
          data: { processingStatus: 'FAILED' },
        });
        this.logger.error(`Job ${job.id}: marked file ${job.data.fileId} as FAILED after exhausting retries`);
      } catch {
        // Record may have been deleted — nothing to mark
        this.logger.warn(`Job ${job.id}: could not mark file ${job.data.fileId} as FAILED (possibly deleted)`);
      }
    }
  }
}
