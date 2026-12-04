/*
  Warnings:

  - You are about to drop the column `parentId` on the `MediaAsset` table. All the data in the column will be lost.
  - You are about to drop the column `parentType` on the `MediaAsset` table. All the data in the column will be lost.
  - Added the required column `storageOwnerType` to the `MediaAsset` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "StorageOwnerType" AS ENUM ('VEHICLE', 'PLATFORM');

-- DropIndex
DROP INDEX "MediaAsset_parentType_parentId_idx";

-- AlterTable
ALTER TABLE "MediaAsset" DROP COLUMN "parentId",
DROP COLUMN "parentType",
ADD COLUMN     "storageOwnerId" TEXT,
ADD COLUMN     "storageOwnerType" "StorageOwnerType" NOT NULL DEFAULT 'PLATFORM';

-- Nothing uploaded so far is user-paid: existing rows become PLATFORM (no owner id).
-- The default only backfills them; the schema has none.
ALTER TABLE "MediaAsset" ALTER COLUMN "storageOwnerType" DROP DEFAULT;

-- DropEnum
DROP TYPE "MediaParentType";

-- CreateIndex
CREATE INDEX "MediaAsset_storageOwnerType_storageOwnerId_idx" ON "MediaAsset"("storageOwnerType", "storageOwnerId");
