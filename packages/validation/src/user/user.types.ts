import type { ImageAsset } from "../file";
import type { UserPreferences } from "../preferences";

/**
 * The one identity payload. Anywhere a user is referenced as the actor or
 * subject of something — vehicle owner, group member, log creator — this is
 * the shape.
 */
export type UserSummary = {
  id: string;
  name: string;
  image: ImageAsset | null;
};

export type UserProfile = {
  id: string;
  name: string;
  email: string;
  image: ImageAsset | null;
  createdAt: Date;

  subscriptionPlan: {
    code: string;
    name: string;
    nameKey: string;
  };

  preferences: UserPreferences;
};

/**
 * Profile display counters. Kept off UserProfile because that payload is
 * patched in place by the preference/image mutations, which have no business
 * recomputing counts.
 *
 * Entry counts are "logged by this user" — they follow the creator, not the
 * vehicle, so they survive a vehicle being transferred away or unshared.
 */
export type UserStats = {
  vehicleCount: number;
  entries: {
    total: number;
    refills: number;
    maintenances: number;
  };
};

export type UserEntitlements = {
  maxVehicles: number;
  maxFileStorageBytes: number;
  usedVehicles: number;
  usedFileStorageBytes: number;
  canUploadFiles: boolean;
};
