import { Module } from "@nestjs/common";
import { LimitsService } from "./limits.service";
import { PrismaService } from "src/prisma/prisma.service";
import { EntitlementModule } from "../entitlement/entitlement.module";

@Module({
  imports: [EntitlementModule],
  providers: [LimitsService, PrismaService],
  exports: [LimitsService],
})
export class LimitsModule {}
