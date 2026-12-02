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
    // lte so a refill at the same datetime is found and rejected by validateOdometerValue
    const previousRefill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { lte: dateTime },
        NOT: options?.excludeRefillId ? { id: options.excludeRefillId } : undefined,
      },
      orderBy: { date: "desc" },
    });

    const nextRefill = await transactionClient.refill.findFirst({
      where: {
        vehicleId,
        date: { gt: dateTime },
        NOT: options?.excludeRefillId ? { id: options.excludeRefillId } : undefined,
      },
      orderBy: { date: "asc" },
    });

    return {
      previousRefill,
      nextRefill,
    };
  }
}
