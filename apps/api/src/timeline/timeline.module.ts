import { Module } from "@nestjs/common";
import { TimelineController } from "./timeline.controller";
import { TimelineService } from "./timeline.service";
import { PrismaService } from "../prisma/prisma.service";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { UsersModule } from "src/user/user.module";
import { UnitConversionService } from "../utils/unit-conversion.service";
import { TimelineTransformerService } from "./timelineTransformer.service";

@Module({
  // The refill / maintenance / todo modules were imported for their
  // transformers, which the timeline no longer borrows — it projects rows with
  // its own selects. What is left is the two repositories it still reads.
  imports: [VehiclesModule, UsersModule],
  controllers: [TimelineController],
  providers: [
    TimelineService,
    PrismaService,
    UnitConversionService,
    TimelineTransformerService,
  ],
})
export class TimelineModule {}
