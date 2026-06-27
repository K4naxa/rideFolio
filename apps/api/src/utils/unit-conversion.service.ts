import { Injectable } from '@nestjs/common';
import { User, Vehicle } from 'prisma/generated/client';
import { ConsumptionUnitCode, TConversionResult } from '@repo/validation';

const CONVERSION_FACTORS = {
  KM_PER_MILE: 1.60934,
  LITERS_PER_GALLON: 3.78541,
  MPG_DERIVATION: 235.214, // (100km > mi) / (L -> gal) = 62.1371 / 0.264172 = 235.214
};

@Injectable()
export class UnitConversionService {
  private formatValue(value: number, decimals: number = 1): number {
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

  normalizeFuelAmount(fuelAmount: number, type: User['volumeUnit']): number {
    return type === 'GALLON' ? this.gallonsToLiters(fuelAmount) : fuelAmount;
  }
  normalizeOdometer(odometer: number, type: Vehicle['odometerType']): number {
    return type === 'MILE' ? this.milesToKm(odometer) : odometer;
  }

  // DATA GENERATORS
  getVolumeDataByUnitType(volume_L: number, volumeUnitType: User['volumeUnit']): TConversionResult {
    const val = volume_L ?? 0;

    const strategies: Record<User['volumeUnit'], TConversionResult> = {
      LITER: { value: this.formatValue(val), unit: 'L', type: 'LITER' },
      GALLON: { value: this.formatValue(this.litersToGallons(val)), unit: 'gal', type: 'GALLON' },
    };

    const result = strategies[volumeUnitType];
    if (!result) throw new Error(`Unsupported volume unit: ${String(volumeUnitType)}`);
    return result;
  }

  getOdometerDataByType(baseValue: number | null, odometerType: Vehicle['odometerType']): TConversionResult {
    const val = baseValue ?? 0;

    const strategies: Record<Vehicle['odometerType'], TConversionResult> = {
      HOUR: { value: this.formatValue(val), unit: 'h', type: 'HOUR' },
      MILE: { value: this.formatValue(this.kmToMiles(val)), unit: 'mi', type: 'MILE' },
      KILOMETER: { value: this.formatValue(val), unit: 'km', type: 'KILOMETER' },
    };

    const result = strategies[odometerType];
    if (!result) throw new Error(`Unsupported odometer unit: ${String(odometerType)}`);
    return result;
  }

  getConsumptionData(
    baseValue: number | null, // L/h OR L/100km depending on type
    preferredUnit: ConsumptionUnitCode,
    type: 'HOUR' | 'DISTANCE',
  ): TConversionResult {
    const val = baseValue ?? 0;
    const consumptionStrategies: Record<ConsumptionUnitCode, { unit: string; calculate: (v: number) => number }> = {
      // HOUR UNITS
      LITERS_PER_HOUR: { unit: 'L/h', calculate: (v) => v },
      HOURS_PER_LITER: { unit: 'h/L', calculate: (v) => (v > 0 ? 1 / v : 0) },
      HOURS_PER_GALLON: { unit: 'h/gal', calculate: (v) => (v > 0 ? 1 / this.litersToGallons(v) : 0) },
      GALLONS_PER_HOUR: { unit: 'gal/h', calculate: (v) => this.litersToGallons(v) },
      // KILOMETER UNITS
      LITERS_PER_100KM: { unit: 'L/100km', calculate: (v) => v },
      KILOMETERS_PER_LITER: { unit: 'km/L', calculate: (v) => (v > 0 ? 100 / v : 0) },
      KILOMETERS_PER_GALLON: { unit: 'km/gal', calculate: (v) => (v > 0 ? 100 / this.litersToGallons(v) : 0) },
      // MILE UNITS
      MILES_PER_GALLON: { unit: 'mi/gal', calculate: (v) => (v > 0 ? CONVERSION_FACTORS.MPG_DERIVATION / v : 0) },
      MILES_PER_LITER: { unit: 'mi/L', calculate: (v) => (v > 0 ? this.kmToMiles(100 / v) : 0) },
      GALLONS_PER_100_MILES: {
        unit: 'gal/100mi',
        calculate: (v) => (v > 0 ? (v / CONVERSION_FACTORS.LITERS_PER_GALLON) * (100 / this.kmToMiles(100)) : 0),
      },
    };

    const strategy = consumptionStrategies[preferredUnit];

    if (!strategy) throw new Error(`Unsupported consumption unit: ${String(preferredUnit)}`);

    return {
      value: this.formatValue(strategy.calculate(val)),
      unit: strategy.unit,
      type: type,
    };
  }
}
