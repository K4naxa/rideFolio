import * as z from "zod";
import { PartPosition } from "./service.types";
import { vehicleIdSchema } from "../vehicle";

export const serviceItemSchema = z.object({
  // Set on parts that already exist, so an update edits that row (and keeps its attachments).
  id: z.string().optional(),
  rawPartName: z.string().max(255, "Max length 255 characters").trim(),
  productName: z.string().trim().max(255, "Max length 255 characters").optional(),
  notes: z.string().max(2000, "Max length 2000 characters").optional(),
  cost: z.coerce.number().min(0, "Cost cannot be negative").optional(),
  positions: z.array(z.enum(PartPosition)).optional(),

  canonicalPartId: z.string().optional(),
});
export type ServiceItemInput = z.infer<typeof serviceItemSchema>;

export const serviceBodySchema = z.object({
  vehicleId: vehicleIdSchema,
  date: z.coerce.date("Select a date"),
  odometer: z.coerce.number("odometer value required").min(0, "Odometer cannot be negative"),
  title: z.string("Give a title").trim().max(255, "Max length 255 characters"),
  serviceProvider: z.string().trim().max(255, "Max length 255 characters").optional(),
  parts: z.array(serviceItemSchema),
  costTotal: z.coerce.number().min(0, "Cost cannot be negative").optional(),
  notes: z.string().max(1000, "Max length 1000 characters").optional(),
});
export type ServiceBodyCreate = z.infer<typeof serviceBodySchema>;
