import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from "@nestjs/common";
import { ConsumptionChartFilterSchema, RefillSchema } from "@repo/validation";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import z from "zod";

import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { RefillsService } from "./refills.service";
import type { RefillSchemaOutput } from "@repo/validation";
import type { ConsumptionChartFilterValues } from "@repo/validation";
import type { ConsumptionChartValue } from "@repo/validation";

@Controller("refills")
export class RefillsController {
  constructor(private refillService: RefillsService) {}

  @Post()
  async createRefill(
    @Session() SessionUser: UserSession,
    @Body(new ZodValidationPipe(RefillSchema))
    refillDto: RefillSchemaOutput,
  ) {
    return await this.refillService.createRefill(SessionUser, refillDto);
  }

  @Put(":refillId")
  async editRefill(
    @Session() SessionUser: UserSession,
    @Param("refillId", new ZodValidationPipe(z.cuid2())) refillId: string,
    @Body(new ZodValidationPipe(RefillSchema))
    refillDto: RefillSchemaOutput,
  ) {
    return await this.refillService.editRefill(
      SessionUser,
      refillId,
      refillDto,
    );
  }

  @Delete(":refillId")
  async deleteRefill(
    @Session() SessionUser: UserSession,
    @Param("refillId", new ZodValidationPipe(z.cuid2())) refillId: string,
  ) {
    await this.refillService.deleteRefill(SessionUser, refillId);
    return { status: "success" };
  }

  @Get(":refillId")
  async getRefillById(
    @Session() SessionUser: UserSession,
    @Param("refillId", new ZodValidationPipe(z.cuid2())) refillId: string,
  ) {
    return await this.refillService.getRefillById(SessionUser, refillId);
  }

  @Get("chart/:vehicleId")
  async getRefills(
    @Session() SessionUser: UserSession,
    @Param("vehicleId", new ZodValidationPipe(z.cuid2())) vehicleId: string,
    @Query(new ZodValidationPipe(ConsumptionChartFilterSchema))
    filter: ConsumptionChartFilterValues,
  ): Promise<ConsumptionChartValue[]> {
    return await this.refillService.getRefillsForChart(
      SessionUser,
      vehicleId,
      filter,
    );
  }
}
