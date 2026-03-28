import { Injectable, Logger } from '@nestjs/common';
import { EncryptedFile } from 'prisma/generated/client';
import * as sharp from 'sharp';
import { encode } from 'blurhash';

const THUMBNAIL_WIDTH = 200;
const MEDIUM_WIDTH = 800;
const LARGE_WIDTH = 1920;
const BLURHASH_COMPONENT_X = 4;
const BLURHASH_COMPONENT_Y = 3;

export type ProcessedVariant = {
  buffer: Buffer;
  mimeType: string;
  sizeBytes: number;
  imageWidth: number;
  imageHeight: number;
  variant: EncryptedFile['variant'];
};

export type ProcessedImage = {
  groupId: string;
  blurHash: string;
  originalName: string;
  variants: ProcessedVariant[];
};

@Injectable()
export class ImageProcessingService {
  logger = new Logger(ImageProcessingService.name);
  /**
   * Process an uploaded image into 3 variants:
   *  - THUMBNAIL: 400px wide, WebP
   *  - MEDIUM: 800px wide, WebP
   *  - LARGE: 1920px wide, WebP
   *  - ORIGINAL: untouched, as uploaded
   *
   * Also generates a BlurHash from the thumbnail for instant placeholders.
   */
  async processImage(file: Express.Multer.File): Promise<ProcessedImage> {
    const start = performance.now();
    const time = (since: number) => `${(performance.now() - since).toFixed(0)}ms`;

    try {
      const groupId = crypto.randomUUID();

      // Decode once, share decoded pixels across all pipelines via clone()
      const resizeStart = performance.now();
      const source = sharp(file.buffer);
      const [thumbnail, medium, large, originalMeta] = await Promise.all([
        source
          .clone()
          .resize(THUMBNAIL_WIDTH, undefined, { withoutEnlargement: true })
          .webp({ quality: 80 })
          .toBuffer({ resolveWithObject: true }),
        source
          .clone()
          .resize(MEDIUM_WIDTH, undefined, { withoutEnlargement: true })
          .webp({ quality: 85 })
          .toBuffer({ resolveWithObject: true }),
        source
          .clone()
          .resize(LARGE_WIDTH, undefined, { withoutEnlargement: true })
          .webp({ quality: 90 })
          .toBuffer({ resolveWithObject: true }),
        source.clone().metadata(),
      ]);
      this.logger.debug(`  all resizes + metadata: ${time(resizeStart)}`);

      const blurhashStart = performance.now();
      const blurHash = await this.generateBlurHash(thumbnail.data);
      this.logger.debug(`  blurhash: ${time(blurhashStart)}`);

      this.logger.log(`processImage "${file.originalname}" (${(file.size / 1024).toFixed(0)}KB) total: ${time(start)}`);

      return {
        groupId,
        blurHash,
        originalName: file.originalname,
        variants: [
          {
            buffer: thumbnail.data,
            mimeType: 'image/webp',
            sizeBytes: thumbnail.info.size,
            imageWidth: thumbnail.info.width,
            imageHeight: thumbnail.info.height,
            variant: 'THUMBNAIL',
          },
          {
            buffer: medium.data,
            mimeType: 'image/webp',
            sizeBytes: medium.info.size,
            imageWidth: medium.info.width,
            imageHeight: medium.info.height,
            variant: 'MEDIUM',
          },
          {
            buffer: large.data,
            mimeType: 'image/webp',
            sizeBytes: large.info.size,
            imageWidth: large.info.width,
            imageHeight: large.info.height,
            variant: 'LARGE',
          },
          {
            buffer: file.buffer,
            mimeType: file.mimetype,
            sizeBytes: file.size,
            imageWidth: originalMeta.width ?? 0,
            imageHeight: originalMeta.height ?? 0,
            variant: 'ORIGINAL',
          },
        ],
      };
    } catch (error) {
      this.logger.error(`Failed to process "${file.originalname}" after ${time(start)}`, file);
      throw error;
    }
  }

  /**
   * Generate a BlurHash from an already-resized thumbnail buffer.
   * Decodes the WebP to raw RGBA (inexpensive at 200px), then encodes the blurhash.
   */
  private async generateBlurHash(thumbnailBuffer: Buffer): Promise<string> {
    const { data, info } = await sharp(thumbnailBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    return encode(new Uint8ClampedArray(data), info.width, info.height, BLURHASH_COMPONENT_X, BLURHASH_COMPONENT_Y);
  }
}
