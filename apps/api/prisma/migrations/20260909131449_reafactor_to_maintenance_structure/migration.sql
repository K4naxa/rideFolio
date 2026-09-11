/*
  Warnings:

  - You are about to drop the `Maintenance` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MaintenanceCategory` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MaintenancePart` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `VehiclePart` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `VehiclePartLocation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_VehiclePartToVehiclePartLocation` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_VehiclePartToVehicleType` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "PartCategory" AS ENUM ('ENGINE', 'TRANSMISSION_AND_DRIVETRAIN', 'COOLING', 'FUEL', 'EXHAUST_AND_EMISSIONS', 'BRAKES', 'SUSPENSION_AND_STEERING', 'TIRES_AND_WHEELS', 'ELECTRICAL', 'HVAC', 'FLUIDS_AND_FILTERS', 'BODY_AND_EXTERIOR', 'INTERIOR', 'MARINE', 'OTHER');

-- CreateEnum
CREATE TYPE "PartPosition" AS ENUM ('FRONT', 'REAR', 'LEFT', 'RIGHT', 'FRONT_LEFT', 'FRONT_RIGHT', 'REAR_LEFT', 'REAR_RIGHT', 'PORT', 'STARBOARD', 'BOW', 'STERN');

-- CreateEnum
CREATE TYPE "MatchSource" AS ENUM ('NONE', 'MATCHED', 'SELECTED', 'MANUAL');

-- DropForeignKey
ALTER TABLE "Maintenance" DROP CONSTRAINT "Maintenance_userId_fkey";

-- DropForeignKey
ALTER TABLE "Maintenance" DROP CONSTRAINT "Maintenance_vehicleId_fkey";

-- DropForeignKey
ALTER TABLE "MaintenancePart" DROP CONSTRAINT "MaintenancePart_locationId_fkey";

-- DropForeignKey
ALTER TABLE "MaintenancePart" DROP CONSTRAINT "MaintenancePart_maintenanceId_fkey";

-- DropForeignKey
ALTER TABLE "MaintenancePart" DROP CONSTRAINT "MaintenancePart_partId_fkey";

-- DropForeignKey
ALTER TABLE "VehiclePart" DROP CONSTRAINT "VehiclePart_categoryId_fkey";

-- DropForeignKey
ALTER TABLE "VehiclePartLocation" DROP CONSTRAINT "VehiclePartLocation_vehicleTypeId_fkey";

-- DropForeignKey
ALTER TABLE "_VehiclePartToVehiclePartLocation" DROP CONSTRAINT "_VehiclePartToVehiclePartLocation_A_fkey";

-- DropForeignKey
ALTER TABLE "_VehiclePartToVehiclePartLocation" DROP CONSTRAINT "_VehiclePartToVehiclePartLocation_B_fkey";

-- DropForeignKey
ALTER TABLE "_VehiclePartToVehicleType" DROP CONSTRAINT "_VehiclePartToVehicleType_A_fkey";

-- DropForeignKey
ALTER TABLE "_VehiclePartToVehicleType" DROP CONSTRAINT "_VehiclePartToVehicleType_B_fkey";

-- DropIndex
DROP INDEX "Todo_completedAt_date_idx";

-- AlterTable
ALTER TABLE "VehicleType" ADD COLUMN     "allowedPositions" "PartPosition"[];

-- DropTable
DROP TABLE "Maintenance";

-- DropTable
DROP TABLE "MaintenanceCategory";

-- DropTable
DROP TABLE "MaintenancePart";

-- DropTable
DROP TABLE "VehiclePart";

-- DropTable
DROP TABLE "VehiclePartLocation";

-- DropTable
DROP TABLE "_VehiclePartToVehiclePartLocation";

-- DropTable
DROP TABLE "_VehiclePartToVehicleType";

-- CreateTable
CREATE TABLE "ServiceRecord" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "userId" TEXT,
    "date" TIMESTAMP(3) NOT NULL,
    "odometer" DOUBLE PRECISION NOT NULL,
    "costTotal" DOUBLE PRECISION,
    "serviceProvider" TEXT,
    "title" TEXT NOT NULL,
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ServiceItem" (
    "id" TEXT NOT NULL,
    "serviceRecordId" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "rawPartName" TEXT NOT NULL,
    "normalizedPartName" TEXT NOT NULL,
    "inputLocale" TEXT NOT NULL DEFAULT 'en',
    "productName" TEXT,
    "notes" TEXT,
    "cost" DOUBLE PRECISION,
    "positions" "PartPosition"[],
    "canonicalPartId" TEXT,
    "matchSource" "MatchSource" NOT NULL DEFAULT 'NONE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ServiceItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CanonicalPart" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "normalizedName" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "category" "PartCategory" NOT NULL,
    "positional" BOOLEAN NOT NULL DEFAULT false,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "CanonicalPart_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PartAlias" (
    "id" TEXT NOT NULL,
    "normalized" TEXT NOT NULL,
    "canonicalPartId" TEXT NOT NULL,

    CONSTRAINT "PartAlias_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_attachments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_attachments_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_CanonicalPartToVehicleType" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_CanonicalPartToVehicleType_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "ServiceRecord_vehicleId_idx" ON "ServiceRecord"("vehicleId");

-- CreateIndex
CREATE INDEX "ServiceRecord_userId_idx" ON "ServiceRecord"("userId");

-- CreateIndex
CREATE INDEX "ServiceRecord_vehicleId_date_idx" ON "ServiceRecord"("vehicleId", "date");

-- CreateIndex
CREATE INDEX "ServiceRecord_date_idx" ON "ServiceRecord"("date");

-- CreateIndex
CREATE INDEX "ServiceItem_serviceRecordId_sortOrder_idx" ON "ServiceItem"("serviceRecordId", "sortOrder");

-- CreateIndex
CREATE INDEX "ServiceItem_canonicalPartId_idx" ON "ServiceItem"("canonicalPartId");

-- CreateIndex
CREATE INDEX "ServiceItem_normalizedPartName_idx" ON "ServiceItem"("normalizedPartName");

-- CreateIndex
CREATE UNIQUE INDEX "CanonicalPart_normalizedName_key" ON "CanonicalPart"("normalizedName");

-- CreateIndex
CREATE UNIQUE INDEX "CanonicalPart_code_key" ON "CanonicalPart"("code");

-- CreateIndex
CREATE INDEX "CanonicalPart_category_isActive_idx" ON "CanonicalPart"("category", "isActive");

-- CreateIndex
CREATE UNIQUE INDEX "PartAlias_normalized_key" ON "PartAlias"("normalized");

-- CreateIndex
CREATE INDEX "PartAlias_canonicalPartId_idx" ON "PartAlias"("canonicalPartId");

-- CreateIndex
CREATE INDEX "_attachments_B_index" ON "_attachments"("B");

-- CreateIndex
CREATE INDEX "_CanonicalPartToVehicleType_B_index" ON "_CanonicalPartToVehicleType"("B");

-- CreateIndex
CREATE INDEX "Todo_vehicleId_completedAt_date_idx" ON "Todo"("vehicleId", "completedAt_date");

-- AddForeignKey
ALTER TABLE "ServiceRecord" ADD CONSTRAINT "ServiceRecord_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceRecord" ADD CONSTRAINT "ServiceRecord_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceItem" ADD CONSTRAINT "ServiceItem_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ServiceItem" ADD CONSTRAINT "ServiceItem_canonicalPartId_fkey" FOREIGN KEY ("canonicalPartId") REFERENCES "CanonicalPart"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PartAlias" ADD CONSTRAINT "PartAlias_canonicalPartId_fkey" FOREIGN KEY ("canonicalPartId") REFERENCES "CanonicalPart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_attachments" ADD CONSTRAINT "_attachments_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_attachments" ADD CONSTRAINT "_attachments_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CanonicalPartToVehicleType" ADD CONSTRAINT "_CanonicalPartToVehicleType_A_fkey" FOREIGN KEY ("A") REFERENCES "CanonicalPart"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_CanonicalPartToVehicleType" ADD CONSTRAINT "_CanonicalPartToVehicleType_B_fkey" FOREIGN KEY ("B") REFERENCES "VehicleType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
