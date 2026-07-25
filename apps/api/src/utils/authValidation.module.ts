import { Module } from "@nestjs/common";
import { AuthValidationService } from "./authValidation.service";
import { LimitsModule } from "../limits/limits.module";
import { PrismaModule } from "../prisma/prisma.module";

@Module({
  imports: [LimitsModule, PrismaModule],
  providers: [AuthValidationService],
  exports: [AuthValidationService],
})
export class AuthValidationModule {}
