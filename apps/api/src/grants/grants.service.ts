import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { BenefitCampaign, Prisma } from "prisma/generated/client";
import { InputJsonValue } from "@prisma/client/runtime/client";
import { GrantsTransformerService } from "./grants.transformer.service";
import { ClientUserGrant, ClientUserGrants } from "@repo/validation";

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

  async validateRedemptionCode(
    redemptionCode: string,
    session: UserSession,
  ): Promise<ClientUserGrant> {
    const campaign = await this.prisma.benefitCampaign.findFirst({
      where: {
        isActive: true,
        startsAt: { lt: new Date() },
        OR: [{ endsAt: null }, { endsAt: { gt: new Date() } }],
        redemptionCode: redemptionCode,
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
    if (!campaign) throw new NotFoundException("Redemption code not valid");
    if (
      campaign.maxRecipients &&
      campaign._count.userGrants >= campaign.maxRecipients
    ) {
      throw new NotFoundException("Redemption code not valid");
    }

    return this.createUserBenefitGrant(campaign, session.user.id);
  }

  async createUserBenefitGrant(
    campaign: BenefitCampaign,
    userId: string,
  ): Promise<ClientUserGrant> {
    let expiresAt: Date | null = null;

    if (campaign.grantDurationDays) {
      expiresAt = new Date(
        Date.now() + campaign.grantDurationDays * 24 * 60 * 60 * 1000,
      );
    }

    const maxRetries = 5; // Maximum number of retries
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const newGrant = await this.prisma.$transaction(async (tx) => {
          //  Validate max recipient count
          const currentRecipients = await tx.userBenefitGrant.count({
            where: { campaignId: campaign.id },
          });
          if (
            campaign.maxRecipients &&
            currentRecipients >= campaign.maxRecipients
          )
            throw new ConflictException(
              "Redemption code not valid: Max Recipients reached",
            );

          const created = await tx.userBenefitGrant.create({
            data: {
              userId,
              campaignId: campaign.id,
              expiresAt,
              grantedValues: campaign.grants as InputJsonValue,
            },
            include: {
              campaign: {
                select: {
                  displayName: true,
                  displayDescription: true,
                  maxRecipients: true,
                  _count: {
                    select: {
                      userGrants: true,
                    },
                  },
                },
              },
            },
          });

          // Update campaign status if max recipients limit is reached
          if (
            campaign.maxRecipients &&
            currentRecipients + 1 >= campaign.maxRecipients
          ) {
            await tx.benefitCampaign.update({
              where: { id: created.campaignId },
              data: { isActive: false },
            });
          }

          return created;
        });

        // Return formatted grant
        return this.transformer.toClientGrant(newGrant);
      } catch (error) {
        if (error instanceof Prisma.PrismaClientKnownRequestError) {
          switch (error.code) {
            case "P2002":
              throw new ConflictException(
                "This code has already been redeemed by you",
              );
            case "P2026":
              if (attempt === maxRetries - 1) {
                throw new InternalServerErrorException(
                  "Failed to create grant",
                  error,
                );
              }
              await new Promise((resolve) => setTimeout(resolve, 100));
              continue;
            default:
              throw new InternalServerErrorException(
                "Unhandled Prisma error",
                error,
              );
          }
        } else {
          throw new InternalServerErrorException(error);
        }
      }
    }

    // If all retries failed, throw an error indicating failure
    throw new InternalServerErrorException(
      "Failed to create grant after maximum retry attempts",
    );
  }
}
