import { z } from "zod";
import { vehicleIdSchema } from "../vehicle";

export const todoSchema = z.object({
  vehicleId: vehicleIdSchema,
  // Mandatory Title
  title: z.string().min(1, "Required").trim().max(100, "100 Character limit passed"),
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
  vehicleId: vehicleIdSchema.optional(),
  range: z.enum(["recent", "all"]).default("recent"),
});

export type CompletedTodoQuery = z.infer<typeof completedTodoQuerySchema>;
