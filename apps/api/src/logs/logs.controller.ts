import { Body, Controller, Delete, Get, Param, Post } from "@nestjs/common";
import {
  MaintenanceCategoryWithParts,
  type MaintenanceInput,
  maintenanceSchema,
} from "@repo/validation";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import z from "zod";

import { MaintenanceService } from "src/logs/maintenance/maintenance.service";
import {
  AllowAnonymous,
  Session,
  type UserSession,
} from "@thallesp/nestjs-better-auth";
import type { Prisma } from "prisma/generated/client";

@Controller("logs")
export class LogsController {
  constructor(private maintenanceService: MaintenanceService) {}

  // ** MAINTENANCE **
  @AllowAnonymous() // Allow anonymous access
  @Get("maintenance/categories/:vehicleTypeCode")
  async getCategoriesAndParts(
    @Param("vehicleTypeCode", new ZodValidationPipe(z.string().min(1)))
    vehicleType: Prisma.VehicleTypeModel["code"],
  ): Promise<MaintenanceCategoryWithParts[]> {
    return await this.maintenanceService.getCategoriesWithParts(vehicleType);
  }

  @Get("maintenance/:maintenanceId")
  async getMaintenanceById(
    @Session() SessionUser: UserSession,
    @Param("maintenanceId", new ZodValidationPipe(z.cuid2()))
    maintenanceId: string,
  ) {
    return await this.maintenanceService.getMaintenanceById(
      SessionUser,
      maintenanceId,
    );
  }

  @Delete("maintenance/:maintenanceId")
  async deleteMaintenance(
    @Session() SessionUser: UserSession,
    @Param("maintenanceId", new ZodValidationPipe(z.cuid2()))
    maintenanceId: string,
  ) {
    await this.maintenanceService.deleteMaintenance(SessionUser, maintenanceId);
    return { status: "success" };
  }

  @Post("maintenance")
  async createMaintenance(
    @Session() SessionUser: UserSession,
    @Body(new ZodValidationPipe(maintenanceSchema))
    maintenanceDto: MaintenanceInput,
  ) {
    await this.maintenanceService.createMaintenance(
      SessionUser,
      maintenanceDto,
    );
    return { status: "success" };
  }
}
