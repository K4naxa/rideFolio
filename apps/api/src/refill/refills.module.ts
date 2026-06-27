import { forwardRef, Module } from '@nestjs/common';
import { PrismaModule } from '../prisma/prisma.module';
import { LimitsModule } from '../limits/limits.module';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { RefillsService } from './refills.service';
import { RefillsTransformerService } from './refills.transformer.service';
import { RefillsConsumptionService } from './refills.consumption.service';
import { RefillsValidationService } from './refills.validation.service';
import { UnitConversionService } from '../utils/unit-conversion.service';
import { AuthValidationService } from '../utils/authValidation.service';
import { OdometerService } from '../utils/odometer.service';
import { RefillsController } from './refills.controller';

@Module({
  imports: [PrismaModule, forwardRef(() => LimitsModule), forwardRef(() => VehiclesModule)],
  exports: [RefillsService, RefillsTransformerService, RefillsConsumptionService, RefillsValidationService],
  providers: [
    UnitConversionService,
    AuthValidationService,
    OdometerService,
    RefillsService,
    RefillsTransformerService,
    RefillsConsumptionService,
    RefillsValidationService,
  ],
  controllers: [RefillsController],
})
export class RefillsModule {}
