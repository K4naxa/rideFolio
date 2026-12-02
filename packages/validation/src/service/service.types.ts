import z from "zod";
import type { Measurement } from "../core";
import type { MediaAsset } from "../file";
import type { UserSummary } from "../user";

export enum PartCategory {
  ENGINE = "ENGINE",
  TRANSMISSION_AND_DRIVETRAIN = "TRANSMISSION_AND_DRIVETRAIN",
  COOLING = "COOLING",
  FUEL = "FUEL",
  EXHAUST_AND_EMISSIONS = "EXHAUST_AND_EMISSIONS",
  BRAKES = "BRAKES",
  SUSPENSION_AND_STEERING = "SUSPENSION_AND_STEERING",
  TIRES_AND_WHEELS = "TIRES_AND_WHEELS",
  ELECTRICAL = "ELECTRICAL",
  HVAC = "HVAC",
  FLUIDS_AND_FILTERS = "FLUIDS_AND_FILTERS",
  BODY_AND_EXTERIOR = "BODY_AND_EXTERIOR",
  INTERIOR = "INTERIOR",
  MARINE = "MARINE",
  OTHER = "OTHER",
}

export type ServiceItemView = {
  id: string;
  rawPartName: string;
  canonicalPartId: string | null;

  productName: string | null;
  notes: string | null;
  cost: number | null;

  positions: PartPosition[];
  attachments: MediaAsset[];
};

export type ServiceRecordView = {
  id: string;
  date: Date;
  createdAt: Date;
  title: string;
  serviceProvider: string | null;
  vehicleId: string;
  notes: string | null;
  costTotal: number | null;
  creator: UserSummary | null;
  items: ServiceItemView[];
  odometerData: Measurement;
};

export const PartPosition = {
  FRONT: "FRONT",
  REAR: "REAR",
  LEFT: "LEFT",
  RIGHT: "RIGHT",
  FRONT_LEFT: "FRONT_LEFT",
  FRONT_RIGHT: "FRONT_RIGHT",
  REAR_LEFT: "REAR_LEFT",
  REAR_RIGHT: "REAR_RIGHT",
  PORT: "PORT",
  STARBOARD: "STARBOARD",
  BOW: "BOW",
  STERN: "STERN",
} as const;

export type PartPosition = (typeof PartPosition)[keyof typeof PartPosition];

export const partPositionSchema = z.enum(Object.values(PartPosition) as [PartPosition, ...PartPosition[]]);

export interface ServicePartSuggestion {
  canonicalPartId: string | null;
  name: string;
  normalizedName: string;
  positional: boolean;
  vehicleTypes: string[];
  lastUsed: string | null;
}
export type ServicePartCatalog = {
  parts: ServicePartSuggestion[];
  positionsByVehicleType: Record<string, PartPosition[]>;
};
