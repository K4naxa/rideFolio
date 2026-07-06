import { Injectable, Logger } from '@nestjs/common';
import { AppBadRequestException } from '../exceptions';
import { Refill } from 'prisma/generated/client';

@Injectable()
export class RefillsValidationService {
  constructor() {}

  /**
   * Validates that the odometer value is within the range of the previous and next refills.
   * @param normalizedOdometer
   * @param previousRefill
   * @param nextRefill
   * @param isHourly
   */
  validateOdometerValue(
    normalizedOdometer: number,
    previousRefill: Refill | null,
    nextRefill: Refill | null,
    isHourly: boolean,
  ): void {
    if (!previousRefill && !nextRefill) return;

    const minValue = previousRefill ? this.getOdometerValue(previousRefill, isHourly) : null;

    const maxValue = nextRefill ? this.getOdometerValue(nextRefill, isHourly) : null;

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
        message = 'Refill already created for this odometer value';
      }

      throw AppBadRequestException.fieldError('odometer', message);
    }
  }

  /**
   * Returns the correct odometer value from Refill based on the isHourly param.
   * @param refill
   * @param isHourly
   */
  getOdometerValue(refill: Refill, isHourly: boolean): number {
    const value = isHourly ? refill.odometer_hour : refill.odometer_km;
    if (value === null || value === undefined) {
      Logger.error('odometer value is null', 'getOdometerValue', {
        refill: refill,
        isHourly: isHourly,
      });
      throw AppBadRequestException.unknown();
    }

    return value;
  }
}
