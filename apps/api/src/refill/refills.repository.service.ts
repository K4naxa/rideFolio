import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma, Refill } from 'prisma/generated/client';

@Injectable()
export class RefillsRepository {
  constructor(private prisma: PrismaService) {}

  async findAdjacentRefills(
    vehicleId: string,
    dateTime: Date,
    tx?: Prisma.TransactionClient,
  ): Promise<{
    previousRefill: Refill | null;
    nextRefill: Refill | null;
  }> {
    const transactionClient = tx ? tx : this.prisma;

    const previousRefill = await transactionClient.refill.findFirst({
      where: { vehicleId, date: { lt: dateTime } },
      orderBy: { date: 'desc' },
    });

    const nextRefill = await transactionClient.refill.findFirst({
      where: { vehicleId, date: { gt: dateTime } },
      orderBy: { date: 'asc' },
    });

    return {
      previousRefill,
      nextRefill,
    };
  }

  async getRefillsBetweenDates(
    vehicleId: string,
    from: Date,
    to: Date,
    tx?: Prisma.TransactionClient,
  ): Promise<Pick<Refill, 'fuelAmount_L'>[]> {
    const transactionClient = tx ? tx : this.prisma;

    return transactionClient.refill.findMany({
      where: {
        vehicleId,
        date: { lt: from, gt: to },
      },
      orderBy: { date: 'desc' },
      select: {
        fuelAmount_L: true,
      },
    });
  }

  async findPreviousFullRefill(vehicleId: string, date: Date, tx?: Prisma.TransactionClient): Promise<Refill | null> {
    const transactionClient = tx ? tx : this.prisma;

    const refill = await transactionClient.refill.findFirst({
      where: { vehicleId, date: { lt: date }, OR: [{ fullRefill: true }, { skippedRefill: true }] },
      orderBy: { date: 'desc' },
    });

    if (!refill) return null;
    // Skipped refill aborts our consumption calculations, so we return null
    else if (refill.skippedRefill && !refill.fullRefill) return null;

    // We return the previous full refill, even if it has missed refill true, the calculations are still done comparing to the full refill
    return refill;
  }
}
