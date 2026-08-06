import { Module } from "@nestjs/common";
import { TimelineController } from "./timeline.controller";
import { TimelineService } from "./timeline.service";
import { PrismaService } from "../prisma/prisma.service";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { LogsModule } from "../logs/logs.module";
import { TodosModule } from "../todos/todos.module";
import { AuthValidationModule } from "../utils/authValidation.module";
import { RefillsModule } from "../refill/refills.module";
import { UsersModule } from "src/user/user.module";

@Module({
  imports: [
    VehiclesModule,
    LogsModule,
    RefillsModule,
    TodosModule,
    AuthValidationModule,
    UsersModule,
  ],
  controllers: [TimelineController],
  providers: [TimelineService, PrismaService],
})
export class TimelineModule {}
