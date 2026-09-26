/*
  Warnings:

  - You are about to drop the `_attachments` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "_attachments" DROP CONSTRAINT "_attachments_A_fkey";

-- DropForeignKey
ALTER TABLE "_attachments" DROP CONSTRAINT "_attachments_B_fkey";

-- DropTable
DROP TABLE "_attachments";

-- CreateTable
CREATE TABLE "_serviceItemAttachments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_serviceItemAttachments_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateTable
CREATE TABLE "_serviceRecordAttachments" (
    "A" TEXT NOT NULL,
    "B" TEXT NOT NULL,

    CONSTRAINT "_serviceRecordAttachments_AB_pkey" PRIMARY KEY ("A","B")
);

-- CreateIndex
CREATE INDEX "_serviceItemAttachments_B_index" ON "_serviceItemAttachments"("B");

-- CreateIndex
CREATE INDEX "_serviceRecordAttachments_B_index" ON "_serviceRecordAttachments"("B");

-- AddForeignKey
ALTER TABLE "_serviceItemAttachments" ADD CONSTRAINT "_serviceItemAttachments_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_serviceItemAttachments" ADD CONSTRAINT "_serviceItemAttachments_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceItem"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_serviceRecordAttachments" ADD CONSTRAINT "_serviceRecordAttachments_A_fkey" FOREIGN KEY ("A") REFERENCES "MediaAsset"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_serviceRecordAttachments" ADD CONSTRAINT "_serviceRecordAttachments_B_fkey" FOREIGN KEY ("B") REFERENCES "ServiceRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
