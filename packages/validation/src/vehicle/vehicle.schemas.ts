import { z } from "zod";
import { fuelTypeCodes, odometerTypeCodes } from "./vehicle.types";
import { imageSchema } from "../file";

export const CreateVehicleBodySchema = z.object({
  name: z
    .string()
    .min(1, "Vehicle name is required")
    .trim()
    .max(50, "Name can be at most 50 characters long"),

  // Optional Make
  make: z
    .string()
    .max(50, "Manufacturer name can be at most 50 characters long")
    .nullable()
    .optional(),

  // Optional Model
  model: z
    .string()
    .max(50, "Model name can be at most 50 characters long")
    .nullable()
    .optional(),

  // Mandatory Vehicle Type
  type: z.string().min(1, "Vehicle type is required").trim(),

  // Optional Year
  year: z.coerce.number().nullable().optional(),

  // Optional odometer count
  odometer: z.coerce.number().nullable().optional(),

  // Mandatory odometer type
  odometerType: z.enum(odometerTypeCodes, {
    message: "Odometer type is required",
  }),

  // Optional VIN
  vin: z
    .string()
    .trim()
    .length(17, "VIN must be exactly 17 characters long")
    .nullable()
    .optional()
    .or(z.literal("")),

  // Optional License Plate
  licensePlate: z
    .string()
    .trim()
    .max(10, "License plate must be at most 10 characters long")
    .nullable()
    .optional()
    .or(z.literal("")),

  // Mandatory Fuel Type
  fuelType: z.enum(fuelTypeCodes, {
    message: "Fuel type is required",
  }),
});

export const CreateVehicleSchema = CreateVehicleBodySchema.extend({
  image: imageSchema.optional(),
});

export type CreateVehicleSchemaType = z.infer<typeof CreateVehicleSchema>;
export type CreateVehicleBodySchemaType = z.infer<
  typeof CreateVehicleBodySchema
>;
