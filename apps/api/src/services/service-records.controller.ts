import { Body, Controller, Delete, Get, Param, Post, Put } from "@nestjs/common";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { ServiceRecordServices } from "./service-records.service";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import z from "zod";
import { type ServiceBodyCreate, serviceBodySchema } from "@repo/validation";

@Controller("services")
export class ServicesController {
  constructor(private serviceRecordServices: ServiceRecordServices) {}

  @Get(":serviceRecordId") async getServiceRecordById(
    @Session() userSession: UserSession,
    @Param("serviceRecordId", new ZodValidationPipe(z.cuid2()))
    serviceRecordId: string,
  ) {
    return await this.serviceRecordServices.getServiceRecordById(userSession, serviceRecordId);
  }

  @Post()
  async createServiceRecord(
    @Session() SessionUser: UserSession,
    @Body(new ZodValidationPipe(serviceBodySchema))
    serviceRecordDto: ServiceBodyCreate,
  ) {
    await this.serviceRecordServices.createServiceRecord(SessionUser, serviceRecordDto);
    return { status: "success" };
  }

  @Put(":serviceRecordId")
  async updateServiceRecord(
    @Session() SessionUser: UserSession,
    @Param("serviceRecordId", new ZodValidationPipe(z.cuid2()))
    serviceRecordId: string,
    @Body(new ZodValidationPipe(serviceBodySchema))
    serviceRecordDto: ServiceBodyCreate,
  ) {
    await this.serviceRecordServices.updateServiceRecord(SessionUser, serviceRecordId, serviceRecordDto);
    return { status: "success" };
  }

  @Delete(":serviceRecordId")
  async deleteServiceRecord(
    @Session() SessionUser: UserSession,
    @Param("serviceRecordId", new ZodValidationPipe(z.cuid2()))
    serviceRecordId: string,
  ) {
    await this.serviceRecordServices.deleteServiceRecord(SessionUser, serviceRecordId);
    return { status: "success" };
  }
}
