import type { Measurement } from "../measurement.types";
import type { OdometerTypeCode } from "./odometer";
import type { VolumeUnitCode } from "./volume";

/*
  The database stores distance in km and volume in liters. These convert between those and the
  unit the user or vehicle uses, shared by the API and the web app so both round the same way.
*/
export const CONVERSION_FACTORS = {
  KM_PER_MILE: 1.60934,
  LITERS_PER_GALLON: 3.78541,
};

function formatValue(value: number, decimals: number = 2): number {
  if (isNaN(value) || !isFinite(value)) return 0;
  return Number(value.toFixed(decimals));
}

export function milesToKm(miles: number | null | undefined): number {
  return (miles ?? 0) * CONVERSION_FACTORS.KM_PER_MILE;
}
export function kmToMiles(km: number | null): number {
  return (km ?? 0) / CONVERSION_FACTORS.KM_PER_MILE;
}
export function gallonsToLiters(gallons: number | null): number {
  return (gallons ?? 0) * CONVERSION_FACTORS.LITERS_PER_GALLON;
}
export function litersToGallons(liters: number | null): number {
  return (liters ?? 0) / CONVERSION_FACTORS.LITERS_PER_GALLON;
}

/** Converts an entered fuel amount to liters. */
export function normalizeFuelAmount(fuelAmount: number, volumeUnit: VolumeUnitCode): number {
  return volumeUnit === "GALLON" ? gallonsToLiters(fuelAmount) : fuelAmount;
}

/** Converts an entered odometer reading to km (hours stay hours). */
export function normalizeOdometer(odometer: number, odometerType: OdometerTypeCode): number {
  return odometerType === "MILE" ? milesToKm(odometer) : odometer;
}

/** A stored volume in liters, in the user's preferred unit. */
export function getVolumeDataByType(volume_L: number | null, volumeUnit: VolumeUnitCode): Measurement {
  const val = volume_L ?? 0;

  const strategies: Record<VolumeUnitCode, Measurement> = {
    LITER: { value: formatValue(val), unit: "L", type: "LITER" },
    GALLON: { value: formatValue(litersToGallons(val)), unit: "gal", type: "GALLON" },
  };

  const result = strategies[volumeUnit];
  if (!result) throw new Error(`Unsupported volume unit: ${String(volumeUnit)}`);
  return result;
}

/** A stored odometer value in km (or hours), in the vehicle's odometer unit. */
export function getOdometerDataByType(baseValue: number | null, odometerType: OdometerTypeCode): Measurement {
  const val = baseValue ?? 0;

  const strategies: Record<OdometerTypeCode, Measurement> = {
    HOUR: { value: formatValue(val), unit: "h", type: "HOUR" },
    MILE: { value: formatValue(kmToMiles(val)), unit: "mi", type: "MILE" },
    KILOMETER: { value: formatValue(val), unit: "km", type: "KILOMETER" },
  };

  const result = strategies[odometerType];
  if (!result) throw new Error(`Unsupported odometer unit: ${String(odometerType)}`);
  return result;
}
