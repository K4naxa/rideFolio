import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import type { Prisma } from "prisma/generated/client";

@Injectable()
export class RefillsRepository {
  constructor(private prisma: PrismaService) {}

  async findAdjacentRefills(
    vehicleId: string,
    dateTime: Date,
    tx?: Prisma.TransactionClient,
    options?: {
      excludeRefillId?: string;
    },
  ): Promise<{
    previousRefill: Prisma.RefillModel | null;
    nextRefill: Prisma.RefillModel | null;
  }> {
    const transactionClient = tx ? tx : this.prisma;
    const previousRefill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { lt: dateTime },
        NOT: options?.excludeRefillId
          ? { id: options.excludeRefillId }
          : undefined,
      },
      orderBy: { date: "desc" },
    });

    const nextRefill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { gt: dateTime },
        NOT: options?.excludeRefillId
          ? { id: options.excludeRefillId }
          : undefined,
      },
      orderBy: { date: "asc" },
    });

    return {
      previousRefill,
      nextRefill,
    };
  }

  /**
   * Returns the next full refill from the given date.
   * returns null if no full refill is found OR we hit a skipped refill first.
   */
  async findNextFullRefillFromDate(
    vehicleId: string,
    date: Date,
    tx?: Prisma.TransactionClient,
  ): Promise<Prisma.RefillModel | null> {
    const transactionClient = tx ? tx : this.prisma;

    const refill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { gt: date },
        OR: [{ skippedRefill: true }, { fullRefill: true }],
      },
      orderBy: { date: "asc" },
    });

    if (!refill || (refill.skippedRefill && !refill.fullRefill)) return null;
    return refill;
  }

  async findLatestRefill(vehicleId: string, tx: Prisma.TransactionClient) {
    return tx.refill.findFirst({
      where: { vehicleId },
      orderBy: { date: "desc" },
    });
  }

  /**
   * Returns all refills between the given dates.
   * @param vehicleId
   * @param laterDate from what date to start the query
   * @param earlierDate to what date to end the query
   * @param tx
   */
  async getRefillsBetweenDates(
    vehicleId: string,
    laterDate: Date,
    earlierDate: Date,
    tx?: Prisma.TransactionClient,
  ): Promise<Pick<Prisma.RefillModel, "fuelAmount_L" | "costTotal">[]> {
    const transactionClient = tx ? tx : this.prisma;

    return transactionClient.refill.findMany({
      where: {
        vehicleId,
        date: { lt: laterDate, gt: earlierDate },
      },
      orderBy: { date: "desc" },
      select: {
        fuelAmount_L: true,
        costTotal: true,
      },
    });
  }

  /**
   * Finds the previous full refill before the given date.
   * returns null if no full refill is found OR we hit a skipped refill first that is not a full refill.
   * @param vehicleId
   * @param date
   * @param tx
   */
  async findPreviousFullRefill(
    vehicleId: string,
    date: Date,
    tx?: Prisma.TransactionClient,
  ): Promise<Prisma.RefillModel | null> {
    const transactionClient = tx ? tx : this.prisma;

    const refill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { lt: date },
        OR: [{ fullRefill: true }, { skippedRefill: true }],
      },
      orderBy: { date: "desc" },
    });

    if (!refill) return null;
    // Skipped refill aborts our consumption calculations, so we return null
    else if (refill.skippedRefill && !refill.fullRefill) return null;

    // We return the previous full refill, even if it has missed refill true, the calculations are still done comparing to the full refill
    return refill;
  }
}
