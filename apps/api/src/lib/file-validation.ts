/**
 * Magic bytes validation for uploaded files.
 *
 * Verifies that a file's actual binary content matches its claimed mimetype,
 * preventing renamed executables or scripts from being stored as images/documents.
 *
 * To add a new file type:
 *   1. Add the mimetype + magic bytes to MAGIC_SIGNATURES
 *   2. Add the mimetype to the relevant ALLOWED_*_TYPES in @repo/validation
 */

type MagicSignature = {
  mimetype: string;
  /** Byte sequences to check — file matches if ANY pattern matches */
  patterns: { offset: number; bytes: number[] }[];
};

const MAGIC_SIGNATURES: MagicSignature[] = [
  // JPEG: starts with FF D8 FF
  {
    mimetype: 'image/jpeg',
    patterns: [{ offset: 0, bytes: [0xff, 0xd8, 0xff] }],
  },
  // PNG: starts with 89 50 4E 47 0D 0A 1A 0A
  {
    mimetype: 'image/png',
    patterns: [{ offset: 0, bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] }],
  },
  // WebP: starts with RIFF....WEBP
  {
    mimetype: 'image/webp',
    patterns: [
      {
        offset: 0,
        // "RIFF" at offset 0, then "WEBP" at offset 8
        bytes: [0x52, 0x49, 0x46, 0x46],
      },
    ],
  },
  // PDF: starts with %PDF
  {
    mimetype: 'application/pdf',
    patterns: [{ offset: 0, bytes: [0x25, 0x50, 0x44, 0x46] }],
  },
];

/**
 * Detects the actual mimetype of a buffer by reading its magic bytes.
 * Returns the matched mimetype or null if unrecognized.
 */
export function detectMimetype(buffer: Buffer): string | null {
  for (const sig of MAGIC_SIGNATURES) {
    const matches = sig.patterns.every((pattern) => {
      if (buffer.length < pattern.offset + pattern.bytes.length) return false;
      return pattern.bytes.every((byte, i) => buffer[pattern.offset + i] === byte);
    });

    // WebP needs an extra check: bytes 8-11 must be "WEBP"
    if (matches && sig.mimetype === 'image/webp') {
      if (buffer.length < 12) continue;
      const webpTag = [0x57, 0x45, 0x42, 0x50]; // "WEBP"
      const tagMatches = webpTag.every((byte, i) => buffer[8 + i] === byte);
      if (!tagMatches) continue;
    }

    if (matches) return sig.mimetype;
  }

  return null;
}

export type FileValidationResult =
  | { valid: true }
  | { valid: false; file: string; reason: string };

/**
 * Validates that a Multer file's actual content matches its claimed mimetype.
 */
export function validateFileMagicBytes(
  file: Express.Multer.File,
  allowedMimetypes: readonly string[],
): FileValidationResult {
  const detected = detectMimetype(file.buffer);

  if (!detected) {
    return {
      valid: false,
      file: file.originalname,
      reason: 'Unrecognized file type',
    };
  }

  if (detected !== file.mimetype) {
    return {
      valid: false,
      file: file.originalname,
      reason: `File content is ${detected} but was sent as ${file.mimetype}`,
    };
  }

  if (!allowedMimetypes.includes(detected)) {
    return {
      valid: false,
      file: file.originalname,
      reason: `File type ${detected} is not allowed`,
    };
  }

  return { valid: true };
}
