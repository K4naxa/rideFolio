import { Module } from "@nestjs/common";
import { TimelineController } from "./timeline.controller";
import { TimelineService } from "./timeline.service";
import { PrismaService } from "../prisma/prisma.service";
import { VehiclesModule } from "../vehicles/vehicles.module";
import { TimelineTransformerService } from "./timeline.transformer.service";

@Module({
  // The refill / service / todo modules were imported for their
  // transformers, which the timeline no longer borrows — it projects rows with
  // its own selects. What is left is the vehicle repository it still reads.
  imports: [VehiclesModule],
  controllers: [TimelineController],
  providers: [TimelineService, PrismaService, TimelineTransformerService],
})
export class TimelineModule {}
