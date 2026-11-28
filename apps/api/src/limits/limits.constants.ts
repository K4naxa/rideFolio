import type { Prisma } from "prisma/generated/client";

export const FAIR_USE_COUNT_LIMITS: Record<
  Extract<Prisma.ModelName, "Refill" | "ServiceRecord" | "Note" | "Todo" | "Group">,
  number
> = {
  Refill: 2000,
  ServiceRecord: 1000,
  Note: 500,
  Todo: 200,
  Group: 100,
} as const;

export type FAIR_USE_MODEL = keyof typeof FAIR_USE_COUNT_LIMITS;

/**
 * The subset of fair-use models that hang off a single vehicle and can be
 * counted with `where: { vehicleId }`.
 *
 * Group is scoped through GroupMember, so it is counted per-user by its own
 * service rather than via LimitsService.enforceRecordLimit.
 */
export type VEHICLE_SCOPED_MODEL = Exclude<FAIR_USE_MODEL, "Group">;
