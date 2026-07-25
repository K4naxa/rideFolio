import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";

import { VehiclesService } from "src/vehicles/vehicles.service";

import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import type {
  BasicVehicle,
  CreateVehicleBodySchemaType,
  TAccessibleVehicle,
  VehicleDetails,
  VehicleType,
} from "@repo/validation";
import { CreateVehicleBodySchema, MAX_IMAGE_SIZE } from "@repo/validation";
import z from "zod";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { FileInterceptor } from "@nestjs/platform-express";
import { FileValidationPipe } from "../pipes/file-validation.pipe";

@Controller("vehicles")
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @Get("types")
  async getVehicleTypes(): Promise<VehicleType[]> {
    return await this.vehiclesService.getVehicleTypes();
  }

  @Post("")
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: MAX_IMAGE_SIZE },
    }),
  )
  async createVehicle(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(CreateVehicleBodySchema))
    vehicleDto: CreateVehicleBodySchemaType,
    @UploadedFile(new FileValidationPipe("images")) image?: Express.Multer.File,
  ) {
    return await this.vehiclesService.create(userSession, vehicleDto, image);
  }

  @Put(":vehicleId")
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: MAX_IMAGE_SIZE, files: 1 },
    }),
  )
  async updateVehicle(
    @Session() userSession: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
    @Body(new ZodValidationPipe(CreateVehicleBodySchema))
    vehicleDTO: CreateVehicleBodySchemaType,
    @UploadedFile(new FileValidationPipe("images")) image?: Express.Multer.File,
  ) {
    return await this.vehiclesService.update(
      userSession,
      vehicleId,
      vehicleDTO,
      image,
    );
  }

  @Delete(":vehicleId")
  async deleteVehicle(
    @Session() userSession: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
  ) {
    console.log("Received request to delete vehicle with ID:", vehicleId);

    return await this.vehiclesService.delete(userSession, vehicleId);
  }

  @Get("by-id/:vehicleId")
  async getVehicleById(
    @Session() userSession: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
  ): Promise<BasicVehicle> {
    return await this.vehiclesService.getVehicleById(userSession, vehicleId);
  }

  @Get("details/:vehicleId")
  async getVehicleDetails(
    @Session() userSession: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
  ): Promise<VehicleDetails> {
    return await this.vehiclesService.getVehicleDetails(userSession, vehicleId);
  }

  @Get("accessible")
  async getAccessibleVehicles(
    @Session() userSession: UserSession,
  ): Promise<TAccessibleVehicle[]> {
    return this.vehiclesService.getAccessibleVehicles(userSession);
  }
}
