import {
  ForbiddenException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { EntitlementService } from "../entitlement/entitlement.service";
import { FAIR_USE_COUNT_LIMITS, FAIR_USE_MODEL } from "./limits.constants";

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

  async enforceRecordLimit(
    vehicleId: string,
    model: FAIR_USE_MODEL,
  ): Promise<void> {
    const delegate = this.prisma[model] as {
      count: (args: { where: { vehicleId: string } }) => Promise<number>;
    };
    const currentCount = await delegate.count({ where: { vehicleId } });

    const countLimit = FAIR_USE_COUNT_LIMITS[model];
    if (!countLimit) {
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
