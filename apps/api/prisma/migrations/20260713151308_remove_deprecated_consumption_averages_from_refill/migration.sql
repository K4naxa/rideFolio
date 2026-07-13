/*
  Warnings:

  - You are about to drop the column `consumption_L_per_100km` on the `Refill` table. All the data in the column will be lost.
  - You are about to drop the column `consumption_L_per_hour` on the `Refill` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "Refill" DROP COLUMN "consumption_L_per_100km",
DROP COLUMN "consumption_L_per_hour";
