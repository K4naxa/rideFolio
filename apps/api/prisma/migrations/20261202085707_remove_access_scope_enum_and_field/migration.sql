/*
  Warnings:

  - You are about to drop the column `accessScope` on the `MediaAsset` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "MediaAsset" DROP COLUMN "accessScope";

-- DropEnum
DROP TYPE "MediaAccessScope";
