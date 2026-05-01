import type { TConversionResult } from "../vehicle";
import type { UserMinimal } from "../user";

export type MaintenanceCategoryWithParts = {
  id: string;
  code: string;
  name: string;
  sortOrder: number;
  parts: MaintenanceCategoryPart[];
};

export type MaintenanceCategoryPart = {
  categoryId: string;
  code: string;
  id: string;
  name: string;
  validLocations?: PartLocation[];
};

export type PartLocation = {
  id: string;
  code: string;
  name: string;
};

export type MaintenancePartDisplay = {
  groupId: string;
  partId: string;
  partCode: string;
  name: string;
  customName?: string | null;
  label?: string | null;
  description?: string | null;
  category: {
    name: string;
  };

  locations: PartLocation[];
};

export type ClientMaintenance = {
  id: string;
  date: Date;
  title: string;
  serviceProvider: string | null;
  vehicleId: string;
  notes: string | null;
  costTotal: number | null;
  creator: UserMinimal | null;
  parts: MaintenancePartDisplay[];
  odometerData: TConversionResult;
};
