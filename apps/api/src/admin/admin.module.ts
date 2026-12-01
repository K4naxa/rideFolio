import { Module } from "@nestjs/common";
import { PrismaModule } from "src/prisma/prisma.module";
import { AdminUsersController } from "./users/admin-users.controller";
import { AdminUsersService } from "./users/admin-users.service";
import { AdminFeedbackController } from "./feedback/admin-feedback.controller";
import { AdminFeedbackService } from "./feedback/admin-feedback.service";
import { FileTransformerService } from "src/media/files/file-transformer.service";
import { EntitlementModule } from "src/entitlement/entitlement.module";
import { GrantsModule } from "src/grants/grants.module";

@Module({
  imports: [PrismaModule, EntitlementModule, GrantsModule],
  controllers: [AdminUsersController, AdminFeedbackController],
  providers: [AdminUsersService, AdminFeedbackService, FileTransformerService],
})
export class AdminModule {}
