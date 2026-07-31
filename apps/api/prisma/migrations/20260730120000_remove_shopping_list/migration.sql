/*
  Warnings:

  - You are about to drop the `ShoppingListItem` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ShoppingListItem" DROP CONSTRAINT "ShoppingListItem_createdById_fkey";

-- DropForeignKey
ALTER TABLE "ShoppingListItem" DROP CONSTRAINT "ShoppingListItem_vehicleId_fkey";

-- DropTable
DROP TABLE "ShoppingListItem";
