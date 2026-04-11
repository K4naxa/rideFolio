import { Injectable } from '@nestjs/common';
import { AppBadRequestException, AppForbiddenException, AppNotFoundException } from 'src/exceptions';
import { Prisma, VehicleType } from 'prisma/generated/client';
import { ClientMaintenance, MaintenanceCategoryWithParts, MaintenanceInput } from '@repo/validation';
import { UserSession } from '@thallesp/nestjs-better-auth';
import { PrismaService } from 'src/prisma/prisma.service';
import { AuthValidationService } from 'src/utils/authValidation.service';
import { UnitConversionService } from 'src/utils/unit-conversion.service';
import { MaintenancePartTransformer } from 'src/logs/maintenance/maintenance-part.transformer';
import { MaintenanceTransformerService } from 'src/logs/maintenance/maintenance.transformer.service';
import { VehicleAccessPrisma } from '../../auth/vehicle-access.prisma';

@Injectable()
export class MaintenanceService {
  constructor(
    private prisma: PrismaService,
    private authValidation: AuthValidationService,
    private unitConversion: UnitConversionService,
    private partTransformer: MaintenancePartTransformer,
    private maintenanceTransformer: MaintenanceTransformerService,
  ) {}

  async getMaintenanceById(userSession: UserSession, maintenanceId: string): Promise<ClientMaintenance> {
    const maintenance = await this.prisma.maintenance.findUnique({
      where: { id: maintenanceId, ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
      include: this.maintenanceTransformer.DB_ClientMaintenance_include(),
    });

    if (!maintenance) throw new AppForbiddenException();

    return this.maintenanceTransformer.toClientFormat(maintenance);
  }

  async getCategoriesWithParts(vehicleType: VehicleType['code']): Promise<MaintenanceCategoryWithParts[]> {
    const vehicleType_id = await this.prisma.vehicleType.findUnique({
      where: { code: vehicleType },
      select: { id: true },
    });

    if (!vehicleType_id) {
      throw AppBadRequestException.formError(`Vehicle type not found: ${String(vehicleType)}`);
    }

    return this.prisma.maintenanceCategory.findMany({
      where: {
        isActive: true,
        parts: { some: { vehicleTypes: { some: { id: vehicleType_id.id } } } },
      },
      select: {
        id: true,
        code: true,
        name: true,
        sortOrder: true,
        parts: {
          where: {
            isActive: true,
            vehicleTypes: { some: { id: vehicleType_id.id } },
          },
          select: {
            id: true,
            code: true,
            name: true,
            categoryId: true,
            validLocations: {
              where: {
                vehicleTypeId: vehicleType_id.id,
              },
              select: {
                id: true,
                code: true,
                name: true,
              },
            },
          },
          orderBy: { sortOrder: 'asc' },
        },
      },
    });
  }

  async createMaintenance(userSession: UserSession, maintenanceData: MaintenanceInput) {
    const vehicle = await this.authValidation.canCreateRecord(
      userSession.user.id,
      maintenanceData.vehicleId,
      'Maintenance',
    );

    // normalize data
    const isOdometerHourly = vehicle.odometerType === 'HOUR';
    const normalizedOdometer = this.unitConversion.normalizeOdometer(maintenanceData.odometer, vehicle.odometerType);

    await this.prisma.$transaction(async (tx) => {
      const newMaintenance = await tx.maintenance.create({
        data: {
          vehicleId: maintenanceData.vehicleId,
          userId: userSession.user.id,
          date: maintenanceData.date,
          odometer_km: isOdometerHourly ? null : normalizedOdometer,
          odometer_hour: isOdometerHourly ? normalizedOdometer : null,
          title: maintenanceData.title,
          serviceProvider: maintenanceData.serviceProvider,
          costTotal: maintenanceData.totalCost,
          notes: maintenanceData.notes,
        },
      });

      const partsToCreate = this.partTransformer.toDbFormat(newMaintenance.id, maintenanceData.parts);

      // Create MaintenanceParts entries
      await tx.maintenancePart.createMany({
        data: partsToCreate,
      });

      // Update monthly statistics
      if (maintenanceData.totalCost && maintenanceData.totalCost > 0) {
        await this.updateMonthlyStatistics({
          prisma: tx,
          vehicleId: maintenanceData.vehicleId,
          date: maintenanceData.date,
          costTotal: maintenanceData.totalCost,
        });

        // Update vehicle lifetime total cost
        await tx.vehicle.update({
          where: { id: maintenanceData.vehicleId },
          data: { lifetimeTotalCost: { increment: maintenanceData.totalCost } },
        });
      }
    });
  }

  async deleteMaintenance(userSession: UserSession, maintenanceId: string): Promise<void> {
    const maintenance = await this.prisma.maintenance.findUnique({
      where: { id: maintenanceId, ...VehicleAccessPrisma.nestedForUser(userSession.user.id) },
      include: { vehicle: { select: { id: true, ownerId: true } } },
    });

    if (!maintenance) throw new AppNotFoundException();

    await this.prisma.$transaction(async (tx) => {
      await tx.maintenance.delete({ where: { id: maintenanceId } });

      // Reverse monthly statistics
      if (maintenance.costTotal && maintenance.costTotal > 0) {
        await this.updateMonthlyStatistics({
          prisma: tx,
          vehicleId: maintenance.vehicleId,
          date: maintenance.date,
          costTotal: -maintenance.costTotal,
        });

        // Reverse vehicle lifetime total cost
        await tx.vehicle.update({
          where: { id: maintenance.vehicleId },
          data: { lifetimeTotalCost: { decrement: maintenance.costTotal } },
        });
      }
    });
  }

  // TODO: Update maintenance

  // Helpers
  private async updateMonthlyStatistics({
    prisma,
    vehicleId,
    date,
    costTotal,
  }: {
    prisma: Prisma.TransactionClient;
    vehicleId: string;
    date: Date;
    costTotal: number;
  }) {
    const year = date.getFullYear();
    const month = date.getMonth() + 1;

    await prisma.vehicleMonthlyStatistics.upsert({
      where: {
        vehicleId_year_month: { vehicleId, year, month },
      },
      update: {
        totalMaintenanceCost: { increment: costTotal },
      },
      create: {
        vehicleId,
        year,
        month,
        totalMaintenanceCost: costTotal,
      },
    });
  }
}
