import { seedVehicleTypes } from './seeds/vehicle-types';
import { seedVehiclePartLocations } from './seeds/vehicle-part-locations';
import { seedMaintenanceCategories } from './seeds/maintenance-categories';
import { seedVehicleParts } from './seeds/vehicle-parts';
import { seedSubscriptionPlans } from 'prisma/seeds/subscription-plans';
import { PrismaService } from 'src/prisma/prisma.service';
import { seedBenefitCampaigns } from './seeds/benefit-campaigns';

const prisma = new PrismaService();

async function main() {
  console.log('🌱 Starting database seeding...\n');

  // Reset current database
  console.log('🗑️  Cleaning database...');
  await prisma.user.deleteMany();
  await prisma.vehiclePartLocation.deleteMany();
  await prisma.vehicleType.deleteMany();
  await prisma.vehiclePart.deleteMany();
  await prisma.maintenanceCategory.deleteMany();
  await prisma.subscriptionPlan.deleteMany();
  await prisma.benefitCampaign.deleteMany();

  console.log('✅ Database cleaned\n');

  // Run all seed functions within a transaction
  await prisma.$transaction(async (tx) => {
    // Seed vehicle types
    const vehicleTypes = await seedVehicleTypes(tx);

    // Seed vehicle part locations
    const locations = await seedVehiclePartLocations(tx, vehicleTypes);

    // Seed maintenance categories
    const categories = await seedMaintenanceCategories(tx);

    // Seed vehicle parts
    await seedVehicleParts(tx, vehicleTypes, locations, categories);

    // Seed subscription plans
    await seedSubscriptionPlans(tx);

    // Seed campaigns
    await seedBenefitCampaigns(tx);
  });

  console.log('\n🎉 Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
