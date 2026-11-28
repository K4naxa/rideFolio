/*
  Warnings:

  - You are about to drop the `QuickLink` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "QuickLink" DROP CONSTRAINT "QuickLink_userId_fkey";

-- DropTable
DROP TABLE "QuickLink";
