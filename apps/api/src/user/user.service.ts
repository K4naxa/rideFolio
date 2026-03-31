import { Injectable } from '@nestjs/common';
import { AppNotFoundException } from 'src/exceptions';
import { FileTransformerService } from 'src/encryption/files/file-transformer.service';
import { PrismaService } from 'src/prisma/prisma.service';
import { CurrencyCode, TBasicProfile, UpdatePreferenceValues } from '@repo/validation';

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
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

}
