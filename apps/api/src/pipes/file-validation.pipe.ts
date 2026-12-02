import { BadRequestException, Injectable, PipeTransform } from "@nestjs/common";
import { type FileValidationResult, validateFileNotBlocked, validateImageAllowedType } from "src/lib/file-validation";
import { AppBadRequestException } from "src/exceptions";

type FilePreset = "images" | "files";
interface ValidationOptions {
  required?: boolean;
  maxSize?: number;
  maxFiles?: number;
}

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
  private readonly options: ValidationOptions | undefined;

  constructor(preset: FilePreset, options?: ValidationOptions) {
    this.validate = VALIDATORS[preset];
    this.options = options;
  }

  async transform(
    value: Express.Multer.File | Express.Multer.File[],
  ): Promise<Express.Multer.File | Express.Multer.File[]> {
    if (!value) {
      if (this.options?.required) throw new BadRequestException("File is required");
      return value;
    }

    const isArray = Array.isArray(value);
    const files = isArray ? value : [value];
    // Every file in one param shares the multipart field name, which is also the form field the error belongs on.
    const fieldError = (errors: string[]) =>
      AppBadRequestException.fieldError(files[0]?.fieldname ?? "file", errors.join(" "));

    // Validate file count
    if (this.options?.maxFiles && files.length > this.options.maxFiles)
      throw new BadRequestException(`Too many files. Maximum is ${this.options.maxFiles}`);

    // Backup size validation
    const sizeErrors = files
      .map((file) => {
        if (this.options?.maxSize && file.buffer.byteLength > this.options.maxSize)
          return `File "${file.originalname}" exceeds limit of ${(this.options.maxSize / 1024 / 1024).toFixed(0)}MB`;
      })
      .filter((error): error is string => Boolean(error));

    if (sizeErrors.length) {
      throw fieldError(sizeErrors);
    }

    // Validate file type and magic bytes
    const results = await Promise.all(files.map((file) => this.validate(file)));
    const errors = results.filter((r) => !r.valid).map((r) => ("reason" in r ? `${r.file}: ${r.reason}` : ""));

    if (errors.length > 0) throw fieldError(errors);

    return value;
  }
}
