import { PrismaService } from "src/prisma/prisma.service";
import { Injectable, Logger } from "@nestjs/common";
import { AppForbiddenException, AppNotFoundException } from "src/exceptions";
import { Prisma } from "prisma/generated/client";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";
import { LimitsService } from "../limits/limits.service";
import type { VEHICLE_SCOPED_MODEL } from "../limits/limits.constants";

@Injectable()
export class AuthValidationService {
  constructor(
    private prisma: PrismaService,
    private readonly limitsService: LimitsService,
  ) {}

  async canCreateRecord(userId: string, vehicleId: string, recordModel: VEHICLE_SCOPED_MODEL) {
    const vehicle = await this.hasAccessToVehicle(userId, vehicleId);
    await this.limitsService.enforceRecordLimit(vehicleId, recordModel);

    return vehicle;
  }

  async canCreateVehicle(userId: string) {
    await this.limitsService.enforceVehicleLimit(userId);
  }

  async canAddVehiclesToGroup(userId: string, groupId: string): Promise<Prisma.GroupModel> {
    const group = await this.prisma.group.findUnique({
      where: {
        id: groupId,
        OR: [
          // Prisma.UserModel is an owner or admin of the group
          {
            members: {
              some: { userId, OR: [{ role: "OWNER" }, { role: "ADMIN" }] },
            },
          },
          {
            membersCanAddVehicles: true,
            members: { some: { userId, role: "MEMBER" } },
          },
        ],
      },
    });

    if (!group) {
      Logger.error(
        "Permission denied: user: " + userId + " does not have permission to add vehicles to group: " + groupId,
      );
      throw new AppForbiddenException();
    }

    return group;
  }

  async hasAccessToVehicle(userId: string, vehicleId: string): Promise<Prisma.VehicleModel> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: { id: vehicleId, ...VehicleAccessPrisma.forUser(userId) },
    });

    // If no vehicle is found, throw an exception.
    if (!vehicle) {
      throw new AppNotFoundException();
    }

    return vehicle;
  }

  /*
    Stricter than hasAccessToVehicle: group access doesn't count, only ownership. Use it wherever a
    vehicle is shared, e.g. into a group, since group membership is what VehicleAccessPrisma grants
    access through — without it anyone who knows a vehicleId could share it into their own group.
  */
  async ownsVehicles(userId: string, vehicleIds: string[]): Promise<void> {
    const uniqueIds = [...new Set(vehicleIds)];
    const ownedCount = await this.prisma.vehicle.count({ where: { id: { in: uniqueIds }, ownerId: userId } });
    if (ownedCount !== uniqueIds.length) throw new AppNotFoundException();
  }
}
