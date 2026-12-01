import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import type { AdminUserDetail, AdminUserList, AdminUserListQuery, AdminUserSort } from "@repo/validation";
import { PrismaService } from "src/prisma/prisma.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { EntitlementService } from "src/entitlement/entitlement.service";
import { AppNotFoundException } from "src/exceptions/app-exceptions";

const ORDER_BY: Record<AdminUserSort, (dir: Prisma.SortOrder) => Prisma.UserOrderByWithRelationInput> = {
  name: (dir) => ({ name: dir }),
  createdAt: (dir) => ({ createdAt: dir }),
  lastActiveAt: (dir) => ({ lastActiveAt: { sort: dir, nulls: "last" } }),
  vehicles: (dir) => ({ ownedVehicles: { _count: dir } }),
};

// An explicit select: nothing reaches the admin views unless it is named here.
const IDENTITY = {
  id: true,
  name: true,
  email: true,
  role: true,
  emailVerified: true,
  banned: true,
  createdAt: true,
  lastActiveAt: true,
  plan: { select: { code: true, name: true } },
} satisfies Prisma.UserSelect;

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
const ACTIVITY_WEEKS = 12;

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileTransformer: FileTransformerService,
    private readonly entitlements: EntitlementService,
  ) {}

  async list(query: AdminUserListQuery): Promise<AdminUserList> {
    const recent = { createdAt: { gte: new Date(Date.now() - 30 * DAY_MS) } };

    const where: Prisma.UserWhereInput = {
      plan: query.plan ? { code: query.plan } : undefined,
      OR: query.q
        ? [{ name: { contains: query.q, mode: "insensitive" } }, { email: { contains: query.q, mode: "insensitive" } }]
        : undefined,
    };

    const [rows, total, plans] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        select: {
          ...IDENTITY,
          ...this.fileTransformer.DBSelect_UserImage(),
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
      // The raw image columns stay here; only the resolved image goes out.
      items: rows.map(({ _count, externalImage, imageAsset, ...user }) => ({
        ...user,
        vehicleCount: _count.ownedVehicles,
        image: this.fileTransformer.resolveUserImage({ externalImage, imageAsset }),
        logs30d: _count.createdRefills + _count.createdServiceRecords,
      })),
      total,
      plans,
    };
  }

  async detail(userId: string): Promise<AdminUserDetail> {
    const now = Date.now();
    const sinceActivity = { where: { createdAt: { gte: new Date(now - ACTIVITY_WEEKS * WEEK_MS) } } };

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...IDENTITY,
        ...this.fileTransformer.DBSelect_UserImage(),
        banReason: true,
        banExpires: true,
        onboardingCompleted: true,
        _count: {
          select: {
            groupMemberships: true,
            createdRefills: true,
            createdServiceRecords: true,
            notes: true,
            createdTodos: true,
          },
        },
        // Only the dates of the last 12 weeks' logs, for the activity bars.
        createdRefills: { ...sinceActivity, select: { createdAt: true } },
        createdServiceRecords: { ...sinceActivity, select: { createdAt: true } },
        ownedVehicles: {
          select: {
            id: true,
            name: true,
            type: true,
            make: true,
            model: true,
            year: true,
            odometer: true,
            odometerType: true,
            _count: { select: { refills: true, serviceRecords: true, groups: true } },
          },
          orderBy: { createdAt: "asc" },
        },
      },
    });
    if (!user) throw new AppNotFoundException();

    const entitlements = await this.entitlements.getUserEntitlements(userId);
    const { _count, externalImage, imageAsset, createdRefills, createdServiceRecords, ownedVehicles, ...rest } = user;

    // Rolling 7-day windows back from now, so no time zone is needed; oldest first.
    const weeklyLogs = Array<number>(ACTIVITY_WEEKS).fill(0);
    for (const { createdAt } of [...createdRefills, ...createdServiceRecords]) {
      const slot = ACTIVITY_WEEKS - 1 - Math.floor((now - createdAt.getTime()) / WEEK_MS);
      if (slot >= 0) weeklyLogs[slot] = (weeklyLogs[slot] ?? 0) + 1;
    }

    return {
      ...rest,
      image: this.fileTransformer.resolveUserImage({ externalImage, imageAsset }),
      entitlements,
      groupCount: _count.groupMemberships,
      totals: {
        refills: _count.createdRefills,
        services: _count.createdServiceRecords,
        notes: _count.notes,
        todos: _count.createdTodos,
      },
      weeklyLogs,
      vehicles: ownedVehicles.map(({ _count: counts, ...vehicle }) => ({
        ...vehicle,
        refills: counts.refills,
        services: counts.serviceRecords,
        shared: counts.groups > 0,
      })),
    };
  }
}
