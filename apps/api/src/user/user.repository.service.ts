import { PrismaService } from "../prisma/prisma.service";
import {
  DistanceConsumptionType,
  TimeConsumptionTypes,
  VolumeUnitType,
} from "prisma/generated/client";
import { Injectable, Logger } from "@nestjs/common";

@Injectable()
export class UserRepository {
  private logger = new Logger(UserRepository.name);
  constructor(private prisma: PrismaService) {}

  async getUserPreferredUnits(userId: string): Promise<{
    volumeUnit: VolumeUnitType;
    consumptionUnitCode_distance: DistanceConsumptionType;
    consumptionUnitCode_hour: TimeConsumptionTypes;
  }> {
    const preferences = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        volumeUnit: true,
        consumptionUnitCode_distance: true,
        consumptionUnitCode_hour: true,
      },
    });

    if (!preferences) {
      this.logger.error(`User with id ${userId} not found`);
      throw new Error("Something went wrong. Please try again later.");
    }

    return preferences;
  }
}
