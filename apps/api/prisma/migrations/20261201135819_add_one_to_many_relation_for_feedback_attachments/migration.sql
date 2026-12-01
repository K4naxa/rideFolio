-- AlterTable
ALTER TABLE "MediaAsset" ADD COLUMN     "feedbackId" TEXT;

-- CreateIndex
CREATE INDEX "MediaAsset_feedbackId_idx" ON "MediaAsset"("feedbackId");

-- AddForeignKey
ALTER TABLE "MediaAsset" ADD CONSTRAINT "MediaAsset_feedbackId_fkey" FOREIGN KEY ("feedbackId") REFERENCES "Feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;
