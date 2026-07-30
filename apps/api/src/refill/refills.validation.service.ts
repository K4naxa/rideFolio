import { Injectable } from "@nestjs/common";
import { AppBadRequestException } from "../exceptions";
import type { Prisma } from "prisma/generated/client";

@Injectable()
export class RefillsValidationService {
  constructor() {}

  /**
   * Validates that the odometer value is within the range of the previous and next refills.
   * @param normalizedOdometer
   * @param previousRefill
   * @param nextRefill
   */
  validateOdometerValue(
    normalizedOdometer: number,
    previousRefill: Prisma.RefillModel | null,
    nextRefill: Prisma.RefillModel | null,
  ): void {
    if (!previousRefill && !nextRefill) return;

    const minValue = previousRefill ? previousRefill.odometer : null;
    const maxValue = nextRefill ? nextRefill.odometer : null;

    const isBelowMin = minValue !== null && normalizedOdometer < minValue;
    const isAboveMax = maxValue !== null && normalizedOdometer > maxValue;
    const isDuplicateValue =
      normalizedOdometer == minValue || normalizedOdometer == maxValue;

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
}
