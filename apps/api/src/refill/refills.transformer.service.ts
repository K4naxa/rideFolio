import { Injectable } from "@nestjs/common";
import { UnitConversionService } from "../utils/unit-conversion.service";
import { RefillSelect } from "../../prisma/generated/models/Refill";
import type { Prisma } from "../../prisma/generated/client";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { ConsumptionChartValue, Refill } from "@repo/validation";

@Injectable()
export class RefillsTransformerService {
  constructor(
    private readonly unitConversion: UnitConversionService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  DB_refill_include() {
    return {
      user: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
      vehicle: {
        select: {
          id: true,
          odometerType: true,
        },
      },
    } satisfies RefillSelect;
  }

  toConsumptionChartValues(
    refills: Pick<
      Prisma.RefillModel,
      "date" | "validFuelVolume" | "validUnits"
    >[],
    odometerType: Prisma.VehicleModel["odometerType"],
    user: Pick<
      Prisma.UserModel,
      "volumeUnit" | "consumptionUnitCode_distance" | "consumptionUnitCode_hour"
    >,
  ): ConsumptionChartValue[] {
    const isVehicleHourly = odometerType === "HOUR";
    const userConsumptionUnit = isVehicleHourly
      ? user.consumptionUnitCode_hour
      : user.consumptionUnitCode_distance;

    return refills.map((refill) => {
      return {
        date: refill.date,
        consumption: this.unitConversion.getConsumptionData(
          refill,
          userConsumptionUnit,
        ),
      };
    });
  }

  toClientRefill(
    refill: DB_ClientRefill,
    user: Pick<
      Prisma.UserModel,
      "volumeUnit" | "consumptionUnitCode_distance" | "consumptionUnitCode_hour"
    >,
  ): Refill {
    const isVehicleHourly = refill.vehicle.odometerType === "HOUR";
    const userConsumptionUnit = isVehicleHourly
      ? user.consumptionUnitCode_hour
      : user.consumptionUnitCode_distance;

    return {
      id: refill.id,
      date: refill.date,
      fullRefill: refill.fullRefill,
      skippedRefill: refill.skippedRefill,
      notes: refill.notes,
      vehicleId: refill.vehicleId,
      pricePerUnit: refill.pricePerUnit,
      costTotal: refill.costTotal,

      fuelVolume: this.unitConversion.getVolumeDataByType(
        refill.fuelAmount_L,
        user.volumeUnit,
      ),
      odometer: this.unitConversion.getOdometerDataByType(
        refill.odometer,
        refill.vehicle.odometerType,
      ),
      consumption: this.unitConversion.getConsumptionData(
        refill,
        userConsumptionUnit,
      ),
      creator: refill.user
        ? {
            id: refill.user.id,
            name: refill.user.name,
            image: this.fileTransformer.resolveUserImage(refill.user),
          }
        : null,
    };
  }
}

export type DB_ClientRefill = Prisma.RefillGetPayload<{
  include: ReturnType<RefillsTransformerService["DB_refill_include"]>;
}>;
