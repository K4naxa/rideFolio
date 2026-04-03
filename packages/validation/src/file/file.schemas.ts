import z from "zod";

// ── Blocked types (universal — never allow executables) ──
export const BLOCKED_EXTENSIONS = [
  ".exe",
  ".bat",
  ".cmd",
  ".msi",
  ".ps1",
  ".sh",
  ".com",
  ".scr",
  ".vbs",
  ".js",
  ".jar",
  ".app",
  ".dmg",
  ".deb",
  ".rpm",
  ".elf",
  ".macho",
  ".dll",
];

export const BLOCKED_MIMETYPES = [
  "application/x-msdownload",
  "application/x-executable",
  "application/x-msdos-program",
];

// ── Image validation (reusable) ──
export const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_IMAGE_SIZE = 1024 * 1024 * 20; // 20MB

/** Frontend schema — validates browser File objects for image uploads */
export const imageSchema = z
  .file()
  .refine((f) => f.size <= MAX_IMAGE_SIZE, "Image must be under 20MB")
  .refine(
    (f) =>
      ALLOWED_IMAGE_TYPES.includes(
        f.type as (typeof ALLOWED_IMAGE_TYPES)[number],
      ),
    "Must be JPEG, PNG, or WebP",
  );

// ── General file validation (documents, audio, video, etc.) ──
export const MAX_GENERAL_FILE_SIZE = 1024 * 1024 * 100; // 100MB

/** Frontend schema — validates browser File objects, blocks executables */
export const generalFileSchema = z
  .file()
  .refine((f) => f.size <= MAX_GENERAL_FILE_SIZE, "File must be under 100MB")
  .refine(
    (f) =>
      !BLOCKED_MIMETYPES.includes(f.type as (typeof BLOCKED_MIMETYPES)[number]),
    "File type not allowed",
  )
  .refine((f) => {
    const ext = f.name.slice(f.name.lastIndexOf(".")).toLowerCase();
    return !BLOCKED_EXTENSIONS.includes(
      ext as (typeof BLOCKED_EXTENSIONS)[number],
    );
  }, "File type not allowed");

// ── Context-specific schemas ──

/** Feedback: images and docs, capped (platform cost, not user's storage) */

export const MAX_FEEDBACK_FILE_SIZE = 1024 * 1024 * 10;
export const feedbackFileSchema = z
  .file()
  .refine(
    (f) => f.size <= MAX_FEEDBACK_FILE_SIZE,
    "Feedback files must be under 10MB",
  )
  .refine(
    (f) =>
      !BLOCKED_MIMETYPES.includes(f.type as (typeof BLOCKED_MIMETYPES)[number]),
    "File type not allowed",
  );

/** Profile picture: images only, small */
export const MAX_PROFILE_IMAGE_SIZE = 1024 * 1024 * 10;
export const profileImageSchema = z
  .file()
  .refine(
    (f) => f.size <= MAX_PROFILE_IMAGE_SIZE,
    "Profile image must be under 10MB",
  )
  .refine(
    (f) =>
      ALLOWED_IMAGE_TYPES.includes(
        f.type as (typeof ALLOWED_IMAGE_TYPES)[number],
      ),
    "Must be JPEG, PNG, or WebP",
  );

export type ProfileImageSchemaType = z.infer<typeof profileImageSchema>;

/** Vehicle documents: general files, user's storage */
export const vehicleDocumentSchema = generalFileSchema;

/** Maintenance: images + general files, user's storage */
export const maintenanceFileSchema = generalFileSchema;

// ── Helpers ──
