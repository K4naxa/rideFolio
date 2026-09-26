import { forwardRef, Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { AuthValidationService } from "src/utils/authValidation.service";
import { LimitsModule } from "src/limits/limits.module";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { ServiceRecordServices } from "./service-records.service";
import { ServiceItemTransformer } from "./service-parts.transformer.service";
import { ServiceRecordTransformer } from "./service-records.transformer.service";
import { ServicesController } from "./service-records.controller";
import { ServiceItemController } from "./service-parts.controller";
import { ServiceItemService } from "./service-parts.service";

@Module({
  imports: [PrismaModule, forwardRef(() => LimitsModule), forwardRef(() => VehiclesModule)],
  exports: [ServiceRecordServices, ServiceItemTransformer, ServiceRecordTransformer],
  controllers: [ServicesController, ServiceItemController],
  providers: [
    ServiceItemService,
    ServiceRecordServices,
    ServiceItemTransformer,
    ServiceRecordTransformer,
    UnitConversionService,
    AuthValidationService,
  ],
})
export class ServicesModule {}
