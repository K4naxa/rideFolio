import type { TAccessibleVehicle, TRefillForClient } from "@repo/validation";
import { buildConversionResult, buildImageAsset } from "../../tests/helpers/utils.ts";

/**
 * `RefillSchema.vehicleId` is a `z.cuid2()`, so a plain `crypto.randomUUID()` fails
 * validation and every submit test would die on the vehicle field. Cuid only asks for
 * a leading "c" and no dashes — stripping the uuid's dashes gets us there.
 */
export const cuid = () => `c${crypto.randomUUID().replace(/-/g, "")}`;

export function buildAccessibleVehicle(values?: {
  id?: string;
  name?: string;
  odometer?: number;
  lastRefillOdometer?: number;
}): TAccessibleVehicle {
  return {
    isOwnerUser: true,
    group: null,
    vehicleData: {
      id: values?.id ?? cuid(),
      name: values?.name ?? "Test Car",
      type: { code: "CAR", name: "Car" },
      image: null,
      make: "Toyota",
      model: "Corolla",
      licensePlate: null,
      vin: null,
      year: 2020,
      fuelType: "PETROL",
      odometerData: {
        value: values?.odometer ?? 10_000,
        lastRefillValue: values?.lastRefillOdometer ?? 10_000,
        unit: "km",
        type: "KILOMETER",
      },
    },
  } as unknown as TAccessibleVehicle;
}

export function buildClientRefill(values?: Partial<TRefillForClient>): TRefillForClient {
  return {
    id: values?.id ?? cuid(),
    vehicleId: values?.vehicleId ?? cuid(),
    date: values?.date ?? new Date("2026-01-15T10:00:00Z"),
    odometer: values?.odometer ?? buildConversionResult({ value: 12_345, unit: "km", type: "DISTANCE" }),
    fuelVolume: values?.fuelVolume ?? buildConversionResult({ value: 45.5 }),
    pricePerUnit: values?.pricePerUnit ?? 1.85,
    costTotal: values?.costTotal ?? 84.18,
    notes: values?.notes ?? "",
    fullRefill: values?.fullRefill ?? true,
    skippedRefill: values?.skippedRefill ?? false,
    consumption: values?.consumption ?? buildConversionResult({ value: 6.4, unit: "l/100km" }),
    creator: values?.creator ?? {
      id: cuid(),
      name: "Test User",
      image: buildImageAsset(),
    },
  } as TRefillForClient;
}
