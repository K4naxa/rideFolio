import { Prisma } from 'prisma/generated/client';
import { BENEFIT_JSON } from '../../src/entitlement/entitlement.service';

export async function seedBenefitCampaigns(tx: Prisma.TransactionClient): Promise<void> {
  console.log(' Seeding Benefit Campaigns...');

  const grants = {
    extraVehicles: 2,
    extraFileStorageBytes: 500 * 1024 * 1024,
  } satisfies BENEFIT_JSON;

  await tx.benefitCampaign.create({
    data: {
      name: 'Beta user bonus',
      description: '2 additional vehicles + 500MB of File storage',
      code: 'BETA_USER',
      grants: grants as Prisma.InputJsonValue,
      startsAt: new Date(),
      redemptionCode: 'BETA_USER',
    },
  });

  console.log('✅ Benefit Campaigns seeded');
}
