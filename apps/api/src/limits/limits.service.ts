import { ForbiddenException, Injectable, Logger } from '@nestjs/common';
import { CreateVehicleBodySchemaType, MaintenanceInput } from '@repo/validation';
import { Prisma } from 'prisma/generated/client';
import { MaintenancePartTransformer } from 'src/logs/maintenance/maintenance-part.transformer';
import { PrismaService } from 'src/prisma/prisma.service';
import { UnitConversionService } from 'src/utils/unit-conversion.service';
import { EntitlementService } from '../entitlement/entitlement.service';

const CREATION_SYSTEM_OVERHEAD_BUFFER: number = 250; // Estimated overhead per database row in bytes
const STORAGE_SYNC_THRESHOLD_BYTES: number = 250; // Used for high-frequency updates (Notes)

@Injectable()
export class LimitsService {
  private logger = new Logger(LimitsService.name);
  constructor(
    private prisma: PrismaService,
    private unitConversion: UnitConversionService,
    private partTransformer: MaintenancePartTransformer,
    private entitlementService: EntitlementService,
  ) {}

  calculateSizeBytes(data: unknown): number {
    if (data === null || data === undefined) return CREATION_SYSTEM_OVERHEAD_BUFFER;

    return Buffer.byteLength(JSON.stringify(data), 'utf8');
  }

  calculateSizeWithChildrenBytes(parentData: unknown, children: unknown[] = []): number {
    const parentSize = this.calculateSizeBytes(parentData);
    const childrenSize = children.reduce<number>((sum, child) => sum + this.calculateSizeBytes(child), 0);
    return parentSize + childrenSize;
  }

