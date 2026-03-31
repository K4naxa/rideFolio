import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../../prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { MediaAccessScope, MediaAsset, MediaFile, MediaParentType, Prisma } from 'prisma/generated/client';
import { Readable } from 'stream';
import { AppNotFoundException } from '../../exceptions';
import { S3Service } from '../s3/s3.service';
import { FileTransformerService } from './file-transformer.service';
import { ImageProcessingService } from '../image/image-processing.service';
import { IMAGE_PROCESSING_QUEUE } from '../image/image-processing.constants';
import { EncryptionService } from '../encryption.service';
import { VehicleAccessPrisma } from '../../auth/vehicle-access.prisma';

export type AssetRef = {
  parentType: MediaParentType;
  parentId: string;
  accessScope: MediaAccessScope;
};

export type ImageProcessingJobData = {
  assetId: string;
  originalFileId: string;
  s3Key: string;
  originalName: string;
};

export type FileUploadContext = {
  tx: Prisma.TransactionClient;
};

@Injectable()
export class FilesService {
  logger = new Logger(FilesService.name);
  constructor(
    private readonly prisma: PrismaService,
    private readonly s3: S3Service,
    private readonly transformer: FileTransformerService,
    private readonly imageProcess: ImageProcessingService,
    private readonly encryption: EncryptionService,
    @InjectQueue(IMAGE_PROCESSING_QUEUE) private readonly imageQueue: Queue<ImageProcessingJobData>,
  ) {}

  async getFile(
    fileId: string,
    userSession: UserSession,
  ): Promise<{ stream: Readable; mimeType: string; originalName: string }> {
    const file = await this.prisma.mediaFile.findUnique({
      where: { id: fileId },
      include: { asset: true },
    });

    if (!file || !(await this.hasAccess(file.asset, userSession))) {
      throw new AppNotFoundException();
    }

    let s3Stream: Readable;

    try {
      s3Stream = await this.s3.downloadStream(file.s3Key);
    } catch (error) {
      if (error instanceof Error && error.name === 'NoSuchKey') {
        this.logger.warn(`S3 object missing for file ${fileId} (key: ${file.s3Key})`);
        throw new AppNotFoundException();
      }
      throw error;
    }

    // Decrypt the file buffer
    const decryptStream = this.encryption.getDecryptStream(s3Stream, file);

    return { stream: decryptStream, mimeType: file.mimeType, originalName: file.asset.originalName };
  }

  async uploadFile(file: Express.Multer.File) {
    const assetType = this.transformer.getAssetType(file.mimetype);

    // Encrypt the file buffer
    const { encryptedBlob, ...encryptionData } = this.encryption.encryptBuffer(file.buffer);

    // Upload the file to S3
    const s3Key = await this.s3.upload(encryptedBlob);

    // Get metadata
    let metadata: { width?: number; height?: number } = {};
    if (assetType === 'IMAGE') {
      metadata = await this.imageProcess.getImageMetadata(file.buffer);
    }

    return {
      s3Key,
      originalName: file.originalname,
      mimeType: file.mimetype,
      sizeBytes: file.size,
      ...metadata,
      ...encryptionData,
      assetType,
    };
  }

