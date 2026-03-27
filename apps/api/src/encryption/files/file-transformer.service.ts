import { Injectable, Logger } from '@nestjs/common';
import { type FileAttachment, type FileDocument, type FileImage, FileType } from '@repo/validation';
import { Prisma } from 'prisma/generated/client';

@Injectable()
export class FileTransformerService {
  logger = new Logger(FileTransformerService.name);
  // Only select public file metadata - NEVER expose crypto fields
  DBSelect_FileMetadata() {
    return {
      id: true,
      originalName: true,
      mimeType: true,
      sizeBytes: true,
      variant: true,
      groupId: true,
      blurHash: true,
    } satisfies Prisma.EncryptedFileSelect;
  }

  // For singular relation (e.g., entity has one encryptedFile)
  DBInclude_NestedEncryptedFile() {
    return {
      encryptedFile: {
        select: this.DBSelect_FileMetadata(),
      },
    };
  }

  // For plural relation (e.g., Feedback.encryptedFiles)
  DBInclude_NestedEncryptedFiles() {
    return {
      encryptedFiles: {
        select: this.DBSelect_FileMetadata(),
      },
    };
  }

  // Convert EncryptedFile rows into client-ready FileAttachment objects
  toFileAttachments(files: DB_FileMetadata[]) {
    const attachments: FileAttachment[] = [];
    // const imageGroups = new Map<string, DB_FileMetadata[]>();

    // for (const file of files) {
    //   if (file.groupId) {
    //     const group = imageGroups.get(file.groupId) ?? [];
    //     group.push(file);
    //     imageGroups.set(file.groupId, group);
    //   } else {
    //     attachments.push(this.toDocument(file));
    //   }
    // }

    // imageGroups.forEach((group) => {
    //   const image = this.toImage(group);
    //   if (image) {
    //     attachments.push(image);
    //   }
    // });

    for (const file of files) {
      const fileType = this.getFileType(file.mimeType);
      if (fileType === 'IMAGE') {
        attachments.push(this.toImage(file));
      } else {
        attachments.push(this.toDocument(file));
      }
    }

    return attachments;
  }

  private toDocument(file: DB_FileMetadata): FileDocument {
    const fileType = this.getFileType(file.mimeType);

    // Should never happen
    if (fileType === 'IMAGE') {
      this.logger.error('Unexpected image file in toDocument ', {
        fileId: file.id,
        mimeType: file.mimeType,
      });
      throw new Error('Unexpected image file in toDocument');
    }

    return {
      fileType: fileType,
      originalName: file.originalName,
      mimeType: file.mimeType,
      url: `/api/files/${file.id}`,
      sizeBytes: file.sizeBytes,
    };
  }

  private toImage(file: DB_FileMetadata): FileImage {
    return {
      fileType: 'IMAGE',
      originalName: file.originalName,
      blurHash: file.blurHash,

      original: { url: `/api/files/${file.id}`, sizeBytes: file.sizeBytes },
    };
  }

  /** Derive a file type from mimeType for API responses */
  getFileType(mimeType: string): FileType {
    if (mimeType.startsWith('image/')) return 'IMAGE';
    if (mimeType.startsWith('video/')) return 'VIDEO';
    if (mimeType.startsWith('audio/')) return 'AUDIO';
    if (mimeType === 'application/pdf') return 'PDF';
    return 'OTHER';
  }
}

export type DB_FileMetadata = Prisma.EncryptedFileGetPayload<{
  select: ReturnType<FileTransformerService['DBSelect_FileMetadata']>;
}>;
