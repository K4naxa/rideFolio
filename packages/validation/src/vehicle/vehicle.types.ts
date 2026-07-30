import type { ImageAsset } from "../file";
import type { UserSummary } from "../user";
import type { Measurement, OdometerTypeCode, OdometerUnit } from "../core";
import { defineRegistry } from "../core";

// Vehicle Fuel Types
const fuel = defineRegistry({
  GASOLINE: {
    code: "GASOLINE",
    label: "Gasoline",
    nameKey: "vehicle.fuelTypes.gasoline",
  },
  DIESEL: {
    code: "DIESEL",
    label: "Diesel",
    nameKey: "vehicle.fuelTypes.diesel",
  },
  HYBRID: {
    code: "HYBRID",
    label: "Hybrid",
    nameKey: "vehicle.fuelTypes.hybrid",
  },
});

export const FUEL_TYPES = fuel.entries;
export const fuelTypeCodes = fuel.codes;
export type FuelTypeCode = (typeof fuelTypeCodes)[number];

export type VehicleCategory = {
  code: string;
  nameKey: string;
  icon: string | null;
};

export type OdometerReading = {
  value: number | null;
  lastRefillValue: number | null;
  unit: OdometerUnit;
  type: OdometerTypeCode;
};

export type Vehicle = {
  id: string;
  name: string;

  type: VehicleCategory;
  image: ImageAsset | null;

  make: string | null;
  model: string | null;
  licensePlate: string | null;
  vin: string | null;
  year: number | null;

  fuelType: FuelTypeCode;
  odometerData: OdometerReading;

  owner: UserSummary;
  /**
   * The group this vehicle reaches the current viewer through, or null when
   * they own it directly. Computed per-viewer, so it is only meaningful on a
   * payload fetched for a specific user.
   */
  sharedVia: { id: string; name: string } | null;
};

export type VehicleLifetimeStats = {
  totalFuelConsumed: Measurement;
  totalCost: number | null;
  totalTrackedOdometer: Measurement;
  consumption: Measurement;
};

export type VehicleDetails = {
  vehicle: Vehicle;
  createdAt: string;

  lifetimeStats: VehicleLifetimeStats;

  counts: {
    refills: number;
    maintenances: number;
    todos: number;
    notes: number;
    shoppingItems: number;
  };
};
