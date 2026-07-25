import { Module } from "@nestjs/common";
import { FeedbackService } from "./feedback.service";
import { PrismaModule } from "src/prisma/prisma.module";
import { FeedbackController } from "./feedback.controller";

@Module({
  imports: [PrismaModule],
  providers: [FeedbackService],
  exports: [FeedbackService],
  controllers: [FeedbackController],
})
export class FeedbackModule {}
