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
