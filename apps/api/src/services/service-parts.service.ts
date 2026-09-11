import { Injectable } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { ServicePartCatalog, ServicePartSuggestion } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { VehicleAccessPrisma } from "src/auth/vehicle-access.prisma";

@Injectable()
export class ServiceItemService {
  constructor(private prisma: PrismaService) {}

  async getPartCatalog(): Promise<ServicePartCatalog> {
    const [parts, vehicleTypes] = await Promise.all([
      this.prisma.canonicalPart.findMany({
        where: { isActive: true },
        select: {
          id: true,
          name: true,
          normalizedName: true,
          positional: true,
          vehicleTypes: { select: { code: true } },
        },
        orderBy: [{ category: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
      }),
      this.prisma.vehicleType.findMany({
        where: { isActive: true },
        select: { id: true, code: true, allowedPositions: true },
      }),
    ]);

    return {
      parts: parts.map((part) => ({
        canonicalPartId: part.id,
        name: part.name,
        normalizedName: part.normalizedName,
        positional: part.positional,
        vehicleTypes: part.vehicleTypes.map((vt) => vt.code),
        lastUsed: null, // Catalog does not include last used information
      })),
      positionsByVehicleType: Object.fromEntries(vehicleTypes.map((vt) => [vt.code, vt.allowedPositions])),
    };
  }

  async getPartSuggestions(userSession: UserSession): Promise<ServicePartSuggestion[]> {
    const partHistory = await this.prisma.serviceItem.findMany({
      where: { serviceRecord: { ...VehicleAccessPrisma.nestedForUser(userSession.user.id) } },
      select: {
        rawPartName: true,
        normalizedPartName: true,
        canonicalPart: { select: { positional: true, id: true } },
        positions: true,
        serviceRecord: {
          select: {
            date: true,
            vehicle: { select: { vehicleType: { select: { code: true } } } },
          },
        },
      },
      orderBy: [{ serviceRecord: { date: "desc" } }],
      take: 400,
    });

    const uniquePartsMap = new Map<string, ServicePartSuggestion>();
    for (const part of partHistory) {
      const key = part.normalizedPartName;
      if (!uniquePartsMap.has(key)) {
        uniquePartsMap.set(key, {
          canonicalPartId: part.canonicalPart?.id ?? null,
          name: part.rawPartName,
          normalizedName: part.normalizedPartName,
          positional: part.canonicalPart?.positional ?? part.positions.length > 0,
          vehicleTypes: part.serviceRecord.vehicle.vehicleType ? [part.serviceRecord.vehicle.vehicleType.code] : [],
          lastUsed: part.serviceRecord.date.toISOString(),
        });
      } else {
        const existing = uniquePartsMap.get(key);
        if (existing) {
          // Update the positonal if previous was false and current is true
          existing.positional ||= part.canonicalPart?.positional ?? part.positions.length > 0;
          // Push the vehicle type if it's not already in the list
          existing.vehicleTypes = Array.from(
            new Set([
              ...existing.vehicleTypes,
              ...(part.serviceRecord.vehicle.vehicleType ? [part.serviceRecord.vehicle.vehicleType.code] : []),
            ]),
          );
        }
      }
    }

    return Array.from(uniquePartsMap.values());
  }
}
