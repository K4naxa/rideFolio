export type FileType = "IMAGE" | "VIDEO" | "AUDIO" | "PDF" | "OTHER";
export type FileInfo = { url: string; sizeBytes: number };
export interface ImageInfo extends FileInfo {
  imageWidth: number;
  imageHeight: number;
}

export type FileImage = {
  fileType: "IMAGE";
  originalName: string;
  blurHash: string;
  processingStatus: "PENDING" | "READY" | "FAILED";

  thumbnail: ImageInfo;
  medium: ImageInfo;
  large: ImageInfo;
  original: ImageInfo;
};

export interface FileDocument extends FileInfo {
  fileType: "VIDEO" | "AUDIO" | "PDF" | "OTHER";
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}

export type FileAttachment = FileImage | FileDocument;
