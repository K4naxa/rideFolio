/*
  Warnings:

  - You are about to drop the column `dekAuthTag` on the `MediaFile` table. All the data in the column will be lost.
  - You are about to drop the column `dekIv` on the `MediaFile` table. All the data in the column will be lost.
  - You are about to drop the column `encryptedDek` on the `MediaFile` table. All the data in the column will be lost.
  - You are about to drop the column `fileAuthTag` on the `MediaFile` table. All the data in the column will be lost.
  - You are about to drop the column `fileIv` on the `MediaFile` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "MediaFile" DROP COLUMN "dekAuthTag",
DROP COLUMN "dekIv",
DROP COLUMN "encryptedDek",
DROP COLUMN "fileAuthTag",
DROP COLUMN "fileIv";
