import { z } from "zod";
import { fuelTypeCodes } from "./vehicle.types";
import { odometerTypeCodes } from "../core";
import { imageSchema } from "../file";

export const vehicleCreateBodySchema = z.object({
  name: z
    .string()
    .min(1, "Vehicle name is required")
    .trim()
    .max(50, "Name can be at most 50 characters long"),

  // Optional Make
  make: z
    .string()
    .max(50, "Manufacturer name can be at most 50 characters long")
    .optional(),

  // Optional Model
  model: z
    .string()
    .max(50, "Model name can be at most 50 characters long")
    .optional(),

  // Mandatory Vehicle Type
  type: z.string().min(1, "Vehicle type is required").trim(),

  // Optional Year
  year: z.coerce.number().optional(),

  // Optional odometer count
  odometer: z.coerce.number().optional(),

  // Mandatory odometer type
  odometerType: z.enum(odometerTypeCodes, {
    message: "Odometer type is required",
  }),

  // Optional VIN
  vin: z
    .string()
    .trim()
    .length(17, "VIN must be exactly 17 characters long")
    .optional()
    .or(z.literal("")),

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
export type VehicleCreateBodyInput = z.infer<
  typeof vehicleCreateBodySchema
>;
