import { forwardRef, Module } from "@nestjs/common";
import { PrismaModule } from "../prisma/prisma.module";
import { LimitsModule } from "../limits/limits.module";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { RefillsService } from "./refills.service";
import { RefillsTransformerService } from "./refills.transformer.service";
import { AuthValidationService } from "../utils/authValidation.service";
import { RefillsController } from "./refills.controller";
import { RefillsRepository } from "./refills.repository.service";

@Module({
  imports: [PrismaModule, forwardRef(() => LimitsModule), forwardRef(() => VehiclesModule)],
  exports: [RefillsService, RefillsTransformerService],
  providers: [AuthValidationService, RefillsService, RefillsTransformerService, RefillsRepository],
  controllers: [RefillsController],
})
export class RefillsModule {}
