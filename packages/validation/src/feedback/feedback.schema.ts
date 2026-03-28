import { z } from "zod";
import { feedbackFileSchema } from "../file";

export const MAX_FEEDBACK_FILES = 5;

/** Frontend schema — validates browser File objects in an image array */
export const CreateFeedbackSchema = z.object({
  images: z.array(feedbackFileSchema).max(MAX_FEEDBACK_FILES).optional(),
  message: z
    .string()
    .min(1, "Message is required")
    .max(5000, "5000 character limit exceeded")
    .trim(),
});

/** Backend schema — validates only the text body (files come via Multer) */
export const CreateFeedbackBodySchema = z.object({
  message: z
    .string()
    .min(1, "Message is required")
    .max(5000, "5000 character limit exceeded")
    .trim(),
});

export type CreateFeedbackSchemaType = z.infer<typeof CreateFeedbackSchema>;
export type CreateFeedbackBodyType = z.infer<typeof CreateFeedbackBodySchema>;
