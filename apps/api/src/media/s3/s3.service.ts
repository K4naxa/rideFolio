import {
  Injectable,
  Logger,
  OnModuleInit,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Readable } from "stream";

@Injectable()
export class S3Service implements OnModuleInit {
  private readonly logger = new Logger(S3Service.name);
  private client?: S3Client;
  private bucket?: string;

  constructor(private readonly config: ConfigService) {}

  /**
   * Returns the initialized client and bucket, narrowed to non-optional.
   * Call this at the top of every method that touches S3 so a missing
   * configuration fails loudly and predictably instead of crashing on
   * an `undefined` client deep inside the AWS SDK.
   */
  private ready(): { client: S3Client; bucket: string } {
    if (!this.client || !this.bucket) {
      this.logger.error("S3 is not configured, services are unavailable");
      throw new ServiceUnavailableException(
        "Something went wrong with media handling",
      );
    }
    return { client: this.client, bucket: this.bucket };
  }

  async onModuleInit() {
    const endpoint = this.config.get<string>("S3_ENDPOINT");
    const region = this.config.get<string>("S3_REGION");
    const bucket = this.config.get<string>("S3_BUCKET");
    const accessKeyId = this.config.get<string>("S3_ACCESS_KEY_ID");
    const secretAccessKey = this.config.get<string>("S3_SECRET_ACCESS_KEY");

    if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey) {
      this.logger.warn(
        "S3 is not configured — file uploads will fail." +
          " Set S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY.",
      );
      return;
    }

    const client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true, // Required for Hetzner S3-compatible storage
    });

    try {
      await client.send(new HeadBucketCommand({ Bucket: bucket }));
      this.logger.log(`S3 connected: ${endpoint} / ${bucket}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(
        `S3 connection check failed for bucket "${bucket}": ${message}`,
      );
      throw error;
    }

    // Only publish to the instance once the connection check passes.
    this.client = client;
    this.bucket = bucket;
  }

  async upload(buffer: Buffer): Promise<string> {
    const { client, bucket } = this.ready();
    const s3Key = crypto.randomUUID();

    await client.send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: s3Key,
        Body: buffer,
        ContentType: "application/octet-stream", // encrypted blobs are opaque
        ChecksumAlgorithm: "SHA256", // S3-side integrity check on upload
        Metadata: {
          // version of your encryption scheme, so you can migrate later
          "x-ridefolio-enc-version": "1",
        },
      }),
    );

    return s3Key;
  }

  async downloadBuffer(key: string): Promise<Buffer> {
    const { client, bucket } = this.ready();
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`S3 returned empty body for key: ${key}`);
    }

    return Buffer.from(await response.Body.transformToByteArray());
  }

  async downloadStream(key: string): Promise<Readable> {
    const { client, bucket } = this.ready();
    const response = await client.send(
      new GetObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`S3 returned empty body for key: ${key}`);
    }

    return response.Body as Readable;
  }

  async delete(key: string): Promise<void> {
    const { client, bucket } = this.ready();
    await client.send(
      new DeleteObjectCommand({
        Bucket: bucket,
        Key: key,
      }),
    );
  }

  /**
   * Lists objects in the bucket under the configured prefix.
   * Returns one page (up to 1000 keys) per call.
   * Pass `continuationToken` from the previous result to get the next page.
   */
  async listObjects(continuationToken?: string) {
    const { client, bucket } = this.ready();
    const response = await client.send(
      new ListObjectsV2Command({
        Bucket: bucket,
        ContinuationToken: continuationToken,
      }),
    );

    return {
      objects: (response.Contents ?? []).map((obj) => ({
        key: obj.Key!,
        lastModified: obj.LastModified!,
      })),
      nextToken: response.IsTruncated
        ? response.NextContinuationToken
        : undefined,
    };
  }
}
