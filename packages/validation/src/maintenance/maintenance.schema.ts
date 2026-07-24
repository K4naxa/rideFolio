import * as z from "zod";

export const MaintenancePartSchema = z.object({
  partId: z.cuid2(),
  partCode: z.string(),
  partName: z.string(),
  groupId: z.string(),
  categoryCode: z.string(),
  categoryName: z.string(),
  customName: z.string().max(255).optional(),
  label: z.string().max(60).optional(),
  description: z.string().max(255).optional(),
  locations: z.array(
    z.object({
      id: z.string(),
      code: z.string(),
      name: z.string(),
    }),
  ),
});
export type MaintenancePartInput = z.infer<typeof MaintenancePartSchema>;

export const MaintenanceSchema = z.object({
  vehicleId: z.cuid2("Select a vehicle"),
  date: z.coerce.date("Select a date"),
  odometer: z.coerce
    .number("odometer value required")
    .min(0, "Odometer cannot be negative"),
  title: z.string("Give a title").max(100, "Max length 100 characters"),
  serviceProvider: z.string().max(255, "Max length 255 characters"),
  parts: z.array(MaintenancePartSchema),
  totalCost: z.coerce.number(),
  notes: z.string().max(1000, "Max length 1000 characters"),
});
export type MaintenanceInput = z.infer<typeof MaintenanceSchema>;
export type MaintenanceFormOutput = z.output<typeof MaintenanceSchema>;
