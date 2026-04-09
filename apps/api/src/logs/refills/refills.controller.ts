import { Body, Controller, Delete, Get, Param, Post, Put, Query } from '@nestjs/common';
import {
  ConsumptionChartFilterSchema,
  ConsumptionChartFilterValues,
  ConsumptionChartValue,
  RefillSchema,
  RefillSchemaOutput,
} from '@repo/validation';
import { ZodValidationPipe } from 'src/pipes/zod-validation.pipe';
import z, { ZodType } from 'zod';

import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { RefillsService } from './refills.service';

@Controller('refills')
export class RefillsController {
  constructor(private refillService: RefillsService) {}

  // ** REFILL **
  @Post()
  async createRefill(
    @Session() SessionUser: UserSession,
    @Body(new ZodValidationPipe(RefillSchema as ZodType))
    refillDto: RefillSchemaOutput,
  ) {
    await this.refillService.createRefill(SessionUser, refillDto);
    return { status: 'success' };
  }

  @Put(':refillId')
  async editRefill(
    @Session() SessionUser: UserSession,
    @Param('refillId', new ZodValidationPipe(z.cuid())) refillId: string,
    @Body(new ZodValidationPipe(RefillSchema as ZodType))
    refillDto: RefillSchemaOutput,
  ) {
    await this.refillService.editRefill(SessionUser, refillId, refillDto);
    return { status: 'success' };
  }

  @Delete(':refillId')
  async deleteRefill(
    @Session() SessionUser: UserSession,
    @Param('refillId', new ZodValidationPipe(z.cuid())) refillId: string,
  ) {
    await this.refillService.deleteRefill(SessionUser, refillId);
    return { status: 'success' };
  }

  @Get(':refillId')
  async getRefillById(
    @Session() SessionUser: UserSession,
    @Param('refillId', new ZodValidationPipe(z.cuid())) refillId: string,
  ) {
    return await this.refillService.getRefillById(SessionUser, refillId);
  }

  @Get('chart/:vehicleId')
  async getRefills(
    @Session() SessionUser: UserSession,
    @Param('vehicleId', new ZodValidationPipe(z.cuid())) vehicleId: string,
    @Query(new ZodValidationPipe(ConsumptionChartFilterSchema)) filter: ConsumptionChartFilterValues,
  ): Promise<ConsumptionChartValue[]> {
    return await this.refillService.getRefillsForChart(SessionUser, vehicleId, filter);
  }
}
