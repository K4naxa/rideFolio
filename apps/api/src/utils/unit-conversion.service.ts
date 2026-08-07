import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import { CONVERSION_FACTORS, Measurement } from "@repo/validation";

@Injectable()
export class UnitConversionService {
  private formatValue(value: number, decimals: number = 2): number {
    if (isNaN(value) || !isFinite(value)) return 0;
    return Number(value.toFixed(decimals));
  }

  // -- BASE CONVERSION --
  milesToKm(miles: number | null | undefined): number {
    return (miles ?? 0) * CONVERSION_FACTORS.KM_PER_MILE;
  }
  kmToMiles(km: number | null): number {
    return (km ?? 0) / CONVERSION_FACTORS.KM_PER_MILE;
  }
  gallonsToLiters(gallons: number | null): number {
    return (gallons ?? 0) * CONVERSION_FACTORS.LITERS_PER_GALLON;
  }
  litersToGallons(liters: number | null): number {
    return (liters ?? 0) / CONVERSION_FACTORS.LITERS_PER_GALLON;
  }

  normalizeFuelAmount(
    fuelAmount: number,
    type: Prisma.UserModel["volumeUnit"],
  ): number {
    return type === "GALLON" ? this.gallonsToLiters(fuelAmount) : fuelAmount;
  }
  normalizeOdometer(
    odometer: number,
    type: Prisma.VehicleModel["odometerType"],
  ): number {
    return type === "MILE" ? this.milesToKm(odometer) : odometer;
  }

  // DATA GENERATORS
  /**
   * Get formatted volume data based for the client on the given volume and preferred volume unit.
   * @param volume_L
   * @param volumeUnitType
   */
  getVolumeDataByType(
    volume_L: number | null,
    volumeUnitType: Prisma.UserModel["volumeUnit"],
  ): Measurement {
    const val = volume_L ?? 0;

    const strategies: Record<Prisma.UserModel["volumeUnit"], Measurement> = {
      LITER: { value: this.formatValue(val), unit: "L", type: "LITER" },
      GALLON: {
        value: this.formatValue(this.litersToGallons(val)),
        unit: "gal",
        type: "GALLON",
      },
    };

    const result = strategies[volumeUnitType];
    if (!result)
      throw new Error(`Unsupported volume unit: ${String(volumeUnitType)}`);
    return result;
  }

  /**
   * Get formatted odometer data based for the client on the given odometer value and vehicle odometer type.
   * @param baseValue
   * @param odometerType
   */
  getOdometerDataByType(
    baseValue: number | null,
    odometerType: Prisma.VehicleModel["odometerType"],
  ): Measurement {
    const val = baseValue ?? 0;

    const strategies: Record<Prisma.VehicleModel["odometerType"], Measurement> =
      {
        HOUR: { value: this.formatValue(val), unit: "h", type: "HOUR" },
        MILE: {
          value: this.formatValue(this.kmToMiles(val)),
          unit: "mi",
          type: "MILE",
        },
        KILOMETER: {
          value: this.formatValue(val),
          unit: "km",
          type: "KILOMETER",
        },
      };

    const result = strategies[odometerType];
    if (!result)
      throw new Error(`Unsupported odometer unit: ${String(odometerType)}`);
    return result;
  }
}
