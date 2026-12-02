import { Logger } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { DistanceConsumptionType, TimeConsumptionTypes, VolumeUnitType } from "prisma/generated/client";

const logger = new Logger("UserPreferences");

export async function getUserPreferredUnits(
  prisma: PrismaService,
  userId: string,
): Promise<{
  volumeUnit: VolumeUnitType;
  consumptionUnitCode_distance: DistanceConsumptionType;
  consumptionUnitCode_hour: TimeConsumptionTypes;
}> {
  const preferences = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      volumeUnit: true,
      consumptionUnitCode_distance: true,
      consumptionUnitCode_hour: true,
    },
  });

  if (!preferences) {
    logger.error(`User with id ${userId} not found`);
    throw new Error("Something went wrong. Please try again later.");
  }

  return preferences;
}
