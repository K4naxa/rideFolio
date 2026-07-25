import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { EntitlementService } from "../entitlement/entitlement.service";
import { FAIR_USE_COUNT_LIMITS } from "./limits.constants";
import type { VEHICLE_SCOPED_MODEL } from "./limits.constants";

@Injectable()
export class LimitsService {
  private logger = new Logger(LimitsService.name);
  constructor(
    private prisma: PrismaService,
    private entitlementService: EntitlementService,
  ) {}

  private isUnlimited(limit: number): boolean {
    return limit === -1;
  }

  async enforceVehicleLimit(userId: string): Promise<void> {
    const entitlements =
      await this.entitlementService.getUserEntitlements(userId);

    // Return if unlimited
    if (this.isUnlimited(entitlements.maxVehicles)) return;

    if (entitlements.usedVehicles >= entitlements.maxVehicles) {
      throw new ForbiddenException({
        code: "VEHICLE_LIMIT_EXCEEDED",
        message: `Vehicle limit reached (${entitlements.usedVehicles}/${entitlements.maxVehicles}). Please upgrade your plan.`,
      });
    }
  }

  /**
   * Counts a vehicle's records for one fair-use model.
   *
   * Indexing `this.prisma` dynamically doesn't type-check here: Prisma's
   * delegate `count` is generic over its own `*CountArgs`, so a union of
   * delegates has no common call signature and only an `as unknown as` cast
   * would silence it. The switch is exhaustive over VEHICLE_SCOPED_MODEL, so
   * adding a model to that union fails this function until it's handled.
   */
  private countForVehicle(
    model: VEHICLE_SCOPED_MODEL,
    vehicleId: string,
  ): Promise<number> {
    const where = { vehicleId };

    switch (model) {
      case "Refill":
        return this.prisma.refill.count({ where });
      case "Maintenance":
        return this.prisma.maintenance.count({ where });
      case "Note":
        return this.prisma.note.count({ where });
      case "Todo":
        return this.prisma.todo.count({ where });
      case "ShoppingListItem":
        return this.prisma.shoppingListItem.count({ where });
    }
  }

  async enforceRecordLimit(
    vehicleId: string,
    model: VEHICLE_SCOPED_MODEL,
  ): Promise<void> {
    const currentCount = await this.countForVehicle(model, vehicleId);

    const countLimit = FAIR_USE_COUNT_LIMITS[model];
    if (countLimit === null || countLimit === undefined) {
      this.logger.warn(`No count limit defined for model ${model}`);
      throw new InternalServerErrorException(
        `No count limit defined for model ${model}`,
      );
    }

    if (currentCount >= countLimit) {
      throw new ForbiddenException({
        code: "RECORD_LIMIT_EXCEEDED",
        message: `Record limit reached. Please contact support.`,
      });
    }
  }
}
