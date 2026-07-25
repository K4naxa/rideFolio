import { Module } from "@nestjs/common";
import { EntitlementService } from "./entitlement.service";
import { EntitlementController } from "./entitlement.controller";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [PrismaModule],
  controllers: [EntitlementController],
  providers: [EntitlementService],
  exports: [EntitlementService],
})
export class EntitlementModule {}
