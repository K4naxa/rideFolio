import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { MediaFile } from "prisma/generated/client";
import { AppModule } from "src/app.module";
import { EncryptionService } from "src/media/encryption/encryption.service";
import { S3Service } from "src/media/s3/s3.service";
import { PrismaService } from "src/prisma/prisma.service";

const APPLY = process.argv.includes("--apply");

const logger = new Logger("RemoveMediaEncryption");

async function removeMediaEncryption() {
  logger.log("Starting application context...");
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ["error", "warn", "log"],
  });

  logger.log("Starting required providers...");
  const prisma = app.get(PrismaService, { strict: false });
  const s3 = app.get(S3Service, { strict: false });
  const encryptionService = app.get(EncryptionService, { strict: false });

  logger.log(`🔒 Removing media encryption: ${APPLY ? "APPLY" : "DRY RUN"}`);

  const failures: { id: string; key: string; error: string }[] = [];

  const files = await prisma.mediaFile.findMany({
    where: {
      NOT: {
        encryptedDek: null,
      },
    },
    orderBy: {
      id: "asc",
    },
  });

  logger.log(`Found ${files.length} files with encryption metadata to process`);

  async function processFile(file: MediaFile & { encryptedDek: Buffer; dekIv: Buffer }) {
    const key = file.s3Key;

    try {
      const cryptedBuffer = await s3.downloadBuffer(key);
      const decryptedBuffer = encryptionService.decryptFile(cryptedBuffer, file);

      if (APPLY) {
        await s3.uploadPlain(decryptedBuffer, key, file.mimeType);
        await prisma.mediaFile.update({
          where: { id: file.id },
          data: {
            encryptedDek: null,
            dekIv: null,
          },
        });
      }
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      logger.error(`Failed to process file ${file.id} (key: ${key}): ${message}`);
      failures.push({ id: file.id, key, error: message });
    }
  }

  for (const file of files) {
    if (!file.encryptedDek || !file.dekIv) {
      logger.warn(`Skipping file ${file.id} (key: ${file.s3Key}) because it is missing encryption metadata`);
      continue;
    }
    logger.log(`Processing file ${file.id} (key: ${file.s3Key})`);
    await processFile({
      ...file,
      encryptedDek: Buffer.from(file.encryptedDek),
      dekIv: Buffer.from(file.dekIv),
    });
  }

  if (failures.length > 0) {
    logger.error(`❌ ${failures.length} files failed to process:`);
    for (const failure of failures) {
      logger.error(`- File ID: ${failure.id}, Key: ${failure.key}, Error: ${failure.error}`);
    }
  }

  logger.log("Finished removing media encryption");
}

async function main() {
  await removeMediaEncryption()
    .then(() => {
      logger.log("✅ Finished removing media encryption");
      process.exit(0);
    })
    .catch((error) => {
      logger.error(`❌ Error removing media encryption: ${error}`);
      process.exit(1);
    });
}

void main();
