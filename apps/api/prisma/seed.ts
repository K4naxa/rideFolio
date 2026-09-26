import { seedVehicleTypes } from "./seeds/vehicle-types";
import { seedSubscriptionPlans } from "./seeds/subscription-plans";
import { seedBenefitCampaigns } from "./seeds/benefit-campaigns";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "./generated/client";
import { seedCanonicalParts } from "./seeds/canonical-parts";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL as string,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Starting database seeding...\n");

  // Run all seed functions within a transaction
  await prisma.$transaction(async (tx) => {
    await seedVehicleTypes(tx);
    await seedCanonicalParts(tx);
    await seedSubscriptionPlans(tx);
    await seedBenefitCampaigns(tx);
  });

  console.log("\n🎉 Database seeding completed successfully!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
