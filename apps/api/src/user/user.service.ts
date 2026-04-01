import { Injectable, Logger } from '@nestjs/common';
import { AppNotFoundException } from 'src/exceptions';
import { FileTransformerService } from 'src/media/files/file-transformer.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CurrencyCode, TBasicProfile, UpdatePreferenceValues } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { FilesService } from '../media/files/files.service';

@Injectable()
export class UsersService {
  private logger = new Logger(UsersService.name);
  constructor(
    private prisma: PrismaService,
    private readonly files: FilesService,
    private fileTransformer: FileTransformerService,
  ) {}

  // =================================================================
  // ==  GET USER PROFILE DATA ==
  // =================================================================

  async getBasicProfile(id: string): Promise<TBasicProfile> {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        name: true,
        email: true,
        ...this.fileTransformer.DBSelect_UserImage(),
        createdAt: true,
        volumeUnit: true,
        consumptionUnitCode_distance: true,
        consumptionUnitCode_hour: true,
        currency: true,
        plan: {
          select: {
            id: true,
            code: true,
            name: true,
            nameKey: true,
            maxFileStorageBytes: true,
            maxVehicles: true,
            priceCents: true,
          },
        },
        fileStorageBytes: true,
        _count: {
          select: {
            ownedVehicles: true,
          },
        },
      },
    });

    if (!user) {
      // This should never happen
      throw new AppNotFoundException();
    }

    const canUpload = user.plan.maxFileStorageBytes !== BigInt(0);

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      image: this.fileTransformer.resolveUserImage(user),
      usedFileStorageBytes: Number(user.fileStorageBytes),
      usedVehicles: user._count.ownedVehicles,
      createdAt: user.createdAt,
      canUpload: canUpload,
      preferences: {
        volumeUnit: user.volumeUnit,
        consumptionUnitCode_distance: user.consumptionUnitCode_distance,
        consumptionUnitCode_hour: user.consumptionUnitCode_hour,
        currency: user.currency as CurrencyCode,
      },
      subscriptionPlan: {
        id: user.plan.id,
        code: user.plan.code,
        name: user.plan.name,
        nameKey: user.plan.nameKey,
        maxFileStorageBytes: Number(user.plan.maxFileStorageBytes),
        maxVehicles: user.plan.maxVehicles,
        priceCents: user.plan.priceCents,
      },
    };
  }

  async updatePreferences(userId: string, data: UpdatePreferenceValues): Promise<TBasicProfile> {
    await this.prisma.user.update({
      where: { id: userId },
      data: {
        [data.key]: data.value,
      },
    });

    return this.getBasicProfile(userId);
  }

  async updateUserImage(image: Express.Multer.File, userSession: UserSession) {
    try {
      const oldImageAsset = await this.prisma.user
        .findUnique({
          where: { id: userSession.user.id },
          select: {
            imageAsset: {
              select: {
                id: true,
                files: {
                  select: {
                    s3Key: true,
                  },
                },
              },
            },
          },
        })
        .then((user) => user?.imageAsset);

      await this.files.withProfileImage(image, async (tx, linkAsset) => {
        //  Create new asset and link to user image
        const assetId = await linkAsset({
          parentType: 'USER',
          parentId: userSession.user.id,
          accessScope: 'GROUP_SHARED',
        });
        if (!assetId) throw new Error('Failed to link asset to user');

        await tx.user.update({
          where: { id: userSession.user.id },
          data: { imageAssetId: assetId },
        });

        // Clean up old image if exists
        if (oldImageAsset) {
          await tx.mediaAsset.delete({ where: { id: oldImageAsset.id } });
          await this.files.deleteS3Files(oldImageAsset.files);
        }
      });

      return this.getBasicProfile(userSession.user.id);
    } catch (error) {
      this.logger.error(`Failed to update user image`, {
        userId: userSession.user.id,
        mimetype: image.mimetype,
      });
      throw error;
    }
  }

  async deleteUserImage(userSession: UserSession) {
    const user = await this.prisma.user.findUnique({
      where: { id: userSession.user.id },
      select: {
        imageAsset: {
          select: {
            id: true,
            files: {
              select: {
                s3Key: true,
              },
            },
          },
        },
      },
    });

    if (!user) throw new AppNotFoundException();
    if (!user.imageAsset) return;

    const asset = user.imageAsset;

    await this.prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id: userSession.user.id }, data: { imageAssetId: null } });
      await tx.mediaAsset.delete({ where: { id: asset.id } });
    });

    await this.files.deleteS3Files(asset.files);
  }
}
