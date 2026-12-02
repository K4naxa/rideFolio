import { Injectable } from "@nestjs/common";

import { ServiceItemTransformer } from "./service-parts.transformer.service";
import { ServiceRecordGetPayload, ServiceRecordInclude } from "prisma/generated/internal/prismaNamespaceBrowser";
import { getOdometerDataByType, ServiceRecordView } from "@repo/validation";

@Injectable()
export class ServiceRecordTransformer {
  constructor(private readonly itemTransformer: ServiceItemTransformer) {}
  DBInclude_ServiceRecordView() {
    return {
      user: {
        select: {
          id: true,
          name: true,
        },
      },
      vehicle: {
        select: {
          odometerType: true,
        },
      },
      items: {
        include: this.itemTransformer.DBInclude_ServiceItem(),
      },
    } satisfies ServiceRecordInclude;
  }

  toViewFormat(dbServiceRecord: DB_ServiceRecordView): ServiceRecordView {
    const odometerType = dbServiceRecord.vehicle.odometerType;
    const odometerData = getOdometerDataByType(dbServiceRecord.odometer, odometerType);

    return {
      id: dbServiceRecord.id,
      date: dbServiceRecord.date,
      title: dbServiceRecord.title,
      serviceProvider: dbServiceRecord.serviceProvider,
      vehicleId: dbServiceRecord.vehicleId,
      notes: dbServiceRecord.notes,
      costTotal: dbServiceRecord.costTotal,
      createdAt: dbServiceRecord.createdAt,
      odometerData,
      items: dbServiceRecord.items.map((item) => this.itemTransformer.toViewFormat(item)),
      creator: dbServiceRecord.user
        ? {
            id: dbServiceRecord.user.id,
            name: dbServiceRecord.user.name,
            image: null,
          }
        : null,
    };
  }
}

export type DB_ServiceRecordView = ServiceRecordGetPayload<{
  include: ReturnType<ServiceRecordTransformer["DBInclude_ServiceRecordView"]>;
}>;
