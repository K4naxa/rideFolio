import { forwardRef, Module } from "@nestjs/common";
import { LogsController } from "./logs.controller";
import { LogsService } from "./logs.service";
import { PrismaModule } from "src/prisma/prisma.module";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { MaintenanceService } from "./maintenance/maintenance.service";
import { LimitsModule } from "src/limits/limits.module";
import { MaintenancePartTransformer } from "src/logs/maintenance/maintenance-part.transformer";
import { MaintenanceTransformerService } from "./maintenance/maintenance.transformer.service";
import { VehiclesModule } from "../vehicles/vehicles.module";

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => LimitsModule),
    forwardRef(() => VehiclesModule),
  ],
  exports: [
    LogsService,
    MaintenancePartTransformer,
    MaintenanceTransformerService,
  ],
  controllers: [LogsController],
  providers: [
    LogsService,
    UnitConversionService,
    AuthValidationService,
    MaintenanceService,
    MaintenancePartTransformer,
    MaintenanceTransformerService,
  ],
})
export class LogsModule {}
