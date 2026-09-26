import z from "zod";
import { vehicleIdSchema } from "../vehicle";

export const noteSchema = z.object({
  vehicleId: vehicleIdSchema,
  title: z.string().trim().min(1, "Title is required").max(100, "100 character limit passed"),
  content: z
    .string()
    .max(25000, "25000 character limit passed")
    .transform((val) => (val === "" ? null : val))
    .optional()
    .nullable(),
  pinned: z
    .preprocess((val) => (typeof val === "string" ? val !== "false" : val), z.boolean("Invalid value"))
    .optional(),
});

export type NoteInput = z.infer<typeof noteSchema>;
