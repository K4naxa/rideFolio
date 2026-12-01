import { Body, Controller, Delete, Get, Header, HttpCode, Param, Patch } from "@nestjs/common";
import { cuid } from "zod";
import { type AdminFeedback, type AdminFeedbackStatusInput, adminFeedbackStatusSchema } from "@repo/validation";
import { Roles } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { AdminFeedbackService } from "./admin-feedback.service";

const feedbackIdPipe = new ZodValidationPipe(cuid());

/*
  Admin-only on the class, like AdminUsersController: every route added here
  inherits it. Reports carry names, emails and user files, so nothing caches them.
*/
@Roles(["admin"])
@Controller("admin/feedback")
export class AdminFeedbackController {
  constructor(private readonly adminFeedback: AdminFeedbackService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list(): Promise<AdminFeedback[]> {
    return this.adminFeedback.list();
  }

  @Patch(":feedbackId")
  @HttpCode(204)
  setStatus(
    @Param("feedbackId", feedbackIdPipe) feedbackId: string,
    @Body(new ZodValidationPipe(adminFeedbackStatusSchema)) body: AdminFeedbackStatusInput,
  ): Promise<void> {
    return this.adminFeedback.setStatus(feedbackId, body);
  }

  @Delete(":feedbackId")
  @HttpCode(204)
  delete(@Param("feedbackId", feedbackIdPipe) feedbackId: string): Promise<void> {
    return this.adminFeedback.delete(feedbackId);
  }
}
