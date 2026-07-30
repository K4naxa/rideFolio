import { Injectable, Logger } from "@nestjs/common";
import type {
  AssetType,
  FileAsset,
  ImageAsset,
  MediaAsset,
} from "@repo/validation";
import type { Prisma } from "prisma/generated/client";

@Injectable()
export class FileTransformerService {
  logger = new Logger(FileTransformerService.name);

  // Select public metadata from Prisma.MediaAssetModel + nested Prisma.MediaFileModel
  DBSelect_AssetWithFiles() {
    return {
      id: true,
      assetType: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      blurHash: true,
      processingStatus: true,
      files: {
        select: {
          id: true,
          variant: true,
          mimeType: true,
          sizeBytes: true,
          width: true,
          height: true,
        },
      },
    } satisfies Prisma.MediaAssetSelect;
  }

  // Convert DB Prisma.MediaAssetModel rows into client-ready Prisma.MediaAssetModel objects
  toMediaAssets(assets: DB_AssetWithFiles[]): MediaAsset[] {
    const attachments: MediaAsset[] = [];

    for (const asset of assets) {
      if (asset.assetType === "IMAGE") {
        const image = this.toImage(asset);
        if (image) attachments.push(image);
      } else {
        const doc = this.toDocument(asset);
        if (doc) attachments.push(doc);
      }
    }

    return attachments;
  }

  private toDocument(asset: DB_AssetWithFiles): FileAsset | null {
    const original = asset.files.find((f) => f.variant === "ORIGINAL");
    if (!original) {
      this.logger.error("Missing ORIGINAL file for document asset", {
        assetId: asset.id,
      });
      return null;
    }

    return {
      assetType: asset.assetType as FileAsset["assetType"],
      originalName: asset.originalName,
      mimeType: asset.mimeType,
      url: `/api/files/${original.id}`,
      sizeBytes: asset.sizeBytes,
    };
  }

  private toImage(asset: DB_AssetWithFiles): ImageAsset | null {
    // PENDING: only original exists, use it as fallback for all variant slots
    if (asset.processingStatus === "PENDING") {
      return this.toPendingImage(asset);
    }

    // FAILED: use original as fallback
    if (asset.processingStatus === "FAILED") {
      return this.toFailedImage(asset);
    }

    const thumbnail = asset.files.find((f) => f.variant === "THUMBNAIL");
    const medium = asset.files.find((f) => f.variant === "MEDIUM");
    const large = asset.files.find((f) => f.variant === "LARGE");
    const original = asset.files.find((f) => f.variant === "ORIGINAL");

    if (!thumbnail || !medium || !large || !original) {
      this.logger.error("Missing image variants for READY asset", {
        assetId: asset.id,
      });
      return null;
    }

    return {
      assetType: "IMAGE",
      originalName: asset.originalName,
      blurHash: asset.blurHash ?? "",
      processingStatus: asset.processingStatus,
      thumbnail: {
        url: `/api/files/${thumbnail.id}`,
        sizeBytes: thumbnail.sizeBytes,
        width: thumbnail.width ?? 0,
        height: thumbnail.height ?? 0,
      },
      medium: {
        url: `/api/files/${medium.id}`,
        sizeBytes: medium.sizeBytes,
        width: medium.width ?? 0,
        height: medium.height ?? 0,
      },
      large: {
        url: `/api/files/${large.id}`,
        sizeBytes: large.sizeBytes,
        width: large.width ?? 0,
        height: large.height ?? 0,
      },
      original: {
        url: `/api/files/${original.id}`,
        sizeBytes: original.sizeBytes,
        width: original.width ?? 0,
        height: original.height ?? 0,
      },
    };
  }

  /** FAILED image: processing exhausted all retries, return original as fallback */
  private toFailedImage(asset: DB_AssetWithFiles): ImageAsset | null {
    const original = asset.files.find((f) => f.variant === "ORIGINAL");
    if (!original) {
      this.logger.error("Missing ORIGINAL file for failed image asset", {
        assetId: asset.id,
      });
      return null;
    }

    const imageInfo = {
      url: `/api/files/${original.id}`,
      sizeBytes: original.sizeBytes,
      width: original.width ?? 0,
      height: original.height ?? 0,
    };

    return {
      assetType: "IMAGE",
      originalName: asset.originalName,
      blurHash: "",
      processingStatus: "FAILED",
      thumbnail: imageInfo,
      medium: imageInfo,
      large: imageInfo,
      original: imageInfo,
    };
  }

  /** PENDING image: only the original exists, use it as fallback for all variant slots */
  private toPendingImage(asset: DB_AssetWithFiles): ImageAsset | null {
    const original = asset.files.find((f) => f.variant === "ORIGINAL");
    if (!original) {
      this.logger.error("Missing ORIGINAL file for pending image asset", {
        assetId: asset.id,
      });
      return null;
    }

    const imageInfo = {
      url: `/api/files/${original.id}`,
      sizeBytes: original.sizeBytes,
      width: original.width ?? 0,
      height: original.height ?? 0,
    };

    return {
      assetType: "IMAGE",
      originalName: asset.originalName,
      blurHash: asset.blurHash ?? "",
      processingStatus: "PENDING",
      thumbnail: imageInfo,
      medium: imageInfo,
      large: imageInfo,
      original: imageInfo,
    };
  }

  /**
   * Prisma select fragment for user image fields.
   * Use in any User select to get the data needed for resolveUserImage().
   */
  DBSelect_UserImage() {
    return {
      externalImage: true,
      imageAsset: { select: this.DBSelect_AssetWithFiles() },
    } satisfies Prisma.UserSelect;
  }

  /**
   * Resolves a user's profile image from either an uploaded asset or an external URL (OAuth).
   * Prioritizes the uploaded imageAsset over the externalImage.
   */
  resolveUserImage(user: {
    externalImage: string | null;
    imageAsset: DB_AssetWithFiles | null;
  }): ImageAsset | null {
    if (user.imageAsset) {
      const assets = this.toMediaAssets([user.imageAsset]);
      const image = assets[0];
      if (image?.assetType === "IMAGE") return image;
    }

    if (user.externalImage) {
      const variant = {
        url: user.externalImage,
        sizeBytes: 0,
        width: 0,
        height: 0,
      };
      return {
        assetType: "IMAGE",
        originalName: "external",
        blurHash: "",
        processingStatus: "READY",
        thumbnail: variant,
        medium: variant,
        large: variant,
        original: variant,
      };
    }

    return null;
  }

  /** Derive an asset type from mimeType */
  getAssetType(mimeType: string): AssetType {
    if (mimeType.startsWith("image/")) return "IMAGE";
    if (mimeType.startsWith("video/")) return "VIDEO";
    if (mimeType.startsWith("audio/")) return "AUDIO";
    if (mimeType === "application/pdf") return "PDF";
    return "OTHER";
  }
}

export type DB_AssetWithFiles = Prisma.MediaAssetGetPayload<{
  select: ReturnType<FileTransformerService["DBSelect_AssetWithFiles"]>;
}>;
