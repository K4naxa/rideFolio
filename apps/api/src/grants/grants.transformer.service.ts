import { Injectable } from "@nestjs/common";
import type { Prisma } from "prisma/generated/client";
import { UserGrant, GrantValues } from "@repo/validation";

@Injectable()
export class GrantsTransformerService {
  DBInclude_ClientGrants() {
    return {
      campaign: {
        select: {
          displayName: true,
          displayDescription: true,
        },
      },
    } satisfies Prisma.UserBenefitGrantInclude;
  }

  toClientGrants(userBenefitGrant: DB_ClientGrant[]): UserGrant[] {
    return userBenefitGrant.map((grant) => this.toClientGrant(grant));
  }
  toClientGrant(grant: DB_ClientGrant): UserGrant {
    return {
      name: grant.campaign.displayName,
      description: grant.campaign.displayDescription,
      grantedAt: grant.grantedAt,
      expiresAt: grant.expiresAt,
      grantedValues: grant.grantedValues as GrantValues,
    };
  }
}

export type DB_ClientGrant = Prisma.UserBenefitGrantGetPayload<{
  include: ReturnType<GrantsTransformerService["DBInclude_ClientGrants"]>;
}>;
