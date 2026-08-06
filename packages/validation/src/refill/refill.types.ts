import type { Measurement } from "../core";
import type { UserSummary } from "../user";

export interface Refill {
  id: string;

  date: Date;
  odometer: Measurement;
  fullRefill: boolean;
  skippedRefill: boolean;
  vehicleId: string;
  fuelVolume: Measurement;
  pricePerUnit: number | null;
  costTotal: number | null;
  notes: string | null;
  consumption: Measurement | null;
  creator: UserSummary | null;
}

export type ConsumptionChartValue = {
  date: Date;
  consumption: Measurement;
};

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
