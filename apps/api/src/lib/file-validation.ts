/**
 * File validation using the `file-type` library for magic bytes' detection.
 *
 * Two validation modes:
 *   - Allowlist (images): file MUST match one of the allowed mimetypes
 *   - Blocklist (general files): file must NOT be a dangerous executable type
 */
import { fromBuffer } from "file-type";
import {
  ALLOWED_IMAGE_TYPES,
  BLOCKED_EXTENSIONS,
  BLOCKED_MIMETYPES,
} from "@repo/validation";

export type FileValidationResult =
  { valid: true } | { valid: false; file: string; reason: string };

export async function validateImageAllowedType(
  file: Express.Multer.File,
): Promise<FileValidationResult> {
  const detected = await fromBuffer(file.buffer);

  if (!detected) {
    return {
      valid: false,
      file: file.originalname,
      reason: "Unrecognized file type",
    };
  }

  if (!ALLOWED_IMAGE_TYPES.includes(detected.mime)) {
    return {
      valid: false,
      file: file.originalname,
      reason: `File type ${detected.mime} is not allowed`,
    };
  }

  return { valid: true };
}

export async function validateFileNotBlocked(
  file: Express.Multer.File,
): Promise<FileValidationResult> {
  // Validate provided file type
  const blockedOriginalType = checkFileType(file.mimetype);
  if (blockedOriginalType)
    return {
      valid: false,
      file: file.mimetype,
      reason: `File type: ${file.mimetype} is not allowed`,
    };

  const blockedOriginalExtension = checkExtension(file.originalname);
  if (blockedOriginalExtension)
    return {
      valid: false,
      file: file.originalname,
      reason: `File extension not allowed`,
    };

  // Validate magic bytes
  const detected = await fromBuffer(file.buffer);

  // File is text file that passed original validations
  if (!detected) return { valid: true };

  const blockedMime = checkFileType(detected.mime);
  if (blockedMime)
    return {
      valid: false,
      file: file.mimetype,
      reason: `File type: ${detected.mime} is not allowed`,
    };

  const blockedExtension = checkExtension(detected.ext);
  if (blockedExtension)
    return {
      valid: false,
      file: file.originalname,
      reason: `File extension not allowed`,
    };

  // File has passed all checks
  return { valid: true };
}

const checkFileType = (fileType: string) =>
  BLOCKED_MIMETYPES.includes(fileType);
const checkExtension = (fileName: string) =>
  BLOCKED_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(ext));
