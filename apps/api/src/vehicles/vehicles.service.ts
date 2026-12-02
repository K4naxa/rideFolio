import { UnitConversionService } from "src/utils/unit-conversion.service";
import { VehicleTransformerService } from "./vehicleTransformer.service";
import { VehicleRepository } from "./vehicleRepository";
import { Injectable, Logger } from "@nestjs/common";
import { AppBadRequestException, AppNotFoundException } from "src/exceptions";
import {
  Vehicle,
  VehicleCreateBodyInput,
  VehicleUpdateBodyInput,
  VehicleDetails,
  VehicleCategory,
  calculateConsumption,
} from "@repo/validation";
import { PrismaService } from "src/prisma/prisma.service";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { VehicleAccessPrisma } from "../auth/vehicle-access.prisma";
import { FilesService } from "src/media/files/files.service";
import { AuthValidationService } from "../utils/authValidation.service";
import { VehicleStatsService } from "./vehicle.stats.service";
import { UserRepository } from "../user/user.repository.service";

@Injectable()
export class VehiclesService {
  private logger = new Logger(VehiclesService.name);
  constructor(
    private prisma: PrismaService,
    private unitConversion: UnitConversionService,
    private vehicleRepository: VehicleRepository,
    private vehicleTransformer: VehicleTransformerService,
    private filesService: FilesService,
    private readonly authValidation: AuthValidationService,
    private userRepo: UserRepository,
    private readonly vehicleStats: VehicleStatsService,
  ) {}

  // ***       Management       ***

  async create(
    userSession: UserSession,
    vehicleData: VehicleCreateBodyInput,
    image?: Express.Multer.File,
  ): Promise<{ newVehicleId: string }> {
    try {
      // Validate that the vehicle type exists
      await this.validateVehicleType(vehicleData.type);

      // Validate that user can create more vehicles
      await this.authValidation.canCreateVehicle(userSession.user.id);

      const normalizedOdometer = vehicleData.odometer
        ? this.unitConversion.normalizeOdometer(vehicleData.odometer, vehicleData.odometerType)
        : null;

      const { odometer: _odometer, ...formattedVehicleData } = vehicleData;

      let vehicleId: string | undefined;

      await this.filesService.withProfileImage(image, async (tx, linkAsset) => {
        // 1. Create the vehicle
        const vehicle = await tx.vehicle.create({
          data: {
            ...formattedVehicleData,
            ownerId: userSession.user.id,
            initialOdometer: normalizedOdometer,
            odometer: normalizedOdometer,
          },
        });

        // 2. Create the asset and link it back to the vehicle
        const assetId = await linkAsset({
          storageOwnerType: "PLATFORM", // Vehicle image is always platform-paid.
          accessScope: "GROUP_SHARED",
        });
        if (assetId) {
          await tx.vehicle.update({
            where: { id: vehicle.id },
            data: { imageAssetId: assetId },
          });
        }

        vehicleId = vehicle.id;
      });

      if (!vehicleId) {
        Logger.error("Vehicle ID was not assigned after creation");
        throw new Error("Failed to create vehicle");
      }

      return { newVehicleId: vehicleId };
    } catch (error) {
      Logger.error("Error creating vehicle:", error);
      throw AppBadRequestException.unknown();
    }
  }

