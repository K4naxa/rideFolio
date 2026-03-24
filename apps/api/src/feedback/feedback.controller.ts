import { Body, Controller, Get, Post, UploadedFiles, UseInterceptors } from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { CreateFeedbackBodySchema, type CreateFeedbackBodyType, type Feedback } from '@repo/validation';
import { Roles, Session, UserSession } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'src/pipes/zod-validation.pipe';
import { FileValidationPipe } from 'src/pipes/file-validation.pipe';
import { FeedbackService } from 'src/feedback/feedback.service';
import { ZodType } from 'zod';

@Controller('feedback')
export class FeedbackController {
  constructor(private readonly feedbackService: FeedbackService) {}

  @Roles(['ADMIN'])
  @Get('all')
  getAllFeedback(): Promise<Feedback[]> {
    return this.feedbackService.getAllFeedback();
  }

  @Get()
  getUserFeedback(@Session() userSession: UserSession): Promise<Feedback[]> {
    return this.feedbackService.getUserFeedback(userSession);
  }

  @Post()
  @UseInterceptors(FilesInterceptor('images', 5))
  createFeedback(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(CreateFeedbackBodySchema as ZodType))
    dto: CreateFeedbackBodyType,
    @UploadedFiles(new FileValidationPipe('images')) files: Express.Multer.File[],
  ): Promise<Feedback> {
    return this.feedbackService.createFeedback(userSession, dto, files);
  }
}
