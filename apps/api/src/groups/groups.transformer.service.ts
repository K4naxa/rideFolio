import { Injectable } from "@nestjs/common";
import {
  GROUP_MEMBER_PREVIEW_LIMIT,
  GroupDetails,
  GroupMemberRoleCode,
  GroupSummary,
} from "@repo/validation";
import type { Prisma } from "prisma/generated/client";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { VehicleRepository } from "src/vehicles/vehicleRepository";
import { VehicleTransformerService } from "src/vehicles/vehicleTransformer.service";

@Injectable()
export class GroupsTransformerService {
  constructor(
    private readonly vehicleTransformer: VehicleTransformerService,
    private readonly vehicleRepository: VehicleRepository,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  /**
   * List-tier selection: counts instead of collections, and only enough
   * members to render an avatar group.
   */
  DBSelect_GroupSummary() {
    return {
      id: true,
      name: true,
      description: true,
      _count: { select: { members: true, vehicles: true } },
      members: {
        take: GROUP_MEMBER_PREVIEW_LIMIT,
        orderBy: { createdAt: "asc" },
        select: {
          user: {
            select: {
              id: true,
              name: true,
              ...this.fileTransformer.DBSelect_UserImage(),
            },
          },
        },
      },
    } satisfies Prisma.GroupSelect;
  }

  DBInclude_GroupDetails() {
    return {
      members: {
        select: {
          role: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              name: true,
              email: true,
              ...this.fileTransformer.DBSelect_UserImage(),
            },
          },
        },
      },
      vehicles: {
        select: {
          addedAt: true,
          vehicle: {
            include: {
              ...this.vehicleTransformer.DBInclude_BasicVehicle,
              owner: {
                select: {
                  id: true,
                  name: true,
                },
              },
            },
          },
        },
      },
      invites: {
        select: {
          id: true,
          receiver: {
            select: {
              email: true,
            },
          },
          roleToGrant: true,
          status: true,
          createdAt: true,
        },
      },
    } satisfies Prisma.GroupInclude;
  }

  /**
   * `userRole` is passed in because the summary query is driven off the
   * caller's GroupMember row, which already carries the role.
   */
  toGroupSummary(
    group: DB_GroupSummary,
    userRole: GroupMemberRoleCode,
  ): GroupSummary {
    return {
      id: group.id,
      name: group.name,
      description: group.description,
      userRole,
      memberCount: group._count.members,
      vehicleCount: group._count.vehicles,
      memberPreview: group.members.map((member) => ({
        id: member.user.id,
        name: member.user.name,
        image: this.fileTransformer.resolveUserImage(member.user),
      })),
    };
  }

  toGroupDetails(group: DB_GroupDetails, currentUserId: string): GroupDetails {
    const userRole = group.members.find((m) => m.user.id === currentUserId)
      ?.role as GroupMemberRoleCode;
    const userCanManageGroup = userRole === "OWNER" || userRole === "ADMIN";

    const groupInvites = group.invites.map((invite) => ({
      id: invite.id,
      email: invite.receiver.email,
      roleToGrant: invite.roleToGrant,
      createdAt: invite.createdAt,
      state: invite.status,
    }));

    const groupMembers = group.members.map((member) => {
      const user = {
        id: member.user.id,
        name: member.user.name,
        email: userCanManageGroup ? member.user.email : undefined,
        image: this.fileTransformer.resolveUserImage(member.user),
      };
      return { role: member.role, createdAt: member.createdAt, user };
    });

    return {
      id: group.id,
      name: group.name,
      description: group.description,
      createdAt: group.createdAt,
      userRole: userRole,

      // Summary fields, derived here so details stays a superset of summary
      memberCount: groupMembers.length,
      vehicleCount: group.vehicles.length,
      memberPreview: groupMembers
        .slice(0, GROUP_MEMBER_PREVIEW_LIMIT)
        .map(({ user }) => ({
          id: user.id,
          name: user.name,
          image: user.image,
        })),

      members: groupMembers,
      rules: {
        membersCanAddVehicles: group.membersCanAddVehicles,
      },
      vehicles: group.vehicles.map((v) => ({
        addedAt: v.addedAt,
        isCurrentUserOwner: v.vehicle.owner.id === currentUserId,
        data: this.vehicleTransformer.toBasicVehicle(v.vehicle),
        owner: v.vehicle.owner,
      })),

      invites: userCanManageGroup ? groupInvites : undefined,
    };
  }
}

export type DB_GroupSummary = Prisma.GroupGetPayload<{
  select: ReturnType<GroupsTransformerService["DBSelect_GroupSummary"]>;
}>;

export type DB_GroupDetails = Prisma.GroupGetPayload<{
  include: ReturnType<GroupsTransformerService["DBInclude_GroupDetails"]>;
}>;
