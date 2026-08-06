import { Injectable } from "@nestjs/common";
import { RefillOutput } from "@repo/validation";
import { Prisma } from "prisma/generated/client";
import { RefillsRepository } from "./refills.repository.service";

type ConsumptionResult = Pick<
  Prisma.RefillModel,
  "validUnits" | "validFuelVolume" | "validPeriodCost"
>;

@Injectable()
export class RefillsConsumptionService {
  constructor(private refillsRepo: RefillsRepository) {}

  // Used to return null if no valid values are found or if the refill is not a full refill
  nullResult = {
    validUnits: null,
    validFuelVolume: null,
    validPeriodCost: null,
  };

  /**
   * Returns the calculated consumption values for a refill if possible.
   * if no previous full refill is found, it returns null.
   * if a skipped refill is found before a full refill, it returns null.
   * @param refill
   * @param odometerValue
   * @param fuelLiters
   * @param tx
   */
  async calculateRefillConsumption(
    refill: RefillOutput | Prisma.RefillModel,
    odometerValue: number,
    fuelLiters: number,
    tx?: Prisma.TransactionClient,
  ): Promise<ConsumptionResult> {
    // Return null if the refill is not a full refill or it has previous refill marked as missed
    const hasMissed = refill.skippedRefill;
    if (!refill.fullRefill || hasMissed) return this.nullResult;

    const previousFullRefill = await this.refillsRepo.findPreviousFullRefill(
      refill.vehicleId,
      refill.date,
      tx,
    );

    // Early return if no valid previous full refill was found
    if (!previousFullRefill) return this.nullResult;

    // Get all refills for the vehicle up to the previous full refill
    // We need the fuel volume total to calculate period consumption
    const periodRefills = await this.refillsRepo.getRefillsBetweenDates(
      refill.vehicleId,
      refill.date,
      previousFullRefill.date,
      tx,
    );

    // calculate period total fuel volume
    const totalFuelVolume =
      periodRefills.reduce(
        (sum: number, refill) => sum + refill.fuelAmount_L,
        0,
      ) + fuelLiters;
    // Calculate period distance/hours
    const totalUnits = odometerValue - previousFullRefill.odometer;

    // Cost is optional per refill, so it is all-or-nothing: a single unpriced
    // refill in the period would silently understate the total.
    const refillCost = refill.costTotal ?? null;
    const hasCompleteCosts =
      refillCost !== null &&
      periodRefills.every((periodRefill) => periodRefill.costTotal !== null);

    // calculate and return consumption
    return {
      validUnits: totalUnits,
      validFuelVolume: totalFuelVolume,
      validPeriodCost: hasCompleteCosts
        ? periodRefills.reduce(
            (sum: number, periodRefill) => sum + (periodRefill.costTotal ?? 0),
            refillCost ?? 0,
          )
        : null,
    };
  }

  /**
   * Recalculates the next full refill consumption values.
   * Fetches the next full refill from the date and recalculates the consumption values.
   * @param vehicleId
   * @param date
   * @param tx
   */
  async recalculateNextFullRefill(
    vehicleId: string,
    date: Date,
    tx: Prisma.TransactionClient,
  ) {
    const nextFullRefill = await this.refillsRepo.findNextFullRefillFromDate(
      vehicleId,
      date,
      tx,
    );
    if (!nextFullRefill) return;

    const newConsumptionValues = await this.calculateRefillConsumption(
      nextFullRefill,
      nextFullRefill.odometer,
      nextFullRefill.fuelAmount_L,
      tx,
    );

    await tx.refill.update({
      where: { id: nextFullRefill.id },
      data: {
        validUnits: newConsumptionValues.validUnits,
        validFuelVolume: newConsumptionValues.validFuelVolume,
        validPeriodCost: newConsumptionValues.validPeriodCost,
      },
    });
  }

  async syncAffectedFullRefills(
    newRefill: Prisma.RefillModel,
    tx: Prisma.TransactionClient,
  ) {
    const nextFullRefillOrNull =
      await this.refillsRepo.findNextFullRefillFromDate(
        newRefill.vehicleId,
        newRefill.date,
        tx,
      );
    if (!nextFullRefillOrNull) return;

    if (newRefill.skippedRefill && !newRefill.fullRefill) {
      // Invalidate the next full refill period
      await tx.refill.update({
        where: { id: nextFullRefillOrNull.id },
        data: this.nullResult,
      });
    } else {
      // Whether it's a full or partial refill, recalculating the next one from scratch guarantees 100% accuracy
      await this.recalculateNextFullRefill(
        newRefill.vehicleId,
        newRefill.date,
        tx,
      );
    }
  }
}
