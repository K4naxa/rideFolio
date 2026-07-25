import { forwardRef, Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { VehiclesService } from "src/vehicles/vehicles.service";
import { VehiclesController } from "src/vehicles/vehicles.controller";
import { VehicleTransformerService } from "src/vehicles/vehicleTransformer.service";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { TodosModule } from "src/todos/todos.module";
import { VehicleRepository } from "src/vehicles/vehicleRepository";
import { OdometerService } from "src/utils/odometer.service";
import { AuthValidationModule } from "../utils/authValidation.module";
import { VehicleStatsService } from "./vehicle.stats.service";
import { UsersModule } from "src/user/user.module";

@Module({
  imports: [
    PrismaModule,
    forwardRef(() => TodosModule),
    AuthValidationModule,
    UsersModule,
  ],
  providers: [
    VehiclesService,
    VehicleRepository,
    VehicleTransformerService,
    OdometerService,
    UnitConversionService,
    VehicleStatsService,
  ],

  exports: [VehiclesService, VehicleRepository, VehicleTransformerService],
  controllers: [VehiclesController],
})
export class VehiclesModule {}
