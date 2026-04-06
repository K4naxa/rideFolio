import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { UserEntitlements } from '@repo/validation';

export type BENEFIT_JSON = {
  extraVehicles: number;
  extraFileStorageBytes: number;
};

export type EffectiveLimitsResponse = {
  maxVehicles: number;
  maxFileStorageBytes: bigint;
};

@Injectable()
export class EntitlementService {
  constructor(private readonly prisma: PrismaService) {}
  private logger = new Logger(EntitlementService.name);

  async getUserEntitlements(userSession: UserSession): Promise<UserEntitlements> {
    const [userUsage, entitlements] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userSession.user.id },
        select: {
          fileStorageBytes: true,
          _count: {
            select: {
              ownedVehicles: true,
            },
          },
        },
      }),

      this.getEffectiveLimits(userSession.user.id),
    ]);

    if (!userUsage || !entitlements) {
      this.logger.error(`User with id ${userSession.user.id} not found`);
      throw new Error('User not found');
    }

    const canUploadFiles = entitlements.maxFileStorageBytes > userUsage.fileStorageBytes;
    const vehicleCount = userUsage._count.ownedVehicles;

    return {
      maxVehicles: entitlements.maxVehicles,
      maxFileStorageBytes: Number(entitlements.maxFileStorageBytes),
      usedVehicles: vehicleCount,
      usedFileStorageBytes: Number(userUsage.fileStorageBytes),
      canUploadFiles: canUploadFiles,
    };
  }

  async getEffectiveLimits(userId: string): Promise<EffectiveLimitsResponse> {
    // TODO: Cache this query
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        role: true,
        plan: {
          select: {
            maxVehicles: true,
            maxFileStorageBytes: true,
          },
        },
        benefitGrants: {
          where: {
            revokedAt: null,
            OR: [{ expiresAt: null }, { expiresAt: { gt: new Date() } }],
          },
        },
      },
    });

    if (!user) {
      this.logger.error(`User with id ${userId} not found`);
      throw new NotFoundException();
    }

    if (user.role === 'admin') {
      return {
        maxVehicles: -1,
        maxFileStorageBytes: BigInt(-1),
      };
    }

    let extraVehicles = 0;
    let extraStorageBytes = 0;

    const benefitGrants = user.benefitGrants;

    if (benefitGrants.length > 0) {
      for (const benefit of benefitGrants) {
        const grants = benefit.grantedValues as BENEFIT_JSON;

        extraVehicles += grants.extraVehicles ?? 0;
        extraStorageBytes += grants.extraFileStorageBytes ?? 0;
      }
    }

    return {
      maxVehicles: user.plan.maxVehicles + extraVehicles,
      maxFileStorageBytes: user.plan.maxFileStorageBytes + BigInt(extraStorageBytes),
    };
  }
}
