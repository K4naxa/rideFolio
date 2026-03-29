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
      processingStatus: true,
      groupId: true,
      blurHash: true,
      width: true,
      height: true,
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

  /**
   * Transform a single entity with encryptedFiles into a clean object with formatted files
   * @param entity - Database entity with encryptedFiles relation
   * @returns Entity without encryptedFiles, but with formatted files array
   */
  transformEntityFiles<T extends { encryptedFiles: DB_FileMetadata[] }>(
    entity: T,
  ): Omit<T, 'encryptedFiles'> & { files: FileAttachment[] } {
    const { encryptedFiles, ...entityWithoutFiles } = entity;
    return {
      ...entityWithoutFiles,
      files: this.toFileAttachments(encryptedFiles),
    };
  }

  /**
   * Transform multiple entities with encryptedFiles into clean objects with formatted files
   * @param entities - Array of database entities with encryptedFiles relation
   * @returns Array of entities without encryptedFiles, but with formatted files arrays
   */
  transformManyEntitiesFiles<T extends { encryptedFiles: DB_FileMetadata[] }>(
    entities: T[],
  ): Array<Omit<T, 'encryptedFiles'> & { files: FileAttachment[] }> {
    return entities.map((entity) => this.transformEntityFiles(entity));
  }

  // Convert EncryptedFile rows into client-ready FileAttachment objects
  toFileAttachments(files: DB_FileMetadata[]) {
    const attachments: FileAttachment[] = [];
    const imageGroups = new Map<string, DB_FileMetadata[]>();

    for (const file of files) {
      const fileType = this.getFileType(file.mimeType);

      // PENDING images have no groupId yet — treat each as its own group
      if (file.processingStatus === 'PENDING' && file.variant === 'ORIGINAL') {
        attachments.push(this.toPendingImage(file));
      } else if (file.processingStatus === 'FAILED' && fileType === 'IMAGE') {
        attachments.push(this.toFailedImage(file));
      } else if (file.groupId) {
        const group = imageGroups.get(file.groupId) ?? [];
        group.push(file);
        imageGroups.set(file.groupId, group);
      } else {
        attachments.push(this.toDocument(file));
      }
    }

    imageGroups.forEach((group) => {
      const image = this.toImage(group);
      if (image) {
        attachments.push(image);
      }
    });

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

  private toImage(variants: DB_FileMetadata[]): FileImage | null {
    const thumbnail = variants.find((v) => v.variant === 'THUMBNAIL');
    const medium = variants.find((v) => v.variant === 'MEDIUM');
    const large = variants.find((v) => v.variant === 'LARGE');
    const original = variants.find((v) => v.variant === 'ORIGINAL');

    if (!thumbnail || !medium || !original || !large) {
      this.logger.error('Missing image variants in toImage', { variants });
      return null;
    }

    return {
      fileType: 'IMAGE',
      originalName: original.originalName,
      blurHash: thumbnail.blurHash ?? '',
      processingStatus: original.processingStatus,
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
  private toFailedImage(file: DB_FileMetadata): FileImage {
    const imageInfo = {
      url: `/api/files/${file.id}`,
      sizeBytes: file.sizeBytes,
      width: file.width ?? 0,
      height: file.height ?? 0,
    };

    return {
      fileType: 'IMAGE',
      originalName: file.originalName,
      blurHash: '',
      processingStatus: 'FAILED',
      thumbnail: imageInfo,
      medium: imageInfo,
      large: imageInfo,
      original: imageInfo,
    };
  }

  /** PENDING image: only the original exists, use it as fallback for all variant slots */
  private toPendingImage(file: DB_FileMetadata): FileImage {
    const imageInfo = {
      url: `/api/files/${file.id}`,
      sizeBytes: file.sizeBytes,
      width: file.width ?? 0,
      height: file.height ?? 0,
    };

    return {
      fileType: 'IMAGE',
      originalName: file.originalName,
      blurHash: file.blurHash ?? '',
      processingStatus: 'PENDING',
      thumbnail: imageInfo,
      medium: imageInfo,
      large: imageInfo,
      original: imageInfo,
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
