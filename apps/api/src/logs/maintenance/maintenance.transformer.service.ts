import { Injectable } from '@nestjs/common';
import { MaintenanceGetPayload, MaintenanceInclude } from '../../../prisma/generated/models/Maintenance';
import { UnitConversionService } from '../../utils/unit-conversion.service';
import { MaintenancePartTransformer } from './maintenance-part.transformer';
import { ClientMaintenance } from '@repo/validation';
import { FileTransformerService } from '../../media/files/file-transformer.service';

@Injectable()
export class MaintenanceTransformerService {
  constructor(
    private readonly unitConversion: UnitConversionService,
    private readonly partTransformer: MaintenancePartTransformer,
    private readonly fileTransformer: FileTransformerService,
  ) {}
  DB_ClientMaintenance_include() {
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
          odometerType: true,
          odometer_hour: true,
          odometer_km: true,
        },
      },
      parts: {
        include: this.partTransformer.DB_MaintenancePart_Include(),
      },
    } satisfies MaintenanceInclude;
  }

  toClientFormat(maintenance: DB_clientMaintenance): ClientMaintenance {
    const odometerType = maintenance.vehicle.odometerType;
    const isHourlyOdometer = odometerType === 'HOUR';
    const baseOdometer = isHourlyOdometer ? maintenance.odometer_hour : maintenance.odometer_km;

    const odometerData = this.unitConversion.getOdometerDataByType(baseOdometer, odometerType);

    return {
      id: maintenance.id,
      date: maintenance.date,
      title: maintenance.title,
      notes: maintenance.notes,
      vehicleId: maintenance.vehicleId,
      serviceProvider: maintenance.serviceProvider,
      costTotal: maintenance.costTotal,
      odometerData,
      parts: this.partTransformer.toDisplayFormat(maintenance.parts),
      creator: maintenance.user
        ? {
            id: maintenance.user.id,
            name: maintenance.user.name,
            image: this.fileTransformer.resolveUserImage(maintenance.user),
          }
        : null,
    };
  }
}

export type DB_clientMaintenance = MaintenanceGetPayload<{
  include: ReturnType<MaintenanceTransformerService['DB_ClientMaintenance_include']>;
}>;
