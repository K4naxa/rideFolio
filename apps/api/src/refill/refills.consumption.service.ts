import { Injectable } from '@nestjs/common';
import { calculateBaseConsumption } from '../utils/consumption-math.utils';

type ConsumptionResult = {
  consumption: number;
  validFuel: number;
  validUnits: number;
} | null;

@Injectable()
export class RefillsConsumptionService {
  constructor() {}

  calculatePeriodConsumption(
    currentOdometer: number,
    previousOdometer: number,
    periodFuelConsumed: number,
    isHourly: boolean,
  ): ConsumptionResult {
    const units = currentOdometer - previousOdometer;

    if (units <= 0) return null;

    const consumption = calculateBaseConsumption(periodFuelConsumed, units, isHourly);

    return { consumption, validFuel: periodFuelConsumed, validUnits: units };
  }
}