  async update(
    userSession: UserSession,
    vehicleId: string,
    vehicleData: VehicleUpdateBodyInput,
    image?: Express.Multer.File,
  ) {
    try {
      const { odometer: _odometer, odometerType: _odometerType, type: _type, removeImage, ...updateData } = vehicleData;

      const findOldImageAsset = () =>
        this.prisma.vehicle
          .findUnique({
            where: { id: vehicleId },
            select: { imageAsset: { include: { files: true } } },
          })
          .then((vehicle) => vehicle?.imageAsset);

      if (image) {
        const oldImageAsset = await findOldImageAsset();

        await this.filesService.withProfileImage(image, async (tx, linkAsset) => {
          const assetId = await linkAsset({
            storageOwnerType: "PLATFORM", // Vehicle image is always platform-paid.
            accessScope: "GROUP_SHARED",
          });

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
      } else if (removeImage) {
        const oldImageAsset = await findOldImageAsset();

        // The vehicle update goes first: its ownerId filter is the authorization
        // check, and a non-owner's failed update rolls the asset delete back with it.
        await this.prisma.$transaction(async (tx) => {
          await tx.vehicle.update({
            where: { id: vehicleId, ownerId: userSession.user.id },
            data: { ...updateData, imageAssetId: null },
          });

          if (oldImageAsset) {
            await tx.mediaAsset.delete({ where: { id: oldImageAsset.id } });
          }
        });

        if (oldImageAsset) {
          await this.filesService.deleteS3Files(oldImageAsset.files);
        }
      } else {
        await this.prisma.vehicle.update({
          where: { id: vehicleId, ownerId: userSession.user.id },
          data: {
            ...updateData,
          },
        });
      }
    } catch (error) {
      this.logger.error("Error updating vehicle:", error);
      throw new Error("something went wrong updating a vehicle", {
        cause: error,
      });
    }
  }

  async delete(userSession: UserSession, vehicleId: string) {
    const vehicle = await this.prisma.vehicle.findUnique({
      where: { id: vehicleId, ownerId: userSession.user.id },
      include: { imageAsset: { include: { files: true } } },
    });

    if (!vehicle) throw new AppNotFoundException();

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
      });
    } catch (error) {
      this.logger.error("Something went wrong deleting a vehicle:", error);
      throw new Error("something went wrong deleting a vehicle", {
        cause: error,
      });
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
        ...this.vehicleTransformer.DBInclude_Vehicle(userSession.user.id),
        _count: {
          select: {
            refills: true,
            serviceRecords: true,
            todos: true,
            notes: true,
          },
        },
      },
    });

    if (!vehicle) {
      throw new AppNotFoundException();
    }

    const [vehicleStats, userPreferences] = await Promise.all([
      this.vehicleStats.getVehicleStats(vehicle.id),
      this.userRepo.getUserPreferredUnits(userSession.user.id),
    ]);

    const isHourly = vehicle.odometerType === "HOUR";

    return {
      vehicle: this.vehicleTransformer.toVehicle(vehicle),
      createdAt: vehicle.createdAt.toISOString(),

      lifetimeStats: {
        totalFuelConsumed: this.unitConversion.getVolumeDataByType(
          vehicleStats.totalFuelConsumed,
          userPreferences.volumeUnit,
        ),
        totalCost: vehicleStats.totalCost ?? 0,
        totalTrackedOdometer: this.unitConversion.getOdometerDataByType(
          vehicleStats.totalTrackedUnits,
          vehicle.odometerType,
        ),
        consumption: calculateConsumption(
          {
            validUnits: vehicleStats.totalValidUnits,
            validFuelVolume: vehicleStats.totalValidFuelVolume,
          },
          isHourly ? userPreferences.consumptionUnitCode_hour : userPreferences.consumptionUnitCode_distance,
        ),
      },

      counts: {
        refills: vehicle._count.refills,
        serviceRecords: vehicle._count.serviceRecords,
        todos: vehicle._count.todos,
        notes: vehicle._count.notes,
      },
    };
  }

  // ***       FETCH       ***
  async getVehicleTypes(): Promise<VehicleCategory[]> {
    try {
      return await this.prisma.vehicleType.findMany({
        where: { isActive: true },
        select: {
          code: true,
          nameKey: true,
          icon: true,
        },

        orderBy: { sortOrder: "asc" },
      });
    } catch (error) {
      console.error("Error fetching vehicle types:", error);
      throw AppBadRequestException.formError("Failed to fetch vehicle types.");
    }
  }

  async getVehicles(userSession: UserSession): Promise<Vehicle[]> {
    try {
      // 1. Fetch vehicles with groups where the user is a member or owner
      const rawVehicles = await this.vehicleRepository.findVehicles(userSession.user.id);

      return rawVehicles.map((v) => this.vehicleTransformer.toVehicle(v));
    } catch (error) {
      console.error("Error fetching accessible vehicles:", error);
      throw AppBadRequestException.formError("Failed to fetch vehicles.");
    }
  }

  async getVehicleById(userSession: UserSession, vehicleId: string): Promise<Vehicle> {
    const vehicle = await this.prisma.vehicle.findFirst({
      where: {
        id: vehicleId,
        ...VehicleAccessPrisma.forUser(userSession.user.id),
      },
      include: this.vehicleTransformer.DBInclude_Vehicle(userSession.user.id),
    });

    if (!vehicle) throw new AppNotFoundException();

    return this.vehicleTransformer.toVehicle(vehicle);
  }

  private async validateVehicleType(typeCode: string): Promise<void> {
    const vehicleType = await this.prisma.vehicleType.findUnique({
      where: { code: typeCode, isActive: true },
    });
    if (!vehicleType) {
      throw AppBadRequestException.fieldError("type", "Invalid vehicle type provided");
    }
  }
}
