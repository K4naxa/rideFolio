import { AppBadRequestException } from "../exceptions";
import type { Prisma } from "prisma/generated/client";

/**
 * Validates that the refill fits its datetime slot: no other refill at the same datetime, and the
 * odometer value between the previous and next refills. Refills are ordered by datetime alone, so
 * both rules are needed for that order to match the odometer order.
 * `previousRefill` must be the latest refill at or before `date`, as `findAdjacentRefills` returns it.
 */
export function validateOdometerValue(
  date: Date,
  normalizedOdometer: number,
  previousRefill: Prisma.RefillModel | null,
  nextRefill: Prisma.RefillModel | null,
): void {
  if (previousRefill?.date.getTime() === date.getTime()) {
    throw AppBadRequestException.fieldError("date", "Another refill is already logged at this time.");
  }

  if (!previousRefill && !nextRefill) return;

  const minValue = previousRefill ? previousRefill.odometer : null;
  const maxValue = nextRefill ? nextRefill.odometer : null;

  const isBelowMin = minValue !== null && normalizedOdometer < minValue;
  const isAboveMax = maxValue !== null && normalizedOdometer > maxValue;
  const isDuplicateValue = normalizedOdometer == minValue || normalizedOdometer == maxValue;

  if (isBelowMin || isAboveMax || isDuplicateValue) {
    let message: string;
    if (minValue !== null && maxValue !== null) {
      message = `Odometer must be between ${minValue} and ${maxValue} for the selected date.`;
    } else if (minValue !== null) {
      message = `Odometer must be greater than ${minValue} for the selected date.`;
    } else if (maxValue !== null) {
      message = `Odometer must be less than ${maxValue} for the selected date.`;
    } else {
      message = "Refill already created for this odometer value";
    }

    throw AppBadRequestException.fieldError("odometer", message);
  }
}
