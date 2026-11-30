import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import type { AdminUserList, AdminUserListQuery, AdminUserSort } from "@repo/validation";
import { PrismaService } from "src/prisma/prisma.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";

const ORDER_BY: Record<AdminUserSort, (dir: Prisma.SortOrder) => Prisma.UserOrderByWithRelationInput> = {
  name: (dir) => ({ name: dir }),
  createdAt: (dir) => ({ createdAt: dir }),
  lastActiveAt: (dir) => ({ lastActiveAt: { sort: dir, nulls: "last" } }),
  vehicles: (dir) => ({ ownedVehicles: { _count: dir } }),
};

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileTransformer: FileTransformerService,
  ) {}

  async list(query: AdminUserListQuery): Promise<AdminUserList> {
    const recent = { createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) } };

    const where: Prisma.UserWhereInput = {
      plan: query.plan ? { code: query.plan } : undefined,
      OR: query.q
        ? [{ name: { contains: query.q, mode: "insensitive" } }, { email: { contains: query.q, mode: "insensitive" } }]
        : undefined,
    };

    const [rows, total, plans] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        // An explicit select: nothing reaches the admin list unless it is named here.
        select: {
          id: true,
          name: true,
          email: true,
          role: true,
          emailVerified: true,
          banned: true,
          createdAt: true,
          lastActiveAt: true,
          ...this.fileTransformer.DBSelect_UserImage(),
          plan: { select: { code: true, name: true } },
          _count: {
            select: {
              ownedVehicles: true,
              createdRefills: { where: recent },
              createdServiceRecords: { where: recent },
            },
          },
        },
        // The id breaks ties so a page boundary never repeats or skips a user.
        orderBy: [ORDER_BY[query.sort](query.dir), { id: "asc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.user.count({ where }),
      this.prisma.subscriptionPlan.findMany({
        where: { deletedAt: null },
        select: { code: true, name: true },
        orderBy: { displayOrder: "asc" },
      }),
    ]);

    return {
      items: rows.map(({ _count, ...user }) => ({
        ...user,
        vehicleCount: _count.ownedVehicles,
        image: this.fileTransformer.resolveUserImage(user),
        logs30d: _count.createdRefills + _count.createdServiceRecords,
      })),
      total,
      plans,
    };
  }
}
