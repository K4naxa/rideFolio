import { BadRequestException, Injectable } from "@nestjs/common";
import { AppNotFoundException } from "src/exceptions";

import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { ServiceRecordTransformer } from "./service-records.transformer.service";
import { normalizePartName, ServiceBodyCreate, ServiceRecordView } from "@repo/validation";
import { VehicleAccessPrisma } from "src/auth/vehicle-access.prisma";
import { Prisma, VehicleType } from "prisma/generated/client";

@Injectable()
export class ServiceRecordServices {
  constructor(
    private prisma: PrismaService,
    private authValidation: AuthValidationService,
    private unitConversion: UnitConversionService,
    private serviceRecordTransformer: ServiceRecordTransformer,
  ) {}

  async getServiceRecordById(userSession: UserSession, serviceRecordId: string): Promise<ServiceRecordView> {
    const serviceRecord = await this.prisma.serviceRecord.findUnique({
      where: {
        id: serviceRecordId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
      include: this.serviceRecordTransformer.DB_ServiceRecordView_Include(),
    });

    if (!serviceRecord) throw new AppNotFoundException();

    return this.serviceRecordTransformer.toViewFormat(serviceRecord);
  }

  async createServiceRecord(userSession: UserSession, serviceData: ServiceBodyCreate) {
    const [vehicle, allowedItemPositions, partAliases] = await Promise.all([
      this.authValidation.canCreateRecord(userSession.user.id, serviceData.vehicleId, "ServiceRecord"),
      this.prisma.vehicleType
        .findFirstOrThrow({
          where: { vehicles: { some: { id: serviceData.vehicleId } } },
          select: { allowedPositions: true },
        })
        .then((vt) => vt.allowedPositions),

      this.prisma.partAlias.findMany({
        where: { normalized: { in: getNormalizedPartNames(serviceData.parts) } },
        select: { normalized: true, canonicalPartId: true },
      }),
    ]);

    const normalizedOdometer = this.unitConversion.normalizeOdometer(serviceData.odometer, vehicle.odometerType);

    await this.prisma.$transaction(async (tx) => {
      // Create the service record first
      const newServiceRecord = await tx.serviceRecord.create({
        data: {
          vehicleId: serviceData.vehicleId,
          userId: userSession.user.id,
          date: serviceData.date,
          odometer: normalizedOdometer,
          title: serviceData.title,
          serviceProvider: serviceData.serviceProvider,
          costTotal: serviceData.totalCost,
          notes: serviceData.notes,
        },
      });

      // Validate selected canonical parts for the service record
      const validCanonicalParts = await validateSelectedCanonicalParts(tx, serviceData.parts, vehicle.type);

      // Validate selected positions for each part and throw an error if any are invalid
      validateSelectedPositions(tx, serviceData.parts, allowedItemPositions);

      const itemsToCreate: Prisma.ServiceItemCreateManyInput[] = serviceData.parts.map((item) => {
        const normalizedPartName = normalizePartName(item.rawPartName);
        const selected =
          item.canonicalPartId && validCanonicalParts.has(item.canonicalPartId) ? item.canonicalPartId : null;

        const aliasMap = new Map(partAliases.map((alias) => [alias.normalized, alias.canonicalPartId]));
        const matched = selected ?? aliasMap.get(normalizedPartName) ?? null;

        return {
          serviceRecordId: newServiceRecord.id,
          rawPartName: item.rawPartName,
          normalizedPartName,
          productName: item.productName ?? null,
          notes: item.notes ?? null,
          cost: item.cost ?? null,
          positions: item.positions ?? [],
          canonicalPartId: matched,
          matchSource: selected ? "SELECTED" : matched ? "MATCHED" : "NONE",
        };
      });

      await tx.serviceItem.createMany({ data: itemsToCreate });
    });
  }

  async deleteServiceRecord(userSession: UserSession, serviceRecordId: string): Promise<void> {
    const serviceRecord = await this.prisma.serviceRecord.findUnique({
      where: {
        id: serviceRecordId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
    });

    if (!serviceRecord) throw new AppNotFoundException();

    await this.prisma.serviceRecord.delete({ where: { id: serviceRecordId } });
  }

  // TODO: Update service record, including parts and positions. This will require validating the new parts and positions against the vehicle type, similar to the createServiceRecord method.
}

/**
 * Used to get the validated canonical parts from the service record parts.
 * Returns a set of valid canonical part IDs that are active and associated with the vehicle type.
 */
async function validateSelectedCanonicalParts(
  tx: Prisma.TransactionClient,
  parts: ServiceBodyCreate["parts"],
  vehicleTypeCode: VehicleType["code"],
) {
  // Extract unique canonical part IDs from the service data and validate them against the database
  const selectedIds = [...new Set(parts.map((p) => p.canonicalPartId).filter((id): id is string => id !== undefined))];

  return new Set(
    (
      await tx.canonicalPart.findMany({
        where: {
          id: { in: selectedIds },
          isActive: true,
          vehicleTypes: { some: { code: vehicleTypeCode } },
        },
      })
    ).map((part) => part.id),
  );
}

/**
 *
 * @param tx
 * @param parts
 * @param allowedPositions
 *
 * Validates the user selected positions for parts
 * Throws an bad request exception if any of the selected positions are not allowed for the vehicle type
 */
function validateSelectedPositions(
  tx: Prisma.TransactionClient,
  parts: ServiceBodyCreate["parts"],
  allowedPositions: VehicleType["allowedPositions"],
) {
  const allowed = new Set(allowedPositions);

  for (const part of parts) {
    const bad = part.positions?.filter((pos) => !allowed.has(pos)) ?? [];
    if (bad.length) {
      throw new BadRequestException(`Positions not valid for this vehicle: ${bad.join(", ")}`);
    }
  }
}

function getNormalizedPartNames(parts: ServiceBodyCreate["parts"]) {
  return [...new Set(parts.filter((p) => !p.canonicalPartId).map((p) => normalizePartName(p.rawPartName)))];
}
