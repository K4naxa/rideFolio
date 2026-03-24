import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { validateFileMagicBytes } from 'src/lib/file-validation';

const FILE_PRESETS = {
  images: ['image/jpeg', 'image/png', 'image/webp'],
  pdf: ['application/pdf'],
  files: ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'],
} as const;

type FilePreset = keyof typeof FILE_PRESETS;

/**
 * Validates uploaded files by checking magic bytes against claimed mimetypes.
 *
 * Usage:
 *   @UploadedFiles(new FileValidationPipe('images'))
 *   @UploadedFiles(new FileValidationPipe('pdf'))
 *   @UploadedFiles(new FileValidationPipe('files'))
 */
@Injectable()
export class FileValidationPipe implements PipeTransform {
  private readonly allowedMimetypes: readonly string[];

  constructor(preset: FilePreset) {
    this.allowedMimetypes = FILE_PRESETS[preset];
  }

  transform(files: Express.Multer.File[]): Express.Multer.File[] {
    if (!files?.length) return files;

    const errors: string[] = [];

    for (const file of files) {
      const result = validateFileMagicBytes(file, this.allowedMimetypes);
      if (!result.valid) {
        errors.push(`${result.file}: ${result.reason}`);
      }
    }

    if (errors.length) {
      throw new BadRequestException({
        statusCode: 400,
        message: 'File validation failed',
        errors,
      });
    }

    return files;
  }
}
