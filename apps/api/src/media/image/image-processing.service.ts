import { Injectable, Logger } from "@nestjs/common";
import { FileVariant } from "prisma/generated/client";
import sharp from "sharp";
import { encode } from "blurhash";

const VARIANT_SETTINGS = {
  THUMBNAIL: { width: 200, quality: 80 },
  MEDIUM: { width: 800, quality: 85 },
  LARGE: { width: 1920, quality: 90 },
} as const;
type ResizedVariant = keyof typeof VARIANT_SETTINGS;

const BLURHASH_COMPONENT_X = 4;
const BLURHASH_COMPONENT_Y = 3;

/*
  What an image keeps once processing is done. Profile images are platform-paid and
  mostly belong to free users, so they drop the uploaded original (often several MB)
  and keep only the sizes the UI shows. Avatars never render above 80px, so the 200px
  thumbnail is all they keep. The trade-off is that a new size can't be generated later
  for those images. List variants smallest first: the blurhash is read from the first one.
*/
export const IMAGE_PRESETS = {
  AVATAR: { variants: ["THUMBNAIL"], keepOriginal: false },
  PROFILE: { variants: ["THUMBNAIL", "MEDIUM", "LARGE"], keepOriginal: false },
  ATTACHMENT: { variants: ["THUMBNAIL", "MEDIUM", "LARGE"], keepOriginal: true },
} as const satisfies Record<string, { variants: readonly ResizedVariant[]; keepOriginal: boolean }>;
export type ImagePreset = keyof typeof IMAGE_PRESETS;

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
   * Generate the given resized WebP variants + BlurHash from a raw image buffer.
   * Does NOT include the original — that is uploaded separately before this runs.
   */
  async processVariants(
    buffer: Buffer,
    originalName: string,
    variants: readonly ResizedVariant[],
  ): Promise<ProcessedImage> {
    const start = performance.now();
    const time = (since: number) => `${(performance.now() - since).toFixed(0)}ms`;

    try {
      // Decode once, share decoded pixels across all pipelines via clone()
      const resizeStart = performance.now();
      const source = sharp(buffer);
      const processed = await Promise.all(
        variants.map(async (variant): Promise<ProcessedVariant> => {
          const { width, quality } = VARIANT_SETTINGS[variant];
          const { data, info } = await source
            .clone()
            .resize(width, undefined, { withoutEnlargement: true })
            .webp({ quality })
            .toBuffer({ resolveWithObject: true });
          return {
            buffer: data,
            mimeType: "image/webp",
            sizeBytes: info.size,
            width: info.width,
            height: info.height,
            variant,
          };
        }),
      );
      this.logger.debug(`  all resizes: ${time(resizeStart)}`);

      const smallest = processed[0];
      if (!smallest) throw new Error("processVariants needs at least one variant");

      const blurhashStart = performance.now();
      const blurHash = await this.generateBlurHash(smallest.buffer);
      this.logger.debug(`  blurhash: ${time(blurhashStart)}`);

      this.logger.log(
        `processVariants "${originalName}" (${(buffer.length / 1024).toFixed(0)}KB) total: ${time(start)}`,
      );

      return { blurHash, variants: processed };
    } catch (error) {
      this.logger.error(`Failed to process "${originalName}" after ${time(start)}`);
      throw error;
    }
  }

  /** Extract image dimensions from a buffer without full decoding */
  async getImageMetadata(buffer: Buffer): Promise<{ width: number; height: number }> {
    const meta = await sharp(buffer).metadata();
    return { width: meta.width ?? 0, height: meta.height ?? 0 };
  }

  /**
   * Generate a BlurHash from an already-resized buffer (the smallest variant).
   * Decodes the WebP to raw RGBA (inexpensive at thumbnail size), then encodes the blurhash.
   */
  private async generateBlurHash(thumbnailBuffer: Buffer): Promise<string> {
    const { data, info } = await sharp(thumbnailBuffer).ensureAlpha().raw().toBuffer({ resolveWithObject: true });

    return encode(new Uint8ClampedArray(data), info.width, info.height, BLURHASH_COMPONENT_X, BLURHASH_COMPONENT_Y);
  }
}
