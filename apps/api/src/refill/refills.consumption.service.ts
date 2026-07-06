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

  /**
   * Returns the calculated consumption values for a refill if possible.
   * if no previous full refill is found, it returns null.
   * if a skipped refill is found before a full refill, it returns null.
   * @param refill
   * @param odometerValue
   * @param fuelLiters
   * @param isHourly
   * @param tx
   */
  async calculateRefillConsumption(
    refill: RefillSchemaOutput | Refill,
    odometerValue: number,
    fuelLiters: number,
    isHourly: boolean,
    tx?: Prisma.TransactionClient,
  ): Promise<ConsumptionResult> {
    // Return null if the refill is not a full refill
    if (!refill.fullRefill)
      return {
        consumptions: this.formatReturnConsumptions(null, isHourly),
        validFuel: null,
        validUnits: null,
      };

    const previousFullRefill = await this.refillsRepo.findPreviousFullRefill(refill.vehicleId, refill.date, tx);

    // Early return if no valid previous full refill was found
    if (!previousFullRefill)
      return {
        consumptions: this.formatReturnConsumptions(null, isHourly),
        validFuel: null,
        validUnits: null,
      };

    // Get all refills for the vehicle up to the previous full refill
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

  /**
   * Recalculates the consumption of an existing refill.
   * Used to recalculate the existing refill when its consumption variables are changed.
   * (New refill is created between this and the previous full refill)
   * @param refill old refill to recalculate consumption for
   * @param isHourly is the vehicles odometer hourly or distance driven
   * @param tx optional transaction client to use for the query
   */
  async recalculateRefillConsumption(
    refill: Refill | null,
    isHourly: boolean,
    tx?: Prisma.TransactionClient,
  ): Promise<ConsumptionResult> {
    // Early return if no refill was found
    if (!refill)
      return { consumptions: this.formatReturnConsumptions(null, isHourly), validFuel: null, validUnits: null };

    const odometerValue = this.refillValidation.getOdometerValue(refill, isHourly);
    const fuelLiters = refill.fuelAmount_L;

    return this.calculateRefillConsumption(refill, odometerValue, fuelLiters, isHourly, tx);
  }

  calculateLifetimeStatDeltas(
    currentConsumption: ConsumptionResult,
    oldNextConsumption: ConsumptionResult,
    newNextConsumption: ConsumptionResult,
  ): {
    validFuelDelta: number;
    validUnitsDelta: number;
  } {
    const addedFuel = (currentConsumption.validFuel ?? 0) + (newNextConsumption.validFuel ?? 0);
    const addedUnits = (currentConsumption.validUnits ?? 0) + (newNextConsumption.validUnits ?? 0);

    const removedFuel = oldNextConsumption.validFuel ?? 0;
    const removedUnits = oldNextConsumption.validUnits ?? 0;

    return {
      validFuelDelta: addedFuel - removedFuel,
      validUnitsDelta: addedUnits - removedUnits,
    };
  }
}
