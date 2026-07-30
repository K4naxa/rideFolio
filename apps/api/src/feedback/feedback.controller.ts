import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  UploadedFiles,
  UseInterceptors,
} from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import {
  createFeedbackBodySchema,
  type FeedbackBodyInput,
  MAX_FEEDBACK_FILE_SIZE,
  MAX_FEEDBACK_FILES,
} from "@repo/validation";
import { Roles, Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { FeedbackService } from "src/feedback/feedback.service";
import { cuid2 } from "zod";
import { FileValidationPipe } from "../pipes/file-validation.pipe";
import { Prisma } from "prisma/generated/client";

@Controller("feedback")
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Roles(["admin"])
  @Get("all")
  getAllFeedback(): Promise<Prisma.FeedbackModel[]> {
    return this.feedbackService.getAllFeedback();
  }

  // Limited to 5 postings per hour
  // @Throttle({ default: { limit: 5, ttl: 1000 * 60 * 60 } })
  @Post()
  @UseInterceptors(
    FilesInterceptor("files", MAX_FEEDBACK_FILES, {
      limits: { fileSize: MAX_FEEDBACK_FILE_SIZE },
    }),
  )
  async createFeedback(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(createFeedbackBodySchema))
    dto: FeedbackBodyInput,
    @UploadedFiles(
      new FileValidationPipe("files", {
        maxFiles: MAX_FEEDBACK_FILES,
        maxSize: MAX_FEEDBACK_FILE_SIZE,
      }),
    )
    files: Express.Multer.File[],
  ): Promise<void> {
    await this.feedbackService.createFeedback(userSession, dto, files);
  }

  @Roles(["admin"])
  @Delete(":feedbackId")
  async deleteFeedback(
    @Param("feedbackId", new ZodValidationPipe(cuid2())) feedbackId: string,
  ) {
    await this.feedbackService.deleteFeedback(feedbackId);
  }
}