  /**
   * Uploads a file, creates MediaAsset + MediaFile, and returns the asset ID.
   * Use for profile images where the FK lives on the consumer (Vehicle/User).
   *
   * Caller is responsible for linking the returned assetId and cleaning up
   * any previous asset.
   */
  /**
   * Wraps a single file upload with a Prisma transaction and automatic S3 cleanup.
   * The callback receives `tx` and a `linkAsset` function. Call `linkAsset` with
   * the AssetRef to create the asset and get back its ID for linking.
   *
   * Flow: S3 upload → callback creates entity → linkAsset creates asset → link back
   *
   * Usage:
   *   await this.files.withProfileImage(file, async (tx, linkAsset) => {
   *     const vehicle = await tx.vehicle.create({ data: { ... } });
   *     await linkAsset({ parentType: 'VEHICLE', parentId: vehicle.id, accessScope: 'GROUP_SHARED' });
   *   });
   */
  async withProfileImage(
    file: Express.Multer.File | undefined,
    fn: (tx: Prisma.TransactionClient, linkAsset: (entityRef: AssetRef) => Promise<string | null>) => Promise<void>,
  ): Promise<void> {
    if (!file) {
      await this.prisma.$transaction(async (tx) => {
        await fn(tx, () => Promise.resolve(null));
      });
      return;
    }

    const upload = await this.uploadFile(file);
    const { assetType, s3Key, originalName, mimeType, sizeBytes, width, height, ...encryptionData } = upload;
    const isImage = assetType === 'IMAGE';

    let pendingAsset: ImageProcessingJobData | null = null;

    try {
      await this.prisma.$transaction(async (tx) => {
        const linkAsset = async (entityRef: AssetRef): Promise<string | null> => {
          const asset = await tx.mediaAsset.create({
            data: {
              assetType,
              originalName,
              mimeType,
              sizeBytes,
              processingStatus: isImage ? 'PENDING' : 'READY',
              ...entityRef,
              files: {
                create: {
                  s3Key,
                  mimeType,
                  sizeBytes,
                  variant: 'ORIGINAL',
                  width: width ?? null,
                  height: height ?? null,
                  ...encryptionData,
                },
              },
            },
            include: { files: true },
          });

          if (isImage) {
            pendingAsset = {
              assetId: asset.id,
              originalFileId: asset.files[0].id,
              s3Key,
              originalName,
            };
          }

          return asset.id;
        };

        await fn(tx, linkAsset);
      });
    } catch (error) {
      await this.deleteS3Files([{ s3Key }]);
      throw error;
    }

    if (pendingAsset) {
      await this.enqueueImageProcessing([pendingAsset]);
    }
  }

  /**
   * Wraps file uploads with a Prisma transaction and automatic S3 cleanup.
   * Handles the full lifecycle: S3 upload → DB insert → enqueue image processing.
   *
   * The callback must return the AssetRef so assets know which entity owns them
   * and what access rules apply.
   *
   * Usage:
   *   await this.files.withFileUpload(files, async ({ tx }) => {
   *     const feedback = await tx.feedback.create({ data: { ... } });
   *     return { parentType: 'FEEDBACK', parentId: feedback.id, accessScope: 'ADMIN_ONLY' };
   *   });
   */
  async withFileUpload(files: Express.Multer.File[], fn: (ctx: FileUploadContext) => Promise<AssetRef>): Promise<void> {
    if (!files.length) {
      await this.prisma.$transaction(async (tx) => {
        await fn({ tx });
      });
      return;
    }

    const start = performance.now();

    // Upload all files to S3 in parallel (outside the transaction for speed)
    const uploads = await Promise.all(files.map((file) => this.uploadFile(file)));
    const s3Keys = uploads.map(({ s3Key }) => ({ s3Key }));

    const pendingAssets: ImageProcessingJobData[] = [];

    try {
      await this.prisma.$transaction(async (tx) => {
        const entityRef = await fn({ tx });

        // Create MediaAsset + MediaFile records for each uploaded file
        for (const upload of uploads) {
          const { assetType, s3Key, originalName, mimeType, sizeBytes, width, height, ...encryptionData } = upload;
          const isImage = assetType === 'IMAGE';

          const asset = await tx.mediaAsset.create({
            data: {
              assetType,
              originalName,
              mimeType,
              sizeBytes,
              processingStatus: isImage ? 'PENDING' : 'READY',
              ...entityRef,
              files: {
                create: {
                  s3Key,
                  mimeType,
                  sizeBytes,
                  variant: 'ORIGINAL',
                  width: width ?? null,
                  height: height ?? null,
                  ...encryptionData,
                },
              },
            },
            include: { files: true },
          });

          if (isImage) {
            pendingAssets.push({
              assetId: asset.id,
              originalFileId: asset.files[0].id,
              s3Key,
              originalName,
            });
          }
        }
      });
    } catch (error) {
      await this.deleteS3Files(s3Keys);
      throw error;
    }

    this.logger.log(
      `withFileUpload: ${files.length} file(s) (${pendingAssets.length} images pending) in ${(performance.now() - start).toFixed(0)}ms`,
    );

    if (pendingAssets.length) {
      await this.enqueueImageProcessing(pendingAssets);
    }
  }

