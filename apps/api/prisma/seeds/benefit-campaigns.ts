import { Prisma } from "prisma/generated/client";
import { BENEFIT_JSON } from "../../src/entitlement/entitlement.service";

export async function seedBenefitCampaigns(tx: Prisma.TransactionClient): Promise<void> {
  console.log(" Seeding Benefit Campaigns...");

  const grants = {
    extraVehicles: 2,
    extraFileStorageBytes: 500 * 1024 * 1024,
  } satisfies BENEFIT_JSON;

  const benefitCampaigns: Prisma.BenefitCampaignCreateInput[] = [
    {
      name: "Default Beta Campaign",
      displayName: "Beta user benefits",
      displayDescription: "Benefits gifted for beta testing the service",
      code: "BETA_USER",
      grants: grants,
      startsAt: new Date(),
      redemptionCode: "BETA_USER",
    },
  ];

  for (const campaign of benefitCampaigns) {
    await tx.benefitCampaign.upsert({
      where: { code: campaign.code },
      create: campaign,
      update: campaign,
    });
  }

  console.log("✅ Benefit Campaigns seeded");
}
