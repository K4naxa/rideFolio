import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { IMAGE_PROCESSING_QUEUE } from './image-processing.constants';
import { FilesService, ImageProcessingJobData } from './files.service';

@Processor(IMAGE_PROCESSING_QUEUE, { concurrency: 3 })
export class ImageProcessingProcessor extends WorkerHost {
  private readonly logger = new Logger(ImageProcessingProcessor.name);

  constructor(private readonly filesService: FilesService) {
    super();
  }

  async process(job: Job<ImageProcessingJobData>): Promise<void> {
    this.logger.log(`Processing job ${job.id} for "${job.data.originalName}"`);

    try {
      await this.filesService.processAndFinalizeImage(job.data);
    } catch (error) {
      this.logger.error(
        `Job ${job.id} failed (attempt ${job.attemptsMade + 1}/${job.opts.attempts ?? 1}): ${error instanceof Error ? error.message : error}`,
      );
      throw error;
    }
  }
}