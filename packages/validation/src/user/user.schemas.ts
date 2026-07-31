import { z } from "zod";

export const userNameSchema = z.object({
  name: z
    .string("required")
    .min(1, { message: "Username is required" })
    .max(30, { message: "Username must be at most 30 characters" }),
});
export type UserNameInput = z.infer<typeof userNameSchema>;
