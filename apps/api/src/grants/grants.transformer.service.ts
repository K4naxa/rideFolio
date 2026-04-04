import { Injectable } from '@nestjs/common';
import { Prisma } from 'prisma/generated/client';
import { ClientUserGrants, GrantValues } from '@repo/validation';

@Injectable()
export class GrantsTransformerService {
  DBInclude_ClientGrants() {
    return {
      campaign: {
        select: {
          name: true,
          description: true,
        },
      },
    } satisfies Prisma.UserBenefitGrantInclude;
  }

  toClientGrants(userBenefitGrant: DB_ClientGrants[]): ClientUserGrants {
    return userBenefitGrant.map((grant) => ({
      name: grant.campaign.name,
      description: grant.campaign.description,
      grantedAt: grant.grantedAt,
      expiresAt: grant.expiresAt,
      grantedValues: grant.grantedValues as GrantValues,
    }));
  }
}

export type DB_ClientGrants = Prisma.UserBenefitGrantGetPayload<{
  include: ReturnType<GrantsTransformerService['DBInclude_ClientGrants']>;
}>;
