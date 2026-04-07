import { UnitConversionService } from 'src/utils/unit-conversion.service';
import { VehicleTransformerService } from './vehicleTransformer.service';
import { VehicleRepository } from './vehicleRepository';
import { Injectable, Logger } from '@nestjs/common';
import { AppBadRequestException, AppNotFoundException } from 'src/exceptions';
import {
  BasicVehicle,
  CreateVehicleBodySchemaType,
  TAccessibleVehicle,
  VehicleDetails,
  VehicleType,
} from '@repo/validation';
import { PrismaService } from 'src/prisma/prisma.service';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { LimitsService } from 'src/limits/limits.service';
import { VehicleAccessPrisma } from '../auth/vehicle-access.prisma';
import { FilesService } from 'src/media/files/files.service';
import { Express } from 'express';

@Injectable()
export class VehiclesService {
  private logger = new Logger(VehiclesService.name);
  constructor(
    private prisma: PrismaService,
    private unitConversion: UnitConversionService,
    private vehicleRepository: VehicleRepository,
    private vehicleTransformer: VehicleTransformerService,
    private limitsService: LimitsService,
    private filesService: FilesService,
  ) {}

  // ***       Management       ***

  async create(
    userSession: UserSession,
    vehicleData: CreateVehicleBodySchemaType,
    image?: Express.Multer.File,
  ): Promise<{ newVehicleId: string }> {
    try {
      // Validate that the vehicle type exists
      await this.validateVehicleType(vehicleData.type);

      // Validate that user can create more vehicles
      const byteSize = await this.limitsService.canCreateVehicle(userSession.user.id, vehicleData);

      const odometer_is_distance_type = vehicleData.odometerType !== 'HOUR';
      let formattedDistanceOdometer: number | null = vehicleData.odometer || null;

      const { odometer, ...formattedVehicleData } = vehicleData;
      formattedDistanceOdometer = odometer ? odometer : null;

      if (vehicleData.odometerType === 'MILE') {
        formattedDistanceOdometer = this.unitConversion.milesToKm(vehicleData.odometer);
      }

      let vehicleId: string | undefined;

      await this.filesService.withProfileImage(image, async (tx, linkAsset) => {
        // 1. Create the vehicle
        const vehicle = await tx.vehicle.create({
          data: {
            ...formattedVehicleData,
            ownerId: userSession.user.id,
            sizeBytes: byteSize,
            initialOdometer_km: odometer_is_distance_type ? formattedDistanceOdometer : null,
            odometer_km: odometer_is_distance_type ? formattedDistanceOdometer : null,
            initialOdometer_hour: !odometer_is_distance_type ? formattedDistanceOdometer : null,
            odometer_hour: !odometer_is_distance_type ? formattedDistanceOdometer : null,
          },
        });

        // 2. Create the asset and link it back to the vehicle
        const assetId = await linkAsset({ parentType: 'VEHICLE', parentId: vehicle.id, accessScope: 'GROUP_SHARED' });
        if (assetId) {
          await tx.vehicle.update({ where: { id: vehicle.id }, data: { imageAssetId: assetId } });
        }

        await this.limitsService.incrementDatabaseStorageUsage(tx, userSession.user.id, byteSize);
        vehicleId = vehicle.id;
      });

      if (!vehicleId) {
        Logger.error('Vehicle ID was not assigned after creation');
        throw new Error('Failed to create vehicle');
      }

      return { newVehicleId: vehicleId };
    } catch (error) {
      Logger.error('Error creating vehicle:', error);
      throw AppBadRequestException.unknown();
    }
  }

  async update(
    userSession: UserSession,
    vehicleId: string,
    vehicleData: CreateVehicleBodySchemaType,
    image?: Express.Multer.File,
  ) {
    try {
      await this.validateVehicleType(vehicleData.type);

      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { odometer, odometerType, ...updateData } = vehicleData;
      const oldImageAsset = await this.prisma.vehicle
        .findUnique({
          where: { id: vehicleId },
          select: { imageAsset: { include: { files: true } } },
        })
        .then((vehicle) => vehicle?.imageAsset);

      await this.filesService.withProfileImage(image, async (tx, linkAsset) => {
        const assetId = await linkAsset({ parentType: 'VEHICLE', parentId: vehicleId, accessScope: 'GROUP_SHARED' });

        await tx.vehicle.update({
          where: { id: vehicleId, ownerId: userSession.user.id },
          data: {
            ...updateData,
            imageAssetId: assetId,
          },
        });

        if (oldImageAsset) {
          await tx.mediaAsset.delete({ where: { id: oldImageAsset.id } });
        }
      });

      if (oldImageAsset) {
        await this.filesService.deleteS3Files(oldImageAsset.files);
      }
    } catch (error) {
      this.logger.error('Error updating vehicle:', error);
      throw new Error();
    }
  }

