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
    try {
      const groupId = crypto.randomUUID();

      const thumbnailBuffer = await sharp(file.buffer)
        .resize(THUMBNAIL_WIDTH, undefined, { withoutEnlargement: true })
        .webp({ quality: 80 })
        .toBuffer();
      const mediumBuffer = await sharp(file.buffer)
        .resize(MEDIUM_WIDTH, undefined, { withoutEnlargement: true })
        .webp({ quality: 85 })
        .toBuffer();
      const largeBuffer = await sharp(file.buffer)
        .resize(LARGE_WIDTH, undefined, { withoutEnlargement: true })
        .webp({ quality: 90 })
        .toBuffer();

      const blurHash = await this.generateBlurHash(thumbnailBuffer);

      return {
        groupId,
        blurHash,
        originalName: file.originalname,
        variants: [
          { buffer: thumbnailBuffer, mimeType: 'image/webp', sizeBytes: thumbnailBuffer.length, variant: 'THUMBNAIL' },
          { buffer: mediumBuffer, mimeType: 'image/webp', sizeBytes: mediumBuffer.length, variant: 'MEDIUM' },
          { buffer: largeBuffer, mimeType: 'image/webp', sizeBytes: largeBuffer.length, variant: 'LARGE' },
          { buffer: file.buffer, mimeType: file.mimetype, sizeBytes: file.size, variant: 'ORIGINAL' },
        ],
      };
    } catch (error) {
      this.logger.error(`Failed to process "${file.originalname}"`, file);
      throw error;
    }
  }

  private async generateBlurHash(imageBuffer: Buffer): Promise<string> {
    const { data, info } = await sharp(imageBuffer).raw().ensureAlpha().toBuffer({ resolveWithObject: true });

    return encode(new Uint8ClampedArray(data), info.width, info.height, BLURHASH_COMPONENT_X, BLURHASH_COMPONENT_Y);
  }
}
