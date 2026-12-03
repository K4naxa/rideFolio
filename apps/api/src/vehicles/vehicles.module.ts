import { forwardRef, Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { VehiclesService } from "src/vehicles/vehicles.service";
import { VehiclesController } from "src/vehicles/vehicles.controller";
import { VehicleTransformerService } from "src/vehicles/vehicleTransformer.service";
import { TodosModule } from "src/todos/todos.module";
import { VehicleRepository } from "src/vehicles/vehicleRepository";
import { AuthValidationModule } from "../utils/authValidation.module";
import { VehicleStatsService } from "./vehicle.stats.service";

@Module({
  imports: [PrismaModule, forwardRef(() => TodosModule), AuthValidationModule],
  providers: [VehiclesService, VehicleRepository, VehicleTransformerService, VehicleStatsService],

  exports: [VehiclesService, VehicleRepository, VehicleTransformerService],
  controllers: [VehiclesController],
})
export class VehiclesModule {}