  async delete(userSession: UserSession, vehicleId: string) {
    // TODO: Delete images from storage and update storage usage accordingly

    const [vehicle, refillsSum, maintenancesSum, todosSum, notesSum, shoppingSum] = await Promise.all([
      this.prisma.vehicle.findUnique({
        where: { id: vehicleId, ownerId: userSession.user.id },
        include: { imageAsset: { include: { files: true } } },
      }),
      this.prisma.refill.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.maintenance.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.todo.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.note.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.shoppingListItem.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
    ]);

    if (!vehicle) throw new AppNotFoundException();

    const vehicleBytes = vehicle.sizeBytes;
    const refillsBytes = refillsSum._sum.sizeBytes ?? 0;
    const maintenancesBytes = maintenancesSum._sum.sizeBytes ?? 0;
    const todosBytes = todosSum._sum.sizeBytes ?? 0;
    const notesBytes = notesSum._sum.sizeBytes ?? 0;
    const shoppingListItemsBytes = shoppingSum._sum.sizeBytes ?? 0;

    const totalBytes =
      vehicleBytes + refillsBytes + maintenancesBytes + todosBytes + notesBytes + shoppingListItemsBytes;

    // Delete imageAsset from s3
    const imageAsset = vehicle.imageAsset;

    try {
      await this.prisma.$transaction(async (tx) => {
        // Delete the vehicle
        await tx.vehicle.delete({ where: { id: vehicle.id } });
        // Delete the vehicle image Asset
        if (imageAsset) {
          await tx.mediaAsset.delete({ where: { id: imageAsset.id } });
        }
        // update the user's database storage
        await this.limitsService.decrementDatabaseStorageUsage(tx, userSession.user.id, totalBytes);
      });
    } catch (error) {
      this.logger.error('Something went wrong deleting a vehicle:', error);
      throw new Error();
    }

    if (imageAsset) {
      await this.filesService.deleteS3Files(imageAsset.files);
    }
  }

  async getVehicleDetails(userSession: UserSession, vehicleId: string): Promise<VehicleDetails> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id: vehicleId,
        ...VehicleAccessPrisma.forUser(userSession.user.id),
      },
      include: {
        ...this.vehicleTransformer.DBInclude_BasicVehicle,
        owner: { select: { id: true, name: true } },
        _count: {
          select: {
            refills: true,
            maintenances: true,
            todos: true,
            notes: true,
            shoppingListItems: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new AppNotFoundException();
    }

    const [refillsSum, maintenancesSum, todosSum, notesSum, shoppingSum] = await Promise.all([
      this.prisma.refill.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.maintenance.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.todo.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.note.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
      this.prisma.shoppingListItem.aggregate({ where: { vehicleId }, _sum: { sizeBytes: true } }),
    ]);

    const refillBytes = refillsSum._sum.sizeBytes ?? 0;
    const maintenanceBytes = maintenancesSum._sum.sizeBytes ?? 0;
    const todoBytes = todosSum._sum.sizeBytes ?? 0;
    const noteBytes = notesSum._sum.sizeBytes ?? 0;
    const shoppingBytes = shoppingSum._sum.sizeBytes ?? 0;

    return {
      vehicle: this.vehicleTransformer.toBasicVehicle(vehicle),
      owner: { id: vehicle.owner.id, name: vehicle.owner.name },
      createdAt: vehicle.createdAt.toISOString(),

      lifetimeStats: {
        totalFuelConsumed: vehicle.lifetimeTotalFuelConsumed_L,
        totalCost: vehicle.lifetimeTotalCost,
        totalTrackedDistance: vehicle.lifetimeTotalTrackedUnits_km,
        totalTrackedHours: vehicle.lifetimeTotalTrackedUnits_hour,
      },

      counts: {
        refills: vehicle._count.refills,
        maintenances: vehicle._count.maintenances,
        todos: vehicle._count.todos,
        notes: vehicle._count.notes,
        shoppingItems: vehicle._count.shoppingListItems,
      },

      storage: {
        vehicleBytes: vehicle.sizeBytes,
        refillBytes,
        maintenanceBytes,
        todoBytes,
        noteBytes,
        shoppingBytes,
        totalBytes: vehicle.sizeBytes + refillBytes + maintenanceBytes + todoBytes + noteBytes + shoppingBytes,
      },
    };
  }

  // ***       FETCH       ***
  async getVehicleTypes(): Promise<VehicleType[]> {
    try {
      return await this.prisma.vehicleType.findMany({
        where: { isActive: true },
        select: {
          code: true,
          nameKey: true,
          icon: true,
        },

        orderBy: { sortOrder: 'asc' },
      });
    } catch (error) {
      console.error('Error fetching vehicle types:', error);
      throw AppBadRequestException.formError('Failed to fetch vehicle types.');
    }
  }

  async getAccessibleVehicles(userSession: UserSession): Promise<TAccessibleVehicle[]> {
    try {
      // 1. Fetch vehicles with groups where the user is a member or owner
      const rawVehicles = await this.vehicleRepository.findAccessibleVehicles(userSession.user.id);

      return rawVehicles.map((v) => {
        return this.vehicleTransformer.toAccessibleVehicle(v, userSession.user.id);
      });
    } catch (error) {
      console.error('Error fetching accessible vehicles:', error);
      throw AppBadRequestException.formError('Failed to fetch vehicles.');
    }
  }

  async getVehicleById(userSession: UserSession, vehicleId: string): Promise<BasicVehicle> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id: vehicleId,
        ...VehicleAccessPrisma.forUser(userSession.user.id),
      },
      include: this.vehicleTransformer.DBInclude_BasicVehicleWithGroups(userSession.user.id),
    });

    return this.vehicleTransformer.toBasicVehicle(vehicle!);
  }

  private async validateVehicleType(typeCode: string): Promise<void> {
    const vehicleType = await this.prisma.vehicleType.findUnique({
      where: { code: typeCode, isActive: true },
    });
    if (!vehicleType) {
      throw AppBadRequestException.fieldError('type', 'Invalid vehicle type provided');
    }
  }
}
