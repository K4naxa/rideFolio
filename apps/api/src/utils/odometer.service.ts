import { Injectable } from '@nestjs/common';
import { Vehicle } from 'prisma/generated/client';
import { TOdometerData } from '@repo/validation';
import { UnitConversionService } from 'src/utils/unit-conversion.service';

@Injectable()
export class OdometerService {
  constructor(private unitConversion: UnitConversionService) {}

  getOdometerValues(vehicle: Vehicle): TOdometerData {
    switch (vehicle.odometerType) {
      case 'HOUR':
        return {
          value: vehicle.odometer,
          lifeTimeTracked: vehicle.lifetimeTotalTrackedUnits,
          lastRefillValue: vehicle.lastRefillOdometer,
          unit: 'h',
          type: 'HOUR',
        };
      case 'KILOMETER':
        return {
          value: vehicle.odometer,
          lifeTimeTracked: vehicle.lifetimeTotalTrackedUnits,
          lastRefillValue: vehicle.lastRefillOdometer,
          unit: 'km',
          type: 'KILOMETER',
        };

      case 'MILE':
        return {
          value: Number(this.unitConversion.kmToMiles(vehicle.odometer).toFixed(1)),
          lifeTimeTracked: Number(this.unitConversion.kmToMiles(vehicle.lifetimeTotalTrackedUnits).toFixed(1)),
          lastRefillValue: Number(this.unitConversion.kmToMiles(vehicle.lastRefillOdometer ?? 0).toFixed(1)),
          unit: 'mi',
          type: 'MILE',
        };
    }
  }
}
