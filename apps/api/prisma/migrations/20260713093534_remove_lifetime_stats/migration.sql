/*
  Warnings:

  - You are about to drop the column `lifetimeTotalCost` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalFuelConsumed_L` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalTrackedUnits` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalValidFuelForConsumption_L` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalValidUnits` on the `Vehicle` table. All the data in the column will be lost.

    reason:
    Removed the lifetime colums from the vehicle table to simplify all vehicle log mutations.
    having to upkeep the lifetime stats has a high chance for data-sync bugs and issues.

    we are moving from lifetime colums that require a lot of data-sync issues to a more simple and reliable approach of using read-time aggregation of the vehicle logs.
*/
-- AlterTable
ALTER TABLE "Vehicle" DROP COLUMN "lifetimeTotalCost",
DROP COLUMN "lifetimeTotalFuelConsumed_L",
DROP COLUMN "lifetimeTotalTrackedUnits",
DROP COLUMN "lifetimeTotalValidFuelForConsumption_L",
DROP COLUMN "lifetimeTotalValidUnits";
