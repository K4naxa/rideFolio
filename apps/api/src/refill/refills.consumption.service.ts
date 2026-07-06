import { Injectable } from '@nestjs/common';
import { calculateBaseConsumption } from '../utils/consumption-math.utils';
import { RefillSchemaOutput } from '@repo/validation';
import { Prisma, Refill } from 'prisma/generated/client';
import { RefillsRepository } from './refills.repository.service';
import { RefillsValidationService } from './refills.validation.service';

type ConsumptionResult = {
  consumptions: Pick<Refill, 'consumption_L_per_100km' | 'consumption_L_per_hour'>;
  validFuel: number | null;
  validUnits: number | null;
};

@Injectable()
export class RefillsConsumptionService {
  constructor(
    private refillsRepo: RefillsRepository,
    private refillValidation: RefillsValidationService,
  ) {}

  private formatReturnConsumptions(
    value: number | null,
    isHourly: boolean,
  ): Pick<Refill, 'consumption_L_per_100km' | 'consumption_L_per_hour'> {
    if (!value)
      return {
        consumption_L_per_100km: null,
        consumption_L_per_hour: null,
      };

    return {
      consumption_L_per_100km: isHourly ? null : value,
      consumption_L_per_hour: isHourly ? value : null,
    };
  }

  calculatePeriodConsumption(periodUnits: number, periodFuelConsumed: number, isHourly: boolean): ConsumptionResult {
    if (periodUnits <= 0)
      return {
        consumptions: this.formatReturnConsumptions(null, isHourly),
        validFuel: null,
        validUnits: null,
      };

    const consumption = calculateBaseConsumption(periodFuelConsumed, periodUnits, isHourly);

    return {
      consumptions: this.formatReturnConsumptions(consumption, isHourly),
      validFuel: periodFuelConsumed,
      validUnits: periodUnits,
    };
  }

  async calculateRefillConsumption(
    refill: RefillSchemaOutput | Refill,
    odometerValue: number,
    fuelLiters: number,
    isHourly: boolean,
    tx?: Prisma.TransactionClient,
  ): Promise<ConsumptionResult> {
    const previousFullRefill = await this.refillsRepo.findPreviousFullRefill(refill.vehicleId, refill.date, tx);

    // Early return if no valid previous full refill was found
    if (!previousFullRefill)
      return {
        consumptions: this.formatReturnConsumptions(null, isHourly),
        validFuel: null,
        validUnits: null,
      };

    // Get all refills for the vehicle upto the previous full refill
    // We need the fuel volume total to calculate period consumption
    const periodRefills = await this.refillsRepo.getRefillsBetweenDates(
      refill.vehicleId,
      refill.date,
      previousFullRefill.date,
      tx,
    );

    // calculate period total fuel volume
    const totalFuelVolume = periodRefills.reduce((sum: number, refill) => sum + refill.fuelAmount_L, 0) + fuelLiters;
    // Calculate period distance/hours
    const totalUnits = odometerValue - this.refillValidation.getOdometerValue(previousFullRefill, isHourly);

    // calculate and return consumption
    return this.calculatePeriodConsumption(totalUnits, totalFuelVolume, isHourly);
  }
}
