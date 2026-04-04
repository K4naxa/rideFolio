import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { BenefitCampaign } from 'prisma/generated/client';
import { InputJsonValue } from '@prisma/client/runtime/client';
import { GrantsTransformerService } from './grants.transformer.service';
import { ClientUserGrants } from '@repo/validation';

@Injectable()
export class GrantsService {
  constructor(
    private readonly prisma: PrismaService,
    private transformer: GrantsTransformerService,
  ) {}

  async getUserGrants(userId: string): Promise<ClientUserGrants> {
    const grantsRaw = await this.prisma.userBenefitGrant.findMany({
      where: { userId },
      include: this.transformer.DBInclude_ClientGrants(),
    });

    return this.transformer.toClientGrants(grantsRaw);
  }

  async validateRedemptionCode(grantRedemptionCode: string, session: UserSession) {
    const campaign = await this.prisma.benefitCampaign.findUnique({
      where: {
        isActive: true,
        OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
        redemptionCode: grantRedemptionCode,
      },
      include: {
        _count: {
          select: {
            userGrants: true,
          },
        },
      },
    });

    // Validate that campaign exists and is not full
    if (!campaign) throw new NotFoundException('Redemption code not valid');
    if (campaign.maxRecipients && campaign._count.userGrants >= campaign.maxRecipients) {
      throw new NotFoundException('Redemption code not valid');
    }

    // Validate that the user has not already redeemed this code
    const userGrants = await this.prisma.userBenefitGrant.findMany({
      where: { userId: session.user.id },
    });

    if (userGrants.find((grant) => grant.campaignId === campaign.id)) {
      throw new BadRequestException('Redemption code already used');
    }

    await this.createUserBenefitGrant(campaign, session.user.id);
  }

  async createUserBenefitGrant(campaign: BenefitCampaign, userId: string) {
    let expiresAt: Date | null = null;

    if (campaign.grantDurationDays) {
      expiresAt = new Date(Date.now() + campaign.grantDurationDays * 24 * 60 * 60 * 1000);
    }

    await this.prisma.userBenefitGrant.create({
      data: {
        userId,
        campaignId: campaign.id,
        expiresAt,
        grantedValues: campaign.grants as InputJsonValue,
      },
    });
    return;
  }
}
