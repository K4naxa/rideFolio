import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "src/app.module";
import { S3Service } from "src/media/s3/s3.service";
import { PrismaService } from "src/prisma/prisma.service";

const APPLY = process.argv.includes("--apply");

// Same window as S3CleanupService, so an upload mid-request is never touched.
const GRACE_PERIOD_MS = 2 * 60 * 60 * 1000;

const logger = new Logger("clean-orphan-files");

/**
 * An asset is in use when a vehicle or user points at it as a profile image, or when it
 * belongs to a service record, service item or feedback. Everything else was left behind
 * by the old user → vehicle cascade, which the daily S3 sweep can't see because the
 * MediaFile rows still exist.
 */
async function cleanOrphanFiles() {
  logger.log("Starting application context...");
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error", "warn", "log"],
  });

  const prisma = app.get(PrismaService, { strict: false });
  const s3 = app.get(S3Service, { strict: false });

  logger.log(`🧹 Cleaning orphan media assets: ${APPLY ? "APPLY" : "DRY RUN"}`);

  const orphans = await prisma.mediaAsset.findMany({
    where: {
      vehicleProfiles: { none: {} },
      userProfiles: { none: {} },
      serviceRecordId: null,
      serviceItemId: null,
      feedbackId: null,
      createdAt: { lt: new Date(Date.now() - GRACE_PERIOD_MS) },
    },
    include: { files: true },
    orderBy: { createdAt: "asc" },
  });

  const fileCount = orphans.reduce((sum, asset) => sum + asset.files.length, 0);
  const bytes = orphans.reduce((sum, asset) => sum + asset.files.reduce((s, f) => s + f.sizeBytes, 0), 0);
  logger.log(`Found ${orphans.length} orphan assets, ${fileCount} files, ${(bytes / 1024 / 1024).toFixed(1)} MB`);

  const failures: { assetId: string; error: string }[] = [];
  let deleted = 0;

  for (const asset of orphans) {
    logger.log(
      `Orphan asset ${asset.id} (${asset.storageOwnerType} ${asset.storageOwnerId ?? "-"}, ${asset.originalName}, ${asset.createdAt.toISOString()}): ${asset.files.map((f) => f.s3Key).join(", ")}`,
    );
    if (!APPLY) continue;

    try {
      // S3 first: if a delete fails the rows stay, so a rerun picks the asset up again.
      await Promise.all(asset.files.map((file) => s3.delete(file.s3Key)));
      // MediaFile rows cascade with the asset.
      await prisma.mediaAsset.delete({ where: { id: asset.id } });
      deleted++;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to delete asset ${asset.id}: ${message}`);
      failures.push({ assetId: asset.id, error: message });
    }
  }

  if (failures.length > 0) {
    logger.error(`❌ ${failures.length} assets failed to delete:`);
    for (const failure of failures) {
      logger.error(`- Asset ID: ${failure.assetId}, Error: ${failure.error}`);
    }
  }

  logger.log(
    APPLY ? `Deleted ${deleted}/${orphans.length} orphan assets` : "Dry run, nothing deleted. Pass --apply to delete.",
  );
  await app.close();
}

async function main() {
  await cleanOrphanFiles()
    .then(() => {
      logger.log("✅ Finished cleaning orphan files");
      process.exit(0);
    })
    .catch((error) => {
      logger.error(`❌ Error cleaning orphan files: ${error}`);
      process.exit(1);
    });
}

void main();
