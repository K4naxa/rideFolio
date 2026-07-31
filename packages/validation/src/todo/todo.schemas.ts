import { z } from "zod";

export const todoSchema = z.object({
  vehicleId: z.string().min(1, "Vehicle required").trim(),
  // Mandatory Title
  title: z
    .string()
    .min(1, "Required")
    .trim()
    .max(100, "100 Character limit passed"),
  // Optional Description
  description: z.string().max(500, "500 Character limit passed").optional(),
  // Optional Due Date
  dueDate: z.coerce.date().optional(),
  dueOdometer: z.coerce.number().optional(),
});

export type TodoInput = z.infer<typeof todoSchema>;

/**
 * Completed todos grow forever, so the server owns the filtering.
 *
 * `range` is symbolic rather than a raw cutoff date on purpose: a client-computed
 * `since` would change on every render and give every render its own query key.
 */
export const completedTodoQuerySchema = z.object({
  vehicleId: z.string().trim().min(1).optional(),
  range: z.enum(["recent", "all"]).default("recent"),
});

export type CompletedTodoQuery = z.infer<typeof completedTodoQuerySchema>;
