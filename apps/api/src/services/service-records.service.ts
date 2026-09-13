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
          costTotal: serviceData.costTotal,
          notes: serviceData.notes,
        },
      });

      const itemsToCreate = await buildServiceItemsInput(
        tx,
        newServiceRecord.id,
        serviceData.parts,
        vehicle.type,
        allowedItemPositions,
        partAliases,
      );

      await tx.serviceItem.createMany({ data: itemsToCreate });
    });
  }

  async updateServiceRecord(userSession: UserSession, serviceRecordId: string, serviceData: ServiceBodyCreate) {
    const existingServiceRecord = await this.prisma.serviceRecord.findUnique({
      where: {
        id: serviceRecordId,
        ...VehicleAccessPrisma.nestedForUser(userSession.user.id),
      },
    });

    if (!existingServiceRecord) throw new AppNotFoundException();

    // The target vehicle can change on edit (the form lets the user reassign it), so it needs
    // its own access check and its type/positions must be re-resolved rather than reused from
    // the existing record.
    const [vehicle, allowedItemPositions, partAliases] = await Promise.all([
      this.authValidation.hasAccessToVehicle(userSession.user.id, serviceData.vehicleId),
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
      await tx.serviceRecord.update({
        where: { id: serviceRecordId },
        data: {
          vehicleId: serviceData.vehicleId,
          date: serviceData.date,
          odometer: normalizedOdometer,
          title: serviceData.title,
          serviceProvider: serviceData.serviceProvider,
          costTotal: serviceData.costTotal,
          notes: serviceData.notes,
        },
      });

      // The incoming DTO carries no item ids to diff against, so items are replaced wholesale
      // on every update rather than reconciled in place.
      await tx.serviceItem.deleteMany({ where: { serviceRecordId } });

      const itemsToCreate = await buildServiceItemsInput(
        tx,
        serviceRecordId,
        serviceData.parts,
        vehicle.type,
        allowedItemPositions,
        partAliases,
      );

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

/**
 * Validates the incoming parts against the vehicle type (canonical parts + positions) and maps
 * them to rows ready for `serviceItem.createMany`, shared by create and update since both need
 * to resolve the same canonical-part/alias matching from scratch.
 */
async function buildServiceItemsInput(
  tx: Prisma.TransactionClient,
  serviceRecordId: string,
  parts: ServiceBodyCreate["parts"],
  vehicleTypeCode: VehicleType["code"],
  allowedPositions: VehicleType["allowedPositions"],
  partAliases: { normalized: string; canonicalPartId: string }[],
): Promise<Prisma.ServiceItemCreateManyInput[]> {
  const validCanonicalParts = await validateSelectedCanonicalParts(tx, parts, vehicleTypeCode);
  validateSelectedPositions(tx, parts, allowedPositions);

  const aliasMap = new Map(partAliases.map((alias) => [alias.normalized, alias.canonicalPartId]));

  return parts.map((item) => {
    const normalizedPartName = normalizePartName(item.rawPartName);
    const selected =
      item.canonicalPartId && validCanonicalParts.has(item.canonicalPartId) ? item.canonicalPartId : null;
    const matched = selected ?? aliasMap.get(normalizedPartName) ?? null;

    return {
      serviceRecordId,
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
}
