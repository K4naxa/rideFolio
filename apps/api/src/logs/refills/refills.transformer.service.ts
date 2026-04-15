import { Injectable } from '@nestjs/common';
import { UnitConversionService } from '../../utils/unit-conversion.service';
import { RefillSelect } from '../../../prisma/generated/models/Refill';
import { Prisma, Refill, User, Vehicle } from '../../../prisma/generated/client';
import { FileTransformerService } from 'src/media/files/file-transformer.service';
import { ConsumptionChartValue, TRefillForClient } from '@repo/validation';

@Injectable()
export class RefillsTransformerService {
  constructor(
    private readonly unitConversion: UnitConversionService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  DB_refill_select() {
    return {
      id: true,
      date: true,
      odometer_km: true,
      odometer_hour: true,
      fullRefill: true,
      skippedRefill: true,
      fuelAmount_L: true,
      pricePerUnit: true,
      costTotal: true,
      consumption_L_per_100km: true,
      consumption_L_per_hour: true,
      notes: true,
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
          odometer_hour: true,
          odometer_km: true,
          odometerType: true,
        },
      },
    } satisfies RefillSelect;
  }

  toConsumptionChartValues(
    refills: Pick<Refill, 'date' | 'consumption_L_per_hour' | 'consumption_L_per_100km'>[],
    odometerType: Vehicle['odometerType'],
    user: Pick<User, 'volumeUnit' | 'consumptionUnitCode_distance' | 'consumptionUnitCode_hour'>,
  ): ConsumptionChartValue[] {
    const isVehicleHourly = odometerType === 'HOUR';
    const userConsumptionUnit = isVehicleHourly ? user.consumptionUnitCode_hour : user.consumptionUnitCode_distance;

    return refills.map((refill) => {
      const consumptionBaseValue = isVehicleHourly ? refill.consumption_L_per_hour : refill.consumption_L_per_100km;
      const hourOrDistance = isVehicleHourly ? 'HOUR' : 'DISTANCE';

      return {
        date: refill.date,
        consumption: this.unitConversion.getConsumptionData(consumptionBaseValue, userConsumptionUnit, hourOrDistance),
      };
    });
  }

  toClientRefill(
    refill: DB_ClientRefill,
    user: Pick<User, 'volumeUnit' | 'consumptionUnitCode_distance' | 'consumptionUnitCode_hour'>,
  ): TRefillForClient {
    const isVehicleHourly = refill.vehicle.odometerType === 'HOUR';
    const userConsumptionUnit = isVehicleHourly ? user.consumptionUnitCode_hour : user.consumptionUnitCode_distance;
    const odometerBaseValue = isVehicleHourly ? refill.odometer_hour : refill.odometer_km;
    const consumptionBaseValue = isVehicleHourly ? refill.consumption_L_per_hour : refill.consumption_L_per_100km;
    const hourOrDistance = isVehicleHourly ? 'HOUR' : 'DISTANCE';

    return {
      id: refill.id,
      date: refill.date,
      fullRefill: refill.fullRefill,
      skippedRefill: refill.skippedRefill,
      notes: refill.notes,
      vehicleId: refill.vehicle.id,
      pricePerUnit: refill.pricePerUnit,
      costTotal: refill.costTotal,

      fuelVolume: this.unitConversion.getVolumeDataByUnitType(refill.fuelAmount_L, user.volumeUnit),
      odometer: this.unitConversion.getOdometerDataByType(odometerBaseValue, refill.vehicle.odometerType),
      consumption: this.unitConversion.getConsumptionData(consumptionBaseValue, userConsumptionUnit, hourOrDistance),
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
  select: ReturnType<RefillsTransformerService['DB_refill_select']>;
}>;
