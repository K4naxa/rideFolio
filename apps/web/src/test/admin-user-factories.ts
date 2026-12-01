import type { AdminBenefitCampaign, AdminUserDetail, AdminUserListItem, AdminUserVehicle } from "@repo/validation";

/** A boring list row: verified, not banned, not an admin, on Free, never active. */
export function buildAdminUserListItem(values?: Partial<AdminUserListItem>): AdminUserListItem {
  return {
    id: crypto.randomUUID(),
    name: "Test User",
    email: "test.user@example.com",
    role: "user",
    emailVerified: true,
    banned: false,
    image: null,
    plan: { code: "FREE", name: "Free" },
    createdAt: new Date("2026-01-15T10:00:00Z"),
    lastActiveAt: null,
    vehicleCount: 0,
    logs30d: 0,
    ...values,
  };
}

export function buildAdminUserVehicle(values?: Partial<AdminUserVehicle>): AdminUserVehicle {
  return {
    id: crypto.randomUUID(),
    name: "Daily Driver",
    type: "CAR",
    make: null,
    model: null,
    year: null,
    odometer: null,
    odometerType: "KILOMETER",
    refills: 0,
    services: 0,
    shared: false,
    ...values,
  };
}

/** A boring detail: no vehicles, no activity, Free plan limits with nothing used. */
export function buildAdminUserDetail(values?: Partial<AdminUserDetail>): AdminUserDetail {
  return {
    id: crypto.randomUUID(),
    name: "Test User",
    email: "test.user@example.com",
    role: "user",
    emailVerified: true,
    banned: false,
    banReason: null,
    banExpires: null,
    image: null,
    plan: { code: "FREE", name: "Free" },
    createdAt: new Date("2026-01-15T10:00:00Z"),
    lastActiveAt: null,
    onboardingCompleted: true,
    entitlements: {
      maxVehicles: 2,
      maxFileStorageBytes: 0,
      usedVehicles: 0,
      usedFileStorageBytes: 0,
      canUploadFiles: false,
    },
    groupCount: 0,
    totals: { refills: 0, services: 0, notes: 0, todos: 0 },
    weeklyLogs: Array.from({ length: 12 }, () => 0),
    vehicles: [],
    benefits: [],
    ...values,
  };
}

/** An active campaign the user doesn't have yet: one extra vehicle, permanent. */
export function buildAdminBenefitCampaign(values?: Partial<AdminBenefitCampaign>): AdminBenefitCampaign {
  return {
    id: crypto.randomUUID(),
    name: "Support goodwill",
    displayName: "A thank-you from rideFolio",
    grants: { extraVehicles: 1, extraFileStorageBytes: 0 },
    grantDurationDays: null,
    held: false,
    ...values,
  };
}
