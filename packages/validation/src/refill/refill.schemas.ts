import * as z from "zod";

export const RefillSchema = z.object({
  vehicleId: z.cuid2("Invalid Vehicle"),
  date: z.coerce.date("Select a date").refine((date) => date <= new Date(), {
    message: "Date cant be in the future",
  }),
  odometer: z.coerce
    .number("Odometer required")
    .min(0, "Odometer cannot be negative"),

  // Fixed boolean handling - simplified approach
  fullRefill: z.preprocess(
    (val) => (typeof val === "string" ? val !== "false" : val),
    z.boolean("Invalid value"),
  ),

  skippedRefill: z.preprocess(
    (val) => (typeof val === "string" ? val !== "false" : val),
    z.boolean("Invalid value"),
  ),

  fuelAmount: z.coerce.number("add amount").min(0.01, "invalid value"),
  pricePerUnit: z.coerce
    .number("add unit price")
    .min(0, "invalid value")
    .optional(),

  costTotal: z.coerce.number("add cost").min(0, "invalid value").optional(),

  notes: z.string().optional(),
});

export type RefillSchemaInput = z.infer<typeof RefillSchema>;
export type RefillSchemaOutput = z.output<typeof RefillSchema>;

// Form-state shape: required fields stay required after submit, but start empty
// in the UI. `z.coerce` widens `z.input` to `unknown`, which is unusable for
// `v-model`, so the form uses this hand-rolled type instead.
export type RefillFormValues = {
  vehicleId: string;
  date: Date;
  odometer: number | undefined;
  fullRefill: boolean;
  skippedRefill: boolean;
  fuelAmount: number | undefined;
  pricePerUnit: number | undefined;
  costTotal: number | undefined;
  notes: string | undefined;
};

export const ConsumptionChartFilterSchema = z.discriminatedUnion("mode", [
  z.object({
    mode: z.literal("count"),
    count: z.coerce.number().int().positive().max(500),
  }),
  z
    .object({
      mode: z.literal("range"),
      startDate: z.date(),
      endDate: z.date(),
    })
    .refine(
      (d) => new Date(d.startDate) <= new Date(d.endDate),
      "Start date must be before end date",
    ),
]);
export type ConsumptionChartFilterValues = z.infer<
  typeof ConsumptionChartFilterSchema
>;
