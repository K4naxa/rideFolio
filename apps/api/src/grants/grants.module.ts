import { Module } from "@nestjs/common";
import { GrantsService } from "./grants.service";
import { GrantsController } from "./grants.controller";
import { PrismaModule } from "../prisma/prisma.module";
import { GrantsTransformerService } from "./grants.transformer.service";

@Module({
  imports: [PrismaModule],
  controllers: [GrantsController],
  providers: [GrantsService, GrantsTransformerService],
  exports: [GrantsService],
})
export class GrantsModule {}
