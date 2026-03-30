import { Body, Controller, Delete, Get, Param, Post, Put, UploadedFiles, UseInterceptors } from '@nestjs/common';

import { VehiclesService } from 'src/vehicles/vehicles.service';

import { ZodValidationPipe } from 'src/pipes/zod-validation.pipe';
import {
  BasicVehicle,
  CreateVehicleBodySchema,
  CreateVehicleBodySchemaType,
  MAX_IMAGE_SIZE,
  TAccessibleVehicle,
  VehicleDetails,
  VehicleType,
} from '@repo/validation';
import z, { ZodType } from 'zod';
import { AllowAnonymous, Session, UserSession } from '@thallesp/nestjs-better-auth';
import { FileInterceptor } from '@nestjs/platform-express';

@Controller('vehicles')
export class VehiclesController {
  constructor(private vehiclesService: VehiclesService) {}

  @AllowAnonymous()
  @Get('types')
  async getVehicleTypes(): Promise<VehicleType[]> {
    return await this.vehiclesService.getVehicleTypes();
  }

  @Post('')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: {
        fileSize: Number(MAX_IMAGE_SIZE),
      },
    }),
  )
  async createVehicle(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(CreateVehicleBodySchema as ZodType))
    vehicleDto: CreateVehicleBodySchemaType,
    @UploadedFiles() image: Express.Multer.File,
  ) {
    return await this.vehiclesService.create(userSession, vehicleDto, image);
  }

  @Put(':vehicleId')
  async updateVehicle(
    @Session() userSession: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
    @Body(new ZodValidationPipe(CreateVehicleBodySchema as ZodType)) vehicleDTO: CreateVehicleBodySchemaType,
  ) {
    return await this.vehiclesService.update(userSession, vehicleId, vehicleDTO);
  }

  @Delete(':vehicleId')
  async deleteVehicle(
    @Session() userSession: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
  ) {
    console.log('Received request to delete vehicle with ID:', vehicleId);

    return await this.vehiclesService.delete(userSession, vehicleId);
  }

  @Get('by-id/:vehicleId')
  async getVehicleById(
    @Session() userSession: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
  ): Promise<BasicVehicle> {
    return await this.vehiclesService.getVehicleById(userSession, vehicleId);
  }

  @Get('details/:vehicleId')
  async getVehicleDetails(
    @Session() userSession: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
  ): Promise<VehicleDetails> {
    return await this.vehiclesService.getVehicleDetails(userSession, vehicleId);
  }

  @Get('accessible')
  async getAccessibleVehicles(@Session() userSession: UserSession): Promise<TAccessibleVehicle[]> {
    return this.vehiclesService.getAccessibleVehicles(userSession);
  }

  @Get('upcoming-activity')
  async getUpcomingActivity(@Session() userSession: UserSession) {
    return await this.vehiclesService.getUpcomingActivity(userSession);
  }

  @Get('upcoming-activity/:vehicleId')
  async getUpcomingActivityForVehicle(
    @Session() userSession: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
  ) {
    return await this.vehiclesService.getUpcomingActivity(userSession, vehicleId);
  }
}
