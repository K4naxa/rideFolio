import type { ImageAsset } from "../file";

// Vehicle Fuel Types
export const FUEL_TYPES = {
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
} as const;
export type FuelTypeCode = keyof typeof FUEL_TYPES;
export const fuelTypeCodes = Object.keys(FUEL_TYPES) as FuelTypeCode[];

// Vehicle Odometer Types
export const ODOMETER_TYPES = {
  KILOMETER: {
    code: "KILOMETER",
    unit: "km",
    label: "Kilometer",
    nameKey: "vehicle.odometerTypes.kilometer",
  },
  MILE: {
    code: "MILE",
    unit: "mi",
    label: "Mile",
    nameKey: "vehicle.odometerTypes.mile",
  },
  HOUR: {
    code: "HOUR",
    unit: "h",
    label: "Hour",
    nameKey: "vehicle.odometerTypes.hour",
  },
} as const;
export type OdometerTypeCode = keyof typeof ODOMETER_TYPES;
export type TOdometerTypeShort =
  (typeof ODOMETER_TYPES)[OdometerTypeCode]["unit"];
export const odometerTypeCodes = Object.keys(
  ODOMETER_TYPES,
) as OdometerTypeCode[];

export function getOdometerUnit(code: string | undefined): string {
  if (!code) return "";
  return ODOMETER_TYPES[code as OdometerTypeCode]?.unit;
}

export type VehicleType = {
  code: string;
  nameKey: string;
  icon: string | null;
};
export type TConversionResult = { value: number; unit: string; type: string };
export type TOdometerData = {
  value: number | null;
  lifeTimeTracked: number | null;
  lastRefillValue: number | null;
  unit: TOdometerTypeShort;
  type: OdometerTypeCode;
};

export type VehicleMinimal = {
  id: string;
  name: string;
  make: string | null;
  model: string | null;
  type: string;
  image: ImageAsset | null;
};

export type BasicVehicle = {
  id: string;
  name: string;

  type: VehicleType;
  image: ImageAsset | null;

  make: string | null;
  model: string | null;
  licensePlate: string | null;
  vin: string | null;
  year: number | null;

  fuelType: FuelTypeCode;
  odometerData: TOdometerData;
};

export type TAccessibleVehicle = {
  isOwnerUser: boolean;
  group: { id: string; name: string } | null;

  vehicleData: BasicVehicle;
};

export type TVehicleOwner = { id: string; name: string };

export type VehicleDetails = {
  vehicle: BasicVehicle;
  owner: TVehicleOwner;
  createdAt: string;

  lifetimeStats: {
    totalFuelConsumed: number | null;
    totalCost: number | null;
    totalTrackedDistance: number | null;
    totalTrackedHours: number | null;
  };

  counts: {
    refills: number;
    maintenances: number;
    todos: number;
    notes: number;
    shoppingItems: number;
  };

  storage: {
    vehicleBytes: number;
    refillBytes: number;
    maintenanceBytes: number;
    todoBytes: number;
    noteBytes: number;
    shoppingBytes: number;
    totalBytes: number;
  };
};
