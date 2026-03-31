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
  thumbnail: VariantInfo;
  medium: VariantInfo;
  large: VariantInfo;
  original: VariantInfo;
};

export type FileAsset = {
  assetType: "VIDEO" | "AUDIO" | "PDF" | "OTHER";
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  url: string;
};

export type MediaAsset = ImageAsset | FileAsset;
