import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { AppNotFoundException } from "../exceptions";

export type StatsDateRange = { from?: Date; to?: Date };

@Injectable()
export class VehicleStatsService {
  constructor(private prisma: PrismaService) {}

  /**
   * Fetches the vehicle stats based on a given range. Returns the values in the normalized format from db and does no conversions.
   * @param vehicleId
   * @param range Range of dates to fetch stats for, undefined defaults to lifetime
   */
  async getVehicleStats(vehicleId: string, range?: StatsDateRange) {
    const dateFilter = range ? { gte: range.from, lte: range.to } : undefined;

    const [vehicle, refills, maintenance] = await Promise.all([
      this.prisma.vehicle.findUnique({
        where: { id: vehicleId },
        select: {
          initialOdometer: true,
          odometer: true,
        },
      }),
      this.prisma.refill.aggregate({
        where: { vehicleId, date: dateFilter },
        _sum: {
          fuelAmount_L: true,
          costTotal: true,
          validUnits: true,
          validFuelVolume: true,
        },
        _min: { odometer: true },
        _max: { odometer: true },
        _count: true,
      }),
      this.prisma.maintenance.aggregate({
        where: { vehicleId, date: dateFilter },
        _min: { odometer: true },
        _max: { odometer: true },
        _sum: { costTotal: true },
        _count: true,
      }),
    ]);

    if (!vehicle) {
      throw new AppNotFoundException();
    }

    const minLogOdometer = Math.min(
      refills._min.odometer ?? Infinity,
      maintenance._min.odometer ?? Infinity,
    );
    const maxLogOdometer = Math.max(
      refills._max.odometer ?? -Infinity,
      maintenance._max.odometer ?? -Infinity,
    );

    const hasLogs = Number.isFinite(maxLogOdometer);

    const startOdometer = range
      ? minLogOdometer
      : (vehicle.initialOdometer ?? minLogOdometer);
    const trackedUnits = hasLogs
      ? Math.max(0, maxLogOdometer - startOdometer)
      : 0;

    return {
      totalFuelConsumed: refills._sum.fuelAmount_L,
      totalCost:
        (refills._sum.costTotal ?? 0) + (maintenance._sum.costTotal ?? 0),
      totalTrackedUnits: trackedUnits,
      totalValidUnits: refills._sum.validUnits,
      totalValidFuelVolume: refills._sum.validFuelVolume,
    };
  }
}
