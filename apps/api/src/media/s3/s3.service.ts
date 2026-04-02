import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  DeleteObjectCommand,
  GetObjectCommand,
  HeadBucketCommand,
  ListObjectsV2Command,
  PutObjectCommand,
  S3Client,
} from '@aws-sdk/client-s3';
import { Readable } from 'stream';

@Injectable()
export class S3Service implements OnModuleInit {
  private readonly logger = new Logger(S3Service.name);
  private client: S3Client;
  private bucket: string;
  private s3Prefix: string;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const endpoint = this.config.get<string>('S3_ENDPOINT');
    const region = this.config.get<string>('S3_REGION');
    const bucket = this.config.get<string>('S3_BUCKET');
    const accessKeyId = this.config.get<string>('S3_ACCESS_KEY_ID');
    const secretAccessKey = this.config.get<string>('S3_SECRET_ACCESS_KEY');
    const prefix = this.config.get<string>('S3_PREFIX');

    if (!endpoint || !region || !bucket || !accessKeyId || !secretAccessKey || !prefix) {
      this.logger.warn(
        'S3 is not configured — file uploads will fail.' +
          ' Set S3_ENDPOINT, S3_REGION, S3_BUCKET, S3_PREFIX, S3_ACCESS_KEY_ID, and S3_SECRET_ACCESS_KEY.',
      );
      return;
    }

    this.bucket = bucket;

    this.client = new S3Client({
      endpoint,
      region,
      credentials: { accessKeyId, secretAccessKey },
      forcePathStyle: true, // Required for Hetzner S3-compatible storage
    });

    this.s3Prefix = prefix;

    try {
      await this.client.send(new HeadBucketCommand({ Bucket: this.bucket }));
      this.logger.log(`S3 connected: ${endpoint} / ${this.bucket}`);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`S3 connection check failed for bucket "${this.bucket}": ${message}`);
      throw error;
    }
  }

  async upload(buffer: Buffer): Promise<string> {
    const s3Key = this.s3Prefix + '/userFiles/' + crypto.randomUUID();

    await this.client.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: s3Key,
        Body: buffer,
      }),
    );

    return s3Key;
  }

  async downloadBuffer(key: string): Promise<Buffer> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`S3 returned empty body for key: ${key}`);
    }

    return Buffer.from(await response.Body.transformToByteArray());
  }

  async downloadStream(key: string): Promise<Readable> {
    const response = await this.client.send(
      new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      }),
    );

    if (!response.Body) {
      throw new Error(`S3 returned empty body for key: ${key}`);
    }

    return response.Body as Readable;
  }

  async delete(key: string): Promise<void> {
    await this.client.send(
      new DeleteObjectCommand({
        Bucket: this.bucket,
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
    const response = await this.client.send(
      new ListObjectsV2Command({
        Bucket: this.bucket,
        Prefix: this.s3Prefix,
        ContinuationToken: continuationToken,
      }),
    );

    return {
      objects: (response.Contents ?? []).map((obj) => ({
        key: obj.Key!,
        lastModified: obj.LastModified!,
      })),
      nextToken: response.IsTruncated ? response.NextContinuationToken : undefined,
    };
  }
}
