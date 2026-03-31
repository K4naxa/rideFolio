import { Injectable } from '@nestjs/common';
import { MediaAccessScope, MediaAsset, MediaParentType } from 'prisma/generated/client';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from '../../prisma/prisma.service';
import { VehicleAccessPrisma } from '../../auth/vehicle-access.prisma';

@Injectable()
export class FileAccessService {
  constructor(private readonly prisma: PrismaService) {}

  async hasAccess(asset: MediaAsset, userSession: UserSession): Promise<boolean> {
    switch (asset.accessScope) {
      case 'ADMIN_ONLY':
        return userSession.user.role === 'admin';
      case 'OWNER_ONLY':
        return this.isOwner(asset.parentType, asset.parentId, userSession.user.id);
      case 'GROUP_SHARED':
        return this.hasParentAccess(asset.parentType, asset.parentId, userSession.user.id);
      default:
        return false;
    }
  }

  private async isOwner(parentType: MediaParentType, parentId: string, userId: string): Promise<boolean> {
    switch (parentType) {
      case 'VEHICLE': {
        const vehicle = await this.prisma.vehicle.findUnique({
          where: { id: parentId, ownerId: userId },
        });
        return !!vehicle;
      }
      case 'USER':
        return parentId === userId;
      case 'FEEDBACK':
        return false;
      default:
        return false;
    }
  }

  private async hasParentAccess(parentType: MediaParentType, parentId: string, userId: string): Promise<boolean> {
    switch (parentType) {
      case 'VEHICLE': {
        const vehicle = await this.prisma.vehicle.findFirst({
          where: { id: parentId, ...VehicleAccessPrisma.forUser(userId) },
        });
        return !!vehicle;
      }
      case 'USER': {
        if (parentId === userId) return true;
        // User is in a group with this person (both must be members or invitees)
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
      case 'FEEDBACK':
        return false;
      default:
        return false;
    }
  }
}
