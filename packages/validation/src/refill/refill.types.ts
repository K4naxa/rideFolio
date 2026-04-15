import type { TConversionResult } from "../vehicle";
import type { UserMinimal } from "../user";

export interface TRefillForClient {
  id: string;

  date: Date;
  odometer: TConversionResult;
  fullRefill: boolean;
  skippedRefill: boolean;
  vehicleId: string;
  fuelVolume: TConversionResult;
  pricePerUnit: number | null;
  costTotal: number | null;
  notes: string | null;
  consumption: TConversionResult | null;
  creator: UserMinimal | null;
}

export type ConsumptionChartValue = {
  date: Date;
  consumption: TConversionResult;
};
