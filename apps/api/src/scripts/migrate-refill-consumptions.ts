import { NestFactory } from "@nestjs/core";
import { AppModule } from "../app.module"; // Adjust path to your main module
import { PrismaService } from "../prisma/prisma.service"; // Adjust path
import { RefillsConsumptionService } from "../refill/refills.consumption.service";
import { Logger } from "@nestjs/common";

async function bootstrap() {
  const logger = new Logger("MigrationScript");

  // 1. Initialize the NestJS application context (no HTTP server is started)
  const app = await NestFactory.createApplicationContext(AppModule);

  // 2. Resolve your required services from the DI container
  const prisma = app.get(PrismaService);
  const refillConsumption = app.get(RefillsConsumptionService);

  logger.log("🚀 Starting refill consumption recalculation...");

  try {
    // BUG FIX 1: Do not fetch all refills at once. Fetch vehicle by vehicle.
    // If you fetch all refills globally, they won't be in chronological order per vehicle,
    // which will completely break your consumption calculations.
    const vehicles = await prisma.vehicle.findMany({ select: { id: true } });

    for (const vehicle of vehicles) {
      logger.log(`Processing vehicle: ${vehicle.id}`);

      // BUG FIX 2: Refills MUST be processed in chronological order (oldest to newest)
      const refills = await prisma.refill.findMany({
        where: { vehicleId: vehicle.id },
        orderBy: { date: "asc" },
      });

      // Process one vehicle per transaction. If one vehicle fails, the rest are fine.
      await prisma.$transaction(async (tx) => {
        for (const refill of refills) {
          // BUG FIX 3: You MUST pass `tx` to `calculateRefillConsumption`
          // Otherwise, the internal queries (findPreviousFullRefill) will look at
          // the database outside the transaction and might miss updates or deadlock.
          const newConsumptionValues =
            await refillConsumption.calculateRefillConsumption(
              refill,
              refill.odometer,
              refill.fuelAmount_L,
              tx,
            );

          if (
            newConsumptionValues.validUnits === null ||
            newConsumptionValues.validFuelVolume === null
          ) {
            logger.debug(
              ` ❌ NO consumption values for refill ${refill.id}, skipping...`,
            );
            continue;
          }

          logger.debug(
            ` ✅ Updating consumption values for refill ${refill.id}`,
          );

          await tx.refill.update({
            where: { id: refill.id },
            data: {
              validUnits: newConsumptionValues.validUnits,
              validFuelVolume: newConsumptionValues.validFuelVolume,
              validPeriodCost: newConsumptionValues.validPeriodCost,
            },
          });
        }
      });
    }

    logger.log("⭐⭐⭐ Successfully finished recalculating all refills!");
  } catch (error) {
    logger.error("⚠️⚠️⚠️ Migration failed: ", error);
  } finally {
    // 3. Gracefully close the app context and database connections
    await app.close();
  }
}

bootstrap().catch((error) => {
  console.error("Fatal execution error:", error);
  process.exit(1);
});
