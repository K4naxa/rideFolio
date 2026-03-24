import { Body, Controller, Get, Post } from '@nestjs/common';
import { CreateFeedbackSchema, CreateFeedbackSchemaType, Feedback } from '@repo/validation';
import { Roles, Session, UserSession } from '@thallesp/nestjs-better-auth';
import { ZodValidationPipe } from 'src/pipes/zod-validation.pipe';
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
  createFeedback(
    @Session() userSession: UserSession,
    @Body(new ZodValidationPipe(CreateFeedbackSchema as ZodType)) dto: CreateFeedbackSchemaType,
  ): Promise<Feedback> {
    return this.feedbackService.createFeedback(userSession, dto);
  }
}
