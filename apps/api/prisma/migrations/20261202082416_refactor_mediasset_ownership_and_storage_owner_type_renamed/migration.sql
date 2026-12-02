/*
  Warnings:

  - The values [USER,FEEDBACK] on the enum `MediaParentType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the `_serviceItemAttachments` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `_serviceRecordAttachments` table. If the table is not empty, all the data it contains will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "MediaParentType_new" AS ENUM ('VEHICLE', 'PLATFORM');
ALTER TABLE "MediaAsset" ALTER COLUMN "parentType" TYPE "MediaParentType_new" USING (CASE WHEN "parentType"::text IN ('USER', 'FEEDBACK') THEN 'PLATFORM' ELSE "parentType"::text END)::"MediaParentType_new";
ALTER TYPE "MediaParentType" RENAME TO "MediaParentType_old";
ALTER TYPE "MediaParentType_new" RENAME TO "MediaParentType";
DROP TYPE "public"."MediaParentType_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "_serviceItemAttachments" DROP CONSTRAINT "_serviceItemAttachments_A_fkey";

-- DropForeignKey
ALTER TABLE "_serviceItemAttachments" DROP CONSTRAINT "_serviceItemAttachments_B_fkey";

-- DropForeignKey
ALTER TABLE "_serviceRecordAttachments" DROP CONSTRAINT "_serviceRecordAttachments_A_fkey";

-- DropForeignKey
ALTER TABLE "_serviceRecordAttachments" DROP CONSTRAINT "_serviceRecordAttachments_B_fkey";

-- AlterTable
ALTER TABLE "MediaAsset" ADD COLUMN     "serviceItemId" TEXT,
ADD COLUMN     "serviceRecordId" TEXT,
ALTER COLUMN "parentId" DROP NOT NULL;

-- Platform-paid files (avatars, feedback) carry no storage owner id
UPDATE "MediaAsset" SET "parentId" = NULL WHERE "parentType" = 'PLATFORM';

-- Carry existing attachment links over to the new FK columns before the join tables are dropped
UPDATE "MediaAsset" m SET "serviceRecordId" = j."B" FROM "_serviceRecordAttachments" j WHERE j."A" = m."id";
UPDATE "MediaAsset" m SET "serviceItemId" = j."B" FROM "_serviceItemAttachments" j WHERE j."A" = m."id";

-- DropTable
DROP TABLE "_serviceItemAttachments";

-- DropTable
DROP TABLE "_serviceRecordAttachments";

-- CreateIndex
CREATE INDEX "MediaAsset_serviceRecordId_idx" ON "MediaAsset"("serviceRecordId");

-- CreateIndex
CREATE INDEX "MediaAsset_serviceItemId_idx" ON "MediaAsset"("serviceItemId");

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_serviceRecordId_fkey" FOREIGN KEY ("serviceRecordId") REFERENCES "ServiceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_serviceItemId_fkey" FOREIGN KEY ("serviceItemId") REFERENCES "ServiceItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;
