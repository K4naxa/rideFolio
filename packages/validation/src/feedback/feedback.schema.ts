import { z } from "zod";
import { feedbackFileSchema } from "../file";

export const FeedbackTypeEnum = z.enum([
  "FEATURE_REQUEST",
  "BUG_REPORT",
  "GENERAL",
]);

/** Frontend schema — validates browser File objects in images array */
export const CreateFeedbackSchema = z.object({
  type: FeedbackTypeEnum,
  images: z.array(feedbackFileSchema).optional(),
  message: z
    .string()
    .min(1, "Message is required")
    .max(5000, "5000 character limit exceeded")
    .trim(),
});

/** Backend schema — validates only the text body (files come via Multer) */
export const CreateFeedbackBodySchema = z.object({
  type: FeedbackTypeEnum,
  message: z
    .string()
    .min(1, "Message is required")
    .max(5000, "5000 character limit exceeded")
    .trim(),
});

export type CreateFeedbackSchemaType = z.infer<typeof CreateFeedbackSchema>;
export type CreateFeedbackBodyType = z.infer<typeof CreateFeedbackBodySchema>;
