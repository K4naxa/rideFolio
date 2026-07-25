import { forwardRef, Module } from "@nestjs/common";
import { TodosController } from "./todos.controller";
import { UnitConversionService } from "src/utils/unit-conversion.service";
import { OdometerService } from "src/utils/odometer.service";
import { PrismaService } from "src/prisma/prisma.service";
import { TodosService } from "src/todos/todos.service";
import { VehiclesModule } from "src/vehicles/vehicles.module";
import { TodoFormatterService } from "src/todos/todoFormatter.service";
import { AuthValidationModule } from "../utils/authValidation.module";

@Module({
  imports: [forwardRef(() => VehiclesModule), AuthValidationModule],
  controllers: [TodosController],
  providers: [
    TodosService,
    UnitConversionService,
    OdometerService,
    PrismaService,
    TodoFormatterService,
  ],
  exports: [TodosService, TodoFormatterService],
})
export class TodosModule {}
