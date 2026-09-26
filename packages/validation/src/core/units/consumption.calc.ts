import type { Measurement } from "../measurement.types";
import type { ConsumptionUnitCode } from "./consumption";

export const CONVERSION_FACTORS = {
  KM_PER_MILE: 1.60934,
  LITERS_PER_GALLON: 3.78541,
};

/**
 * One anchored consumption period, in normalized units (km or hours, liters).
 *
 * Kept as the raw numerator/denominator rather than a finished ratio so periods
 * can be summed before dividing — see `aggregateConsumption`.
 */
export type ConsumptionSample = {
  validUnits: number | null;
  validFuelVolume: number | null;
};

function formatValue(value: number, decimals: number = 2): number {
  if (isNaN(value) || !isFinite(value)) return 0;
  return Number(value.toFixed(decimals));
}

/**
 * Formats a consumption period into the unit the viewer prefers.
 *
 * Shared between the API and the client on purpose: the client aggregates its
 * own buckets from raw series points, and any second implementation of this
 * would eventually disagree with the server's numbers.
 */
export function calculateConsumption(
  sample: ConsumptionSample,
  preferredUnit: ConsumptionUnitCode,
): Measurement {
  const units = sample.validUnits ?? 0;
  const liters = sample.validFuelVolume ?? 0;

  // Pre-calculations to keep the strategy map cleaner
  const miles = units / CONVERSION_FACTORS.KM_PER_MILE;
  const gallons = liters / CONVERSION_FACTORS.LITERS_PER_GALLON;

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
    value: hasValidData ? formatValue(strategy.calculate()) : null,
    unit: strategy.unit,
    type: preferredUnit,
  };
}

/**
 * Consumption across several periods, weighted by distance.
 *
 * Sums the numerators and denominators before dividing, so a short tank cannot
 * pull the result as far as a long one. Averaging the per-period ratios instead
 * would over-weight short periods — use this for every bucket and lifetime
 * figure rather than taking the mean of `calculateConsumption` results.
 */
export function aggregateConsumption(
  samples: ConsumptionSample[],
  preferredUnit: ConsumptionUnitCode,
): Measurement {
  const totals = samples.reduce<{
    validUnits: number;
    validFuelVolume: number;
  }>(
    (sum, sample) => {
      // A period missing either half contributes neither, so the ratio stays honest
      if (sample.validUnits === null || sample.validFuelVolume === null)
        return sum;
      return {
        validUnits: sum.validUnits + sample.validUnits,
        validFuelVolume: sum.validFuelVolume + sample.validFuelVolume,
      };
    },
    { validUnits: 0, validFuelVolume: 0 },
  );

  return calculateConsumption(totals, preferredUnit);
}
