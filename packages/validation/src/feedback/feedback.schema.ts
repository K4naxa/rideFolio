import { z } from "zod";

export const FeedbackTypeEnum = z.enum([
  "FEATURE_REQUEST",
  "BUG_REPORT",
  "GENERAL",
]);

export const CreateFeedbackSchema = z.object({
  type: FeedbackTypeEnum,
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "200 character limit exceeded")
    .trim(),
  message: z
    .string()
    .min(1, "Message is required")
    .max(5000, "5000 character limit exceeded")
    .trim(),
  images: z
    .array(z.string())
    .max(5, "Maximum 5 images allowed")
    .optional()
    .nullable(),
});

export type CreateFeedbackSchemaType = z.infer<typeof CreateFeedbackSchema>;
