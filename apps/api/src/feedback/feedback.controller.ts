import { Body, Controller, Post, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { FilesInterceptor } from "@nestjs/platform-express";
import {
  createFeedbackBodySchema,
  type FeedbackBodyInput,
  MAX_FEEDBACK_FILE_SIZE,
  MAX_FEEDBACK_FILES,
} from "@repo/validation";
import { Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { FeedbackService } from "src/feedback/feedback.service";
import { FileValidationPipe } from "../pipes/file-validation.pipe";

/** Users sending feedback. Reading and triaging it is AdminFeedbackController's. */
@Controller("feedback")
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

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
}
