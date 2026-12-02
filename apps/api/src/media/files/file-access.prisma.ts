import type { Prisma } from "prisma/generated/client";
import { VehicleAccessPrisma } from "src/auth/vehicle-access.prisma";

/*
  A file is visible when the record it belongs to is visible, so access is derived
  from the asset's owner relations rather than stored on the asset. Use it as the
  `asset` filter of a query: finding nothing means missing or forbidden. A new
  owner relation on MediaAsset needs its own line here, or its files stay hidden.
*/
export class FileAccessPrisma {
  static forUser(user: { id: string; role?: string | string[] | null }): Prisma.MediaAssetWhereInput {
    const vehicle = VehicleAccessPrisma.forUser(user.id);
    const sharesGroup: Prisma.GroupWhereInput = { members: { some: { userId: user.id } } };

    return {
      OR: [
        { vehicleProfiles: { some: vehicle } },
        { serviceRecord: { vehicle } },
        { serviceItem: { serviceRecord: { vehicle } } },
        // Avatars: your own, or anyone who is a member of, or invited to, a group you're in
        {
          userProfiles: {
            some: {
              OR: [
                { id: user.id },
                { groupMemberships: { some: { group: sharesGroup } } },
                { receivedGroupInvites: { some: { group: sharesGroup } } },
              ],
            },
          },
        },
        ...(user.role === "admin" ? [{ feedbackId: { not: null } }] : []),
      ],
    };
  }
}