  private async getUserLimits(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        databaseStorageBytes: true,
        maxDatabaseStorageBytes: true,
        fileStorageBytes: true,
        _count: {
          select: {
            ownedVehicles: true,
          },
        },
      },
    });

    if (!user) {
      this.logger.error(`User with ID ${userId} not found`);
      throw new Error(`User not found`);
    }

    const { maxVehicles, maxFileStorageBytes } = await this.entitlementService.getEffectiveLimits(userId);

    return {
      ...user,
      maxVehicles,
      maxFileStorageBytes,
    };
  }

  // LIMIT CHECKING
  private isUnlimited(limit: bigint | number): boolean {
    return BigInt(limit) === BigInt(-1);
  }

  isUpdateExceedingSyncThreshold(oldSizeBytes: number, newSizeBytes: number): boolean {
    return Math.abs(newSizeBytes - oldSizeBytes) > STORAGE_SYNC_THRESHOLD_BYTES;
  }

  // enforcer to check and enforce limits
  // Throws ForbiddenException if limit exceeded
  private async enforceDatabaseLimit(userId: string, storageOwnerId: string, bytesToAdd: number): Promise<void> {
    const isStorageOwner = userId === storageOwnerId;
    const storageOwner = await this.getUserLimits(storageOwnerId);
    const projectedUsage = storageOwner.databaseStorageBytes + BigInt(bytesToAdd);

    if (projectedUsage > storageOwner.maxDatabaseStorageBytes) {
      // TODO: Alert admin for unusual activity

      if (isStorageOwner) {
        // Owner hitting their own limit
        throw new ForbiddenException({
          code: 'DATABASE_LIMIT_EXCEEDED',
          message: `Fair-use storage limit reached. This limit prevents abuse and should rarely be reached in normal use. Please contact support to review your account.`,
          action: 'CONTACT_SUPPORT',
          supportEmail: 'support@ridefolio.com',
        });
      } else {
        // Collaborator hitting owner's limit
        throw new ForbiddenException({
          code: 'OWNER_DATABASE_LIMIT_EXCEEDED',
          message: `Vehicle owner has reached their fair-use storage limit. Please ask the owner to contact support.`,
          action: 'NOTIFY_OWNER',
          ownerAction: 'The owner should contact support@ridefolio.com for assistance.',
        });
      }
    }
  }

  private async enforceFileStorageLimit(userId: string, storageOwnerId: string, bytesToAdd: number): Promise<void> {
    const isStorageOwner = userId === storageOwnerId;
    const storageOwner = await this.getUserLimits(storageOwnerId);

    const projectedUsage = storageOwner.fileStorageBytes + BigInt(bytesToAdd);
    if (projectedUsage > storageOwner.maxFileStorageBytes) {
      if (isStorageOwner) {
        // Owner hitting their own limit
        throw new ForbiddenException({
          code: 'STORAGE_LIMIT_EXCEEDED',
          message: `Storage limit reached. Please upgrade your plan.`,
          action: 'SUBSCRIBE',
        });
      } else {
        // Collaborator hitting owner's limit
        throw new ForbiddenException({
          code: 'OWNER_STORAGE_LIMIT_EXCEEDED',
          message: `Vehicle owner has reached storage limit.`,
          action: 'NOTIFY_OWNER',
        });
      }
    }
  }

  private async enforceVehicleLimit(userId: string): Promise<void> {
    const user = await this.getUserLimits(userId);
    const userVehicleCount = user._count.ownedVehicles;
    if (this.isUnlimited(user.maxVehicles)) return;

    if (userVehicleCount >= user.maxVehicles) {
      throw new ForbiddenException({
        code: 'VEHICLE_LIMIT_EXCEEDED',
        message: `Vehicle limit reached (${userVehicleCount}/${user.maxVehicles}). Please upgrade your plan.`,
      });
    }
  }

  // COMBINED VALIDATORS
  async canCreateVehicle(userId: string, data: CreateVehicleBodySchemaType): Promise<number> {
    const sizeBytes = this.calculateSizeBytes(data) + CREATION_SYSTEM_OVERHEAD_BUFFER;

    await this.enforceVehicleLimit(userId);
    await this.enforceDatabaseLimit(userId, userId, sizeBytes);

    return sizeBytes;
  }

  async canCreateMaintenance(userId: string, storageOwnerId: string, data: MaintenanceInput): Promise<number> {
    const { parts, ...maintenanceData } = data;

    // Estimate size including parts
    const partsDbFormat = this.partTransformer.toDbFormat('temp-id', parts); // 'temp-id' since we only need size

    const sizeBytes =
      this.calculateSizeWithChildrenBytes(maintenanceData, partsDbFormat) + CREATION_SYSTEM_OVERHEAD_BUFFER;
    await this.enforceDatabaseLimit(userId, storageOwnerId, sizeBytes);
    return sizeBytes;
  }

  async canCreateLog(userId: string, storageOwnerId: string, data: unknown): Promise<number> {
    const sizeBytes = this.calculateSizeBytes(data) + CREATION_SYSTEM_OVERHEAD_BUFFER;
    await this.enforceDatabaseLimit(userId, storageOwnerId, sizeBytes);
    return sizeBytes;
  }

  // Throws ForbiddenException if limit exceeded
  async canUpdateLog(userId: string, storageOwnerId: string, oldSizeBytes: number, data: unknown): Promise<number> {
    const newSize = this.calculateSizeBytes(data);
    const delta = newSize - oldSizeBytes;
    // Enforce only if size is increasing
    if (delta > 0) await this.enforceDatabaseLimit(userId, storageOwnerId, delta);
    return newSize;
  }

  // STORAGE USAGE UPDATES
  async incrementDatabaseStorageUsage(
    tx: Prisma.TransactionClient,
    storageOwnerId: string,
    bytesToAdd: number,
  ): Promise<void> {
    await tx.user.update({
      where: { id: storageOwnerId },
      data: {
        databaseStorageBytes: { increment: BigInt(bytesToAdd) },
      },
    });
  }

  async decrementDatabaseStorageUsage(
    tx: Prisma.TransactionClient,
    storageOwnerId: string | null | undefined,
    bytesToSubtract: number,
  ): Promise<void> {
    if (!storageOwnerId) return;
    await tx.user.update({
      where: { id: storageOwnerId },
      data: {
        databaseStorageBytes: { decrement: BigInt(bytesToSubtract) },
      },
    });
  }

  // Checking if sync is needed based on threshold
  shouldSyncStorage(oldSizeBytes: number, newSizeBytes: number): boolean {
    return Math.abs(newSizeBytes - oldSizeBytes) >= STORAGE_SYNC_THRESHOLD_BYTES;
  }

  syncDatabaseStorageUsage = async (
    tx: Prisma.TransactionClient,
    storageOwnerId: string,
    oldsizeBytes: number,
    newSizeBytes: number,
  ): Promise<void> => {
    const delta = newSizeBytes - oldsizeBytes;
    if (delta === 0) return; // No change

    await tx.user.update({
      where: { id: storageOwnerId },
      data: {
        storageUsageBytes: delta > 0 ? { increment: BigInt(delta) } : { decrement: BigInt(-delta) },
      },
    });
  };
}
