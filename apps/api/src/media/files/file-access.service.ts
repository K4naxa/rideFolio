import { Inject, Injectable } from "@nestjs/common";
import { Prisma, type MediaAccessScope } from "prisma/generated/client";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { VehicleAccessPrisma } from "src/auth/vehicle-access.prisma";
import { Cache, CACHE_MANAGER } from "@nestjs/cache-manager";

type Anchor = { type: "VEHICLE" | "USER"; id: string };

@Injectable()
export class FileAccessService {
  constructor(
    private readonly prisma: PrismaService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  async hasAccess(asset: Prisma.MediaAssetModel, userSession: UserSession): Promise<boolean> {
    if (asset.accessScope === "ADMIN_ONLY") {
      return userSession.user.role === "admin";
    }

    // Create cache key and check cache. Platform-paid files have no owner id, so they key on the asset.
    const cacheKey = `file-access:${userSession.user.id}:${asset.accessScope}:${asset.storageOwnerType}:${asset.storageOwnerId ?? asset.id}`;
    const cached = await this.cache.get<boolean>(cacheKey);
    if (cached !== null && cached !== undefined) return cached;

    // Cache miss, calculate and store new value
    const anchor = await this.resolveAnchor(asset);
    const result = anchor ? await this.checkAccess(asset.accessScope, anchor, userSession.user.id) : false;
    await this.cache.set(cacheKey, result, 300000);
    return result;
  }

  /*
    The entity whose visibility the file follows. A vehicle-paid file follows its
    vehicle. The only platform-paid files outside ADMIN_ONLY are avatars, and
    those follow the user whose avatar they are (found through User.imageAssetId).
  */
  private async resolveAnchor(asset: Prisma.MediaAssetModel): Promise<Anchor | null> {
    if (asset.storageOwnerType === "VEHICLE") {
      return asset.storageOwnerId ? { type: "VEHICLE", id: asset.storageOwnerId } : null;
    }
    const avatarOwner = await this.prisma.user.findFirst({ where: { imageAssetId: asset.id }, select: { id: true } });
    return avatarOwner ? { type: "USER", id: avatarOwner.id } : null;
  }

  private async checkAccess(accessScope: MediaAccessScope, { type: parentType, id: parentId }: Anchor, userId: string) {
    switch (accessScope) {
      case "OWNER_ONLY":
        return this.isOwner(parentType, parentId, userId);
      case "GROUP_SHARED":
        return this.hasParentAccess(parentType, parentId, userId);
      default:
        return false;
    }
  }

  private async isOwner(parentType: Anchor["type"], parentId: string, userId: string): Promise<boolean> {
    switch (parentType) {
      case "VEHICLE": {
        const vehicle = await this.prisma.vehicle.findUnique({
          where: { id: parentId, ownerId: userId },
        });
        return !!vehicle;
      }
      case "USER":
        return parentId === userId;
      default:
        return false;
    }
  }

  private async hasParentAccess(parentType: Anchor["type"], parentId: string, userId: string): Promise<boolean> {
    // Validate that user has access to the parent item: VEHICLE / USER (private only visible for user)
    switch (parentType) {
      case "VEHICLE": {
        const vehicle = await this.prisma.vehicle.findFirst({
          where: { id: parentId, ...VehicleAccessPrisma.forUser(userId) },
        });
        return !!vehicle;
      }
      case "USER": {
        if (parentId === userId) return true;
        // Prisma.UserModel is in a group with this person (both must be members or invitees)
        const group = await this.prisma.group.findFirst({
          where: {
            OR: [
              // Both are members
              {
                AND: [{ members: { some: { userId: userId } } }, { members: { some: { userId: parentId } } }],
              },
              // Current user is a member, file owner is invited
              {
                AND: [{ members: { some: { userId: userId } } }, { invites: { some: { receiverId: parentId } } }],
              },
            ],
          },
        });
        return !!group;
      }
      default:
        return false;
    }
  }
}
