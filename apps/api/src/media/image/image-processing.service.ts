import { Injectable, Logger } from "@nestjs/common";
import { FileVariant } from "prisma/generated/client";
import sharp from "sharp";
import { encode } from "blurhash";

const THUMBNAIL_WIDTH = 200;
const MEDIUM_WIDTH = 800;
const LARGE_WIDTH = 1920;
const BLURHASH_COMPONENT_X = 4;
const BLURHASH_COMPONENT_Y = 3;

export type ProcessedVariant = {
  buffer: Buffer;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  variant: FileVariant;
};

export type ProcessedImage = {
  blurHash: string;
  variants: ProcessedVariant[];
};

@Injectable()
export class ImageProcessingService {
  logger = new Logger(ImageProcessingService.name);
  /**
   * Generate 3 resized WebP variants + BlurHash from a raw image buffer.
   * Does NOT include the original — that is uploaded separately before this runs.
   */
  async processVariants(
    buffer: Buffer,
    originalName: string,
  ): Promise<ProcessedImage> {
    const start = performance.now();
    const time = (since: number) =>
      `${(performance.now() - since).toFixed(0)}ms`;

    try {
      // Decode once, share decoded pixels across all pipelines via clone()
      const resizeStart = performance.now();
      const source = sharp(buffer);
      const [thumbnail, medium, large] = await Promise.all([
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
      ]);
      this.logger.debug(`  all resizes: ${time(resizeStart)}`);

      const blurhashStart = performance.now();
      const blurHash = await this.generateBlurHash(thumbnail.data);
      this.logger.debug(`  blurhash: ${time(blurhashStart)}`);

      this.logger.log(
        `processVariants "${originalName}" (${(buffer.length / 1024).toFixed(0)}KB) total: ${time(start)}`,
      );

      return {
        blurHash,
        variants: [
          {
            buffer: thumbnail.data,
            mimeType: "image/webp",
            sizeBytes: thumbnail.info.size,
            width: thumbnail.info.width,
            height: thumbnail.info.height,
            variant: "THUMBNAIL",
          },
          {
            buffer: medium.data,
            mimeType: "image/webp",
            sizeBytes: medium.info.size,
            width: medium.info.width,
            height: medium.info.height,
            variant: "MEDIUM",
          },
          {
            buffer: large.data,
            mimeType: "image/webp",
            sizeBytes: large.info.size,
            width: large.info.width,
            height: large.info.height,
            variant: "LARGE",
          },
        ],
      };
    } catch (error) {
      this.logger.error(
        `Failed to process "${originalName}" after ${time(start)}`,
      );
      throw error;
    }
  }

  /** Extract image dimensions from a buffer without full decoding */
  async getImageMetadata(
    buffer: Buffer,
  ): Promise<{ width: number; height: number }> {
    const meta = await sharp(buffer).metadata();
    return { width: meta.width ?? 0, height: meta.height ?? 0 };
  }

  /**
   * Generate a BlurHash from an already-resized thumbnail buffer.
   * Decodes the WebP to raw RGBA (inexpensive at 200px), then encodes the blurhash.
   */
  private async generateBlurHash(thumbnailBuffer: Buffer): Promise<string> {
    const { data, info } = await sharp(thumbnailBuffer)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });

    return encode(
      new Uint8ClampedArray(data),
      info.width,
      info.height,
      BLURHASH_COMPONENT_X,
      BLURHASH_COMPONENT_Y,
    );
  }
}
