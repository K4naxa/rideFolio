import { Injectable, Logger } from "@nestjs/common";
import { Cron, CronExpression } from "@nestjs/schedule";
import { S3Service } from "./s3.service";
import { PrismaService } from "src/prisma/prisma.service";

const GRACE_PERIOD_MS = 2 * 60 * 60 * 1000; // 2 hours

@Injectable()
export class S3CleanupService {
  private readonly logger = new Logger(S3CleanupService.name);

  constructor(
    private readonly s3: S3Service,
    private readonly prisma: PrismaService,
  ) {}

  @Cron(CronExpression.EVERY_DAY_AT_3AM)
  async handleOrphanCleanup() {
    this.logger.log("Starting S3 orphan cleanup sweep");
    const start = performance.now();

    let totalChecked = 0;
    let totalDeleted = 0;
    let continuationToken: string | undefined;

    do {
      // Fetch a page of objects from S3 and set the continuation token
      const { objects, nextToken } =
        await this.s3.listObjects(continuationToken);
      continuationToken = nextToken;

      const hits = await this.prisma.mediaFile.findMany({
        where: { s3Key: { in: objects.map((o) => o.key) } },
        select: { s3Key: true },
      });
      const existingKeys = new Set(hits.map((hit) => hit.s3Key));

      // Check if all objects were found in the DB
      const missesExist = hits.length !== objects.length;
      if (!missesExist) {
        totalChecked += objects.length;
        continue;
      }

      // Find orphans (objects not found in DB && outside grace period)
      const orphans = objects.filter((obj) => {
        const lastModified = new Date(obj.lastModified);
        const gracePeriod = new Date(Date.now() - GRACE_PERIOD_MS);

        // Create a set to efficiently check for duplicates
        // Return true if the object is not in the set and is outside the grace period
        return !existingKeys.has(obj.key) && lastModified < gracePeriod;
      });

      if (orphans.length) {
        const results = await Promise.allSettled(
          orphans.map((orphan) => this.s3.delete(orphan.key)),
        );

        for (const result of results) {
          if (result.status === "fulfilled") {
            totalDeleted++;
          } else {
            // Promise rejected - SDK throw after 3 tries
            this.logger.error("S3 orphan delete failed: ", result.reason);
          }
        }
      }

      totalChecked += objects.length;
    } while (continuationToken);

    this.logger.log(
      `S3 orphan cleanup complete: checked ${totalChecked}, deleted ${totalDeleted} orphans in ${((performance.now() - start) / 1000).toFixed(1)}s`,
    );
  }
}
