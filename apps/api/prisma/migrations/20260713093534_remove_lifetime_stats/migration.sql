/*
  Warnings:

  - You are about to drop the column `lifetimeTotalCost` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalFuelConsumed_L` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalTrackedUnits` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalValidFuelForConsumption_L` on the `Vehicle` table. All the data in the column will be lost.
  - You are about to drop the column `lifetimeTotalValidUnits` on the `Vehicle` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Vehicle" DROP COLUMN "lifetimeTotalCost",
DROP COLUMN "lifetimeTotalFuelConsumed_L",
DROP COLUMN "lifetimeTotalTrackedUnits",
DROP COLUMN "lifetimeTotalValidFuelForConsumption_L",
DROP COLUMN "lifetimeTotalValidUnits";
