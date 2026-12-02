export type AssetType = "IMAGE" | "VIDEO" | "AUDIO" | "PDF" | "OTHER";

export type VariantInfo = {
  url: string;
  sizeBytes: number;
  width: number;
  height: number;
};

export type ImageAsset = {
  assetType: "IMAGE";
  originalName: string;
  blurHash: string;
  processingStatus: "PENDING" | "READY" | "FAILED";
  /** Size of the largest stored version: the aspect ratio, and the most it can be shown at. */
  width: number;
  height: number;
  thumbnail: VariantInfo;
  /** Avatars keep only the thumbnail. */
  medium?: VariantInfo;
  large?: VariantInfo;
  /** Only attachments keep the uploaded original; profile images drop it after processing. */
  original?: VariantInfo;
};

export type FileAsset = {
  assetType: "VIDEO" | "AUDIO" | "PDF" | "OTHER";
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
};

export type MediaAsset = ImageAsset | FileAsset;
