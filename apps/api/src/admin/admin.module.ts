import { Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { AdminUsersController } from "./users/admin-users.controller";
import { AdminUsersService } from "./users/admin-users.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { EntitlementModule } from "src/entitlement/entitlement.module";
import { GrantsModule } from "src/grants/grants.module";

@Module({
  imports: [PrismaModule, EntitlementModule, GrantsModule],
  controllers: [AdminUsersController],
  providers: [AdminUsersService, FileTransformerService],
})
export class AdminModule {}
