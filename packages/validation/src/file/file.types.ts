export type FileType = "IMAGE" | "VIDEO" | "AUDIO" | "PDF" | "OTHER";
export type FileInfo = { url: string; sizeBytes: number };

export type FileImage = {
  fileType: "IMAGE";
  originalName: string;
  blurHash: string | null;

  thumbnail: FileInfo;
  medium: FileInfo;
  large: FileInfo;
  original: FileInfo;
};

export interface FileDocument extends FileInfo {
  fileType: "VIDEO" | "AUDIO" | "PDF" | "OTHER";
  mimeType: string;
  sizeBytes: number;
  originalName: string;
}

export type FileAttachment = FileImage | FileDocument;