  private async enqueueImageProcessing(pendingAssets: ImageProcessingJobData[]) {
    for (const job of pendingAssets) {
      await this.imageQueue.add('process-variants', job, {
        attempts: 3,
        backoff: { type: 'exponential', delay: 5000 },
      });
    }
    this.logger.debug(`Enqueued ${pendingAssets.length} image processing job(s)`);
  }

  /**
   * Background job: download original from S3, generate 3 WebP variants,
   * encrypt and upload them, and update the DB atomically.
   * Called by the BullMQ processor.
   */
  async processAndFinalizeImage(asset: MediaAsset, originalFile: MediaFile) {
    const start = performance.now();

    // Download and decrypt the original
    const encryptedBuffer = await this.s3.downloadBuffer(originalFile.s3Key);
    const originalBuffer = this.encryption.decryptFile(encryptedBuffer, originalFile);

    // Generate 3 WebP variants + blurhash
    const processed = await this.imageProcess.processVariants(originalBuffer, asset.originalName);

    // Encrypt and upload each variant to S3
    const uploadedVariants = await Promise.all(
      processed.variants.map(async ({ buffer, ...variant }) => {
        const { encryptedBlob, ...encryptData } = this.encryption.encryptBuffer(buffer);
        const s3Key = await this.s3.upload(encryptedBlob);
        return { ...variant, s3Key, ...encryptData };
      }),
    );

    try {
      await this.prisma.$transaction([
        // Create variant MediaFile rows under the same asset
        ...uploadedVariants.map((variant) =>
          this.prisma.mediaFile.create({
            data: {
              assetId: asset.id,
              ...variant,
            },
          }),
        ),
        // Mark asset as READY with blurHash
        this.prisma.mediaAsset.update({
          where: { id: asset.id },
          data: { blurHash: processed.blurHash, processingStatus: 'READY' },
        }),
      ]);
    } catch (error) {
      // Transaction rolled back — clean up orphaned S3 objects
      await this.deleteS3Files(uploadedVariants);
      throw error;
    }

    this.logger.log(
      `processAndFinalizeImage "${asset.originalName}" completed in ${(performance.now() - start).toFixed(0)}ms`,
    );
  }

  async deleteS3Files(files: { s3Key: string }[]) {
    const results = await Promise.allSettled(files.map((file) => this.s3.delete(file.s3Key)));
    for (const result of results) {
      if (result.status === 'rejected') {
        this.logger.warn('Failed to delete S3 file', result.reason);
      }
    }
  }

  private async hasAccess(asset: MediaAsset, userSession: UserSession): Promise<boolean> {
    switch (asset.accessScope) {
      case 'ADMIN_ONLY':
        return userSession.user.role === 'admin';
      case 'OWNER_ONLY':
        return this.isOwner(asset.parentType, asset.parentId, userSession.user.id);
      case 'GROUP_SHARED':
        return this.hasParentAccess(asset.parentType, asset.parentId, userSession.user.id);
      default:
        return false;
    }
  }

  private async isOwner(parentType: MediaParentType, parentId: string, userId: string): Promise<boolean> {
    switch (parentType) {
      case 'VEHICLE': {
        const vehicle = await this.prisma.vehicle.findUnique({
          where: { id: parentId, ownerId: userId },
        });
        return !!vehicle;
      }
      case 'USER':
        return parentId === userId;
      case 'FEEDBACK':
        return false;
      default:
        return false;
    }
  }

  private async hasParentAccess(parentType: MediaParentType, parentId: string, userId: string): Promise<boolean> {
    switch (parentType) {
      case 'VEHICLE': {
        const vehicle = await this.prisma.vehicle.findFirst({
          where: { id: parentId, ...VehicleAccessPrisma.forUser(userId) },
        });
        return !!vehicle;
      }
      case 'USER': {
        if (parentId === userId) return true;
        // User is in a group with this person (both must be members or invitees)
        const group = await this.prisma.group.findFirst({
          where: {
            OR: [
              // Both are members
              {
                AND: [{ members: { some: { userId: userId } } }, { members: { some: { userId: parentId } } }],
              },
              // Current user is a member, file owner is invited
              {
                AND: [{ members: { some: { userId: userId } } }, { invites: { some: { receiverId: parentId } } }],
              },
            ],
          },
        });
        return !!group;
      }
      case 'FEEDBACK':
        return false;
      default:
        return false;
    }
  }
}
