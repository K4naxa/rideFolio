import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import { ConsumptionUnitCode, Measurement } from "@repo/validation";

const CONVERSION_FACTORS = {
  KM_PER_MILE: 1.60934,
  LITERS_PER_GALLON: 3.78541,
};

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

  /**
   * Get formatted consumption data based for the client on the given consumption value and users preferred consumption unit.
   * @param consumptionValues
   * @param preferredUnit
   */
  getConsumptionData(
    consumptionValues: Pick<
      Prisma.RefillModel,
      "validUnits" | "validFuelVolume"
    >,
    preferredUnit: ConsumptionUnitCode,
  ): Measurement {
    const units = consumptionValues.validUnits ?? 0;
    const liters = consumptionValues.validFuelVolume ?? 0;

    // Pre-calculations to keep the strategy map cleaner
    const miles = this.kmToMiles(units);
    const gallons = this.litersToGallons(liters);

    const consumptionStrategies: Record<
      ConsumptionUnitCode,
      { unit: string; calculate: () => number }
    > = {
      // HOUR UNITS
      LITERS_PER_HOUR: { unit: "L/h", calculate: () => liters / units },
      HOURS_PER_LITER: { unit: "h/L", calculate: () => units / liters },
      HOURS_PER_GALLON: { unit: "h/gal", calculate: () => units / gallons },
      GALLONS_PER_HOUR: { unit: "gal/h", calculate: () => gallons / units },
      // KILOMETER UNITS
      LITERS_PER_100KM: {
        unit: "L/100km",
        calculate: () => (liters / units) * 100,
      },
      KILOMETERS_PER_LITER: { unit: "km/L", calculate: () => units / liters },
      KILOMETERS_PER_GALLON: {
        unit: "km/gal",
        calculate: () => units / gallons,
      },
      // MILE UNITS
      MILES_PER_GALLON: { unit: "mi/gal", calculate: () => miles / gallons },
      MILES_PER_LITER: { unit: "mi/L", calculate: () => miles / liters },
      GALLONS_PER_100_MILES: {
        unit: "gal/100mi",
        calculate: () => (gallons / miles) * 100,
      },
    };

    const strategy = consumptionStrategies[preferredUnit];
    if (!strategy)
      throw new Error(`Unsupported consumption unit: ${String(preferredUnit)}`);

    // Prevent division by zero or NaN values cleanly
    const hasValidData = units > 0 && liters > 0;

    return {
      value: hasValidData ? this.formatValue(strategy.calculate()) : null,
      unit: strategy.unit,
    };
  }
}
