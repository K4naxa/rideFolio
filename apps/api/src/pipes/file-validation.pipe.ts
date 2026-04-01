import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import { validateImageAllowedType, validateFileNotBlocked, type FileValidationResult } from 'src/lib/file-validation';

type FilePreset = 'images' | 'files';

type ValidatorFn = (file: Express.Multer.File) => Promise<FileValidationResult>;

const VALIDATORS: Record<FilePreset, ValidatorFn> = {
  images: validateImageAllowedType,
  files: validateFileNotBlocked,
};

/**
 * Validates uploaded files using magic bytes detection (file-type library).
 * Works with both single files (@UploadedFile) and arrays (@UploadedFiles).
 *
 * Usage:
 *   @UploadedFile(new FileValidationPipe('images')) — allowlist (jpeg/png/webp only)
 *   @UploadedFiles(new FileValidationPipe('files')) — blocklist (reject executables)
 */
@Injectable()
export class FileValidationPipe implements PipeTransform {
  private readonly validate: ValidatorFn;
  private readonly isRequired: boolean;

  constructor(preset: FilePreset, options?: { required?: boolean }) {
    this.validate = VALIDATORS[preset];
    this.isRequired = options?.required ?? false;
  }

  async transform(
    value: Express.Multer.File | Express.Multer.File[],
  ): Promise<Express.Multer.File | Express.Multer.File[]> {
    if (!value) {
      if (this.isRequired) throw new BadRequestException('File is required');
      return value;
    }

    const isArray = Array.isArray(value);
    const files = isArray ? value : [value];

    const results = await Promise.all(files.map((file) => this.validate(file)));
    const errors = results.filter((r) => !r.valid).map((r) => ('reason' in r ? `${r.file}: ${r.reason}` : ''));

    if (errors.length > 0) throw new BadRequestException(errors);

    return value;
  }
}
