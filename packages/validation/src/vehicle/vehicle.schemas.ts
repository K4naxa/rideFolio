import { z } from "zod";
import { fuelTypeCodes } from "./vehicle.types";
import { odometerTypeCodes } from "../core";
import { imageSchema } from "../file";

export const vehicleCreateBodySchema = z.object({
  // The message goes on the type check itself (not just `.min()`): a fresh
  // form's `name` is `undefined`, not `""`, so `.min(1, ...)` alone never
  // even runs — Zod fails the base type check first and falls back to its
  // generic "expected string, received undefined".
  name: z
    .string("Vehicle name is required")
    .min(1, "Vehicle name is required")
    .trim()
    .max(50, "Name can be at most 50 characters long"),

  // Optional Make
  make: z.string().max(50, "Manufacturer name can be at most 50 characters long").optional(),

  // Optional Model
  model: z.string().max(50, "Model name can be at most 50 characters long").optional(),

  // Mandatory Vehicle Type — same reasoning as `name` above.
  type: z.string("Vehicle type is required").min(1, "Vehicle type is required").trim(),

  // Optional Year
  year: z.coerce.number().optional(),

  // Optional odometer count
  odometer: z.coerce.number().optional(),

  // Mandatory odometer type
  odometerType: z.enum(odometerTypeCodes, {
    message: "Odometer type is required",
  }),

  // Optional VIN
  vin: z.string().trim().length(17, "VIN must be exactly 17 characters long").optional().or(z.literal("")),

  // Optional License Plate
  licensePlate: z
    .string()
    .trim()
    .max(10, "License plate must be at most 10 characters long")
    .optional()
    .or(z.literal("")),

  // Mandatory Fuel Type
  fuelType: z.enum(fuelTypeCodes, {
    message: "Fuel type is required",
  }),
});

export const vehicleCreateSchema = vehicleCreateBodySchema.extend({
  image: imageSchema.optional(),
});

export type VehicleCreateInput = z.infer<typeof vehicleCreateSchema>;
export type VehicleCreateBodyInput = z.infer<typeof vehicleCreateBodySchema>;

/*
  Update adds one field create has no use for: `removeImage` clears the current
  photo without sending a replacement. The body is multipart, so every field
  arrives as a string — `stringbool` reads the "true" / "false" the client sends.
  A new `image` file wins over the flag; it replaces the photo either way.
*/
export const vehicleUpdateBodySchema = vehicleCreateBodySchema.extend({
  removeImage: z.stringbool().optional(),
});

export type VehicleUpdateBodyInput = z.infer<typeof vehicleUpdateBodySchema>;
export type VehicleUpdateInput = VehicleCreateInput & { removeImage?: boolean };

export const vehicleIdSchema = z.cuid2("Select a vehicle").trim().min(1, "Select a vehicle");
