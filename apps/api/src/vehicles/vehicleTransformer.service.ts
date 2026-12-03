import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";

import { getOdometerDataByType, ODOMETER_TYPES, OdometerReading, Vehicle } from "@repo/validation";
import { FileTransformerService } from "src/media/files/file-transformer.service";

@Injectable()
export class VehicleTransformerService {
  constructor(private fileTransformer: FileTransformerService) {}

  /**
   * Viewer-scoped on purpose: `Vehicle.sharedVia` names the group the vehicle
   * reaches *this* user through, so the group filter needs their id. Taking it
   * as a parameter keeps a `Vehicle` from ever being built without it.
   */
  DBInclude_Vehicle(userId: string) {
    return {
      vehicleType: {
        select: {
          code: true,
          nameKey: true,
          icon: true,
        },
      },
      imageAsset: {
        select: this.fileTransformer.DBSelect_AssetWithFiles(),
      },
      owner: {
        select: {
          id: true,
          name: true,
          ...this.fileTransformer.DBSelect_UserImage(),
        },
      },
      groups: {
        where: {
          group: {
            members: { some: { userId } },
          },
        },
        select: {
          group: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
    } satisfies Prisma.VehicleInclude;
  }

  private toImage(rawVehicle: DB_Vehicle) {
    if (!rawVehicle.imageAsset) return null;
    const assets = this.fileTransformer.toMediaAssets([rawVehicle.imageAsset]);
    const image = assets[0];
    return image?.assetType === "IMAGE" ? image : null;
  }

  private toOdometerReading(rawVehicle: DB_Vehicle): OdometerReading {
    const { odometer, lastRefillOdometer, odometerType } = rawVehicle;
    return {
      value: odometer === null ? null : getOdometerDataByType(odometer, odometerType).value,
      lastRefillValue:
        lastRefillOdometer === null ? null : getOdometerDataByType(lastRefillOdometer, odometerType).value,
      unit: ODOMETER_TYPES[odometerType].unit,
      type: odometerType,
    };
  }

  toVehicle(rawVehicle: DB_Vehicle): Vehicle {
    const groupAccess = rawVehicle.groups?.[0];

    return {
      id: rawVehicle.id,
      name: rawVehicle.name,
      type: {
        code: rawVehicle.vehicleType.code,
        nameKey: rawVehicle.vehicleType.nameKey,
        icon: rawVehicle.vehicleType.icon,
      },
      image: this.toImage(rawVehicle),
      vin: rawVehicle.vin,
      make: rawVehicle.make,
      model: rawVehicle.model,
      year: rawVehicle.year,
      licensePlate: rawVehicle.licensePlate,
      fuelType: rawVehicle.fuelType,
      odometerData: this.toOdometerReading(rawVehicle),

      owner: {
        id: rawVehicle.owner.id,
        name: rawVehicle.owner.name,
        image: this.fileTransformer.resolveUserImage(rawVehicle.owner),
      },
      sharedVia: groupAccess
        ? {
            id: groupAccess.group.id,
            name: groupAccess.group.name,
          }
        : null,
    };
  }
}

export type DB_Vehicle = Prisma.VehicleGetPayload<{
  include: ReturnType<VehicleTransformerService["DBInclude_Vehicle"]>;
}>;
