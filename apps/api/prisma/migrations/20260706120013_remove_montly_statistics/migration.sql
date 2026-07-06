/*
  Warnings:

  - You are about to drop the `VehicleMonthlyStatistics` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "VehicleMonthlyStatistics" DROP CONSTRAINT "VehicleMonthlyStatistics_vehicleId_fkey";

-- DropTable
DROP TABLE "VehicleMonthlyStatistics";
