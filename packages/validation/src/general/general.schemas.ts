import z from "zod";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
] as const;
export const MAX_IMAGE_SIZE = 1024 * 1024 * 10; // 10MB

/** Frontend schema — validates browser File objects */
export const imageSchema = z
  .file()
  .refine(
    (file) => file.size <= MAX_IMAGE_SIZE,
    "Image size must be less than 10MB",
  )
  .refine(
    (file) =>
      ALLOWED_IMAGE_TYPES.includes(
        file.type as (typeof ALLOWED_IMAGE_TYPES)[number],
      ),
    "Invalid image type",
  );

/** Backend schema — validates Express.Multer.File objects */
export const multerFileSchema = z.object({
  fieldname: z.string(),
  originalname: z.string(),
  encoding: z.string(),
  mimetype: z
    .string()
    .refine(
      (type) =>
        ALLOWED_IMAGE_TYPES.includes(
          type as (typeof ALLOWED_IMAGE_TYPES)[number],
        ),
      "Invalid image type",
    ),
  size: z.number().max(MAX_IMAGE_SIZE, "Image size must be less than 10MB"),
});
