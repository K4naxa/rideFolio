import type { ConsumptionUnitCode, Measurement, OdometerTypeCode } from "../core";
import type { UserSummary } from "../user";

export interface Refill {
  id: string;

  date: Date;
  odometer: Measurement & {
    value: number;
  };
  fullRefill: boolean;
  skippedRefill: boolean;
  vehicleId: string;
  fuelVolume: Measurement;
  pricePerUnit: number | null;
  costTotal: number | null;
  notes: string | null;
  consumption: Measurement | null;
  creator: UserSummary | null;
  createdAt: Date;
}

/**
 * One anchored consumption period, in normalized units (km/h, liters). Raw on
 * purpose: buckets are aggregated by summing numerators and denominators before
 * dividing, so the client needs the parts rather than a finished ratio.
 *
 * `validPeriodCost` is null whenever any refill in the period had no cost
 * logged, so cost aggregates can skip it instead of understating the total.
 */
export type RefillSeriesPoint = {
  date: Date;
  odometer: number;
  validUnits: number | null;
  validFuelVolume: number | null;
  validPeriodCost: number | null;
};

/**
 * A vehicle's whole consumption history in one payload.
 *
 * Deliberately unfiltered: ranges and buckets are derived on the client, so
 * every view sharing this cache entry can slice it differently without a
 * refetch. `units` travels with the points because they are normalized — the
 * client formats them itself via `calculateConsumption`.
 */
export type RefillSeries = {
  points: RefillSeriesPoint[];
  units: {
    consumptionUnitCode: ConsumptionUnitCode;
    odometerType: OdometerTypeCode;
  };
  /** True when the vehicle has more history than the response cap allows. */
  truncated: boolean;
};
