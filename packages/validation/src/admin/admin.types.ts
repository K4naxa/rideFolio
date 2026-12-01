import type { Feedback } from "../feedback/feedback.types";
import type { ImageAsset } from "../file";
import type { UserEntitlements } from "../user/user.types";
import type { GrantValues } from "../grant/grant.types";

export type AdminUserListItem = {
  id: string;
  name: string;
  email: string;
  role: string | null;
  emailVerified: boolean;
  banned: boolean | null;
  image: ImageAsset | null;
  plan: { code: string; name: string };
  createdAt: Date;
  lastActiveAt: Date | null;
  vehicleCount: number;
  /** Refills + services logged in the last 30 days. */
  logs30d: number;
};

export type AdminUserList = {
  items: AdminUserListItem[];
  total: number;
  plans: { code: string; name: string }[];
};

export type AdminUserVehicle = {
  id: string;
  name: string;
  type: string;
  make: string | null;
  model: string | null;
  year: number | null;
  odometer: number | null;
  odometerType: string;
  refills: number;
  services: number;
  /** In at least one group, so others can log on it too. */
  shared: boolean;
};

/**
 * One user's admin view. Counts, dates and vehicle identity only: no plates,
 * VINs, costs, note or to-do text, or uploaded files.
 */
export type AdminUserDetail = Omit<AdminUserListItem, "vehicleCount" | "logs30d"> & {
  banReason: string | null;
  banExpires: Date | null;
  onboardingCompleted: boolean;
  entitlements: UserEntitlements;
  groupCount: number;
  totals: { refills: number; services: number; notes: number; todos: number };
  /** Refills + services per 7-day window, oldest first; the last entry is the past 7 days. */
  weeklyLogs: number[];
  vehicles: AdminUserVehicle[];
  /** Benefit grants that currently count towards the limits: not revoked, not expired. Soonest to end first. */
  benefits: AdminUserBenefit[];
};

export type AdminUserBenefit = {
  id: string;
  /** Admin-facing campaign name. */
  name: string;
  /** What the user sees. */
  displayName: string;
  grantedValues: GrantValues;
  grantedAt: Date;
  /** null = permanent. */
  expiresAt: Date | null;
};

/** An active benefit campaign an admin can gift, and whether this user already got it. */
export type AdminBenefitCampaign = {
  id: string;
  /** Admin-facing name. */
  name: string;
  /** What the user sees. */
  displayName: string;
  grants: GrantValues;
  /** Days the benefit lasts from gifting; null = permanent. */
  grantDurationDays: number | null;
  /** The user has (or had) it: a campaign is given once per user. */
  held: boolean;
};

/** A feedback report as the admin triage view shows it: the report plus who sent it. */
export type AdminFeedback = Feedback & {
  user: { id: string; name: string; email: string; image: ImageAsset | null };
};
