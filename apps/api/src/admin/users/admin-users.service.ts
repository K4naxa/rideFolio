import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import { AuthService } from "@thallesp/nestjs-better-auth";
import {
  ADMIN_BAN_DURATIONS,
  type AdminBanUserInput,
  type AdminBenefitCampaign,
  type AdminUserDetail,
  type AdminUserList,
  type AdminUserListQuery,
  type AdminUserSort,
  type GrantValues,
} from "@repo/validation";
import type { createAuth } from "src/auth/auth";
import { PrismaService } from "src/prisma/prisma.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { EntitlementService } from "src/entitlement/entitlement.service";
import { GrantsService } from "src/grants/grants.service";
import { AppBadRequestException, AppNotFoundException } from "src/exceptions/app-exceptions";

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

// Campaigns that can be given out right now.
const activeCampaign = (now: Date): Prisma.BenefitCampaignWhereInput => ({
  isActive: true,
  startsAt: { lte: now },
  OR: [{ endsAt: null }, { endsAt: { gt: now } }],
});

const DAY_MS = 86_400_000;
const WEEK_MS = 7 * DAY_MS;
const ACTIVITY_WEEKS = 12;

@Injectable()
export class AdminUsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly fileTransformer: FileTransformerService,
    private readonly entitlements: EntitlementService,
    private readonly grants: GrantsService,
    private readonly auth: AuthService<ReturnType<typeof createAuth>>,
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
        // Same filter as EntitlementService: the grants that count right now.
        benefitGrants: {
          where: { revokedAt: null, OR: [{ expiresAt: null }, { expiresAt: { gt: new Date(now) } }] },
          select: {
            id: true,
            grantedValues: true,
            grantedAt: true,
            expiresAt: true,
            campaign: { select: { name: true, displayName: true } },
          },
          // Postgres sorts nulls last ascending, so permanent grants come after the ones that end.
          orderBy: { expiresAt: "asc" },
        },
      },
    });
    if (!user) throw new AppNotFoundException();

    const entitlements = await this.entitlements.getUserEntitlements(userId);
    const {
      _count,
      externalImage,
      imageAsset,
      createdRefills,
      createdServiceRecords,
      ownedVehicles,
      benefitGrants,
      ...rest
    } = user;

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
      benefits: benefitGrants.map(({ campaign, grantedValues, ...grant }) => ({
        ...grant,
        ...campaign,
        grantedValues: grantedValues as GrantValues,
      })),
    };
  }

  /*
    Account actions. Ban, unban and sign-out go through Better Auth's admin
    plugin on the server, with the acting admin's headers, so its own checks
    run and a ban revokes every session. The checks here are the ones the
    plugin leaves out: it would let an admin sign themselves out everywhere
    or ban another admin.
  */
  async signOutEverywhere(actorId: string, userId: string, headers: Headers): Promise<void> {
    await this.findTarget(actorId, userId);
    await this.auth.api.revokeUserSessions({ body: { userId }, headers });
  }

  async ban(actorId: string, userId: string, input: AdminBanUserInput, headers: Headers): Promise<void> {
    const target = await this.findTarget(actorId, userId);
    if (target.role === "admin") throw AppBadRequestException.formError("Admins can't be banned.");
    await this.auth.api.banUser({
      body: { userId, banReason: input.reason, banExpiresIn: ADMIN_BAN_DURATIONS[input.duration].seconds ?? undefined },
      headers,
    });
  }

  async unban(actorId: string, userId: string, headers: Headers): Promise<void> {
    await this.findTarget(actorId, userId);
    await this.auth.api.unbanUser({ body: { userId }, headers });
  }

  async campaigns(userId: string): Promise<AdminBenefitCampaign[]> {
    const campaigns = await this.prisma.benefitCampaign.findMany({
      where: activeCampaign(new Date()),
      select: {
        id: true,
        name: true,
        displayName: true,
        grants: true,
        grantDurationDays: true,
        userGrants: { where: { userId }, select: { id: true } },
      },
      orderBy: { createdAt: "desc" },
    });
    return campaigns.map(({ userGrants, grants, ...campaign }) => ({
      ...campaign,
      grants: grants as GrantValues,
      held: userGrants.length > 0,
    }));
  }

  // GrantsService does the rest: the recipient cap, the expiry, and closing a full campaign.
  async gift(userId: string, campaignId: string): Promise<void> {
    if (!(await this.prisma.user.findUnique({ where: { id: userId }, select: { id: true } }))) {
      throw new AppNotFoundException();
    }
    const campaign = await this.prisma.benefitCampaign.findFirst({
      where: { id: campaignId, ...activeCampaign(new Date()) },
    });
    if (!campaign) throw AppBadRequestException.fieldError("campaignId", "This benefit is no longer available.");
    const held = await this.prisma.userBenefitGrant.findUnique({
      where: { userId_campaignId: { userId, campaignId } },
      select: { id: true },
    });
    if (held) throw AppBadRequestException.fieldError("campaignId", "They already have this benefit.");
    await this.grants.createUserBenefitGrant(campaign, userId);
  }

  private async findTarget(actorId: string, userId: string) {
    if (userId === actorId) throw AppBadRequestException.formError("You can't do this to your own account.");
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { role: true } });
    if (!user) throw new AppNotFoundException();
    return user;
  }
}
