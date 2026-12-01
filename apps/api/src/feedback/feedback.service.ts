import { Injectable } from "@nestjs/common";
import { type FeedbackBodyInput } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { FilesService } from "../media/files/files.service";

@Injectable()
export class FeedbackService {
  constructor(private readonly files: FilesService) {}

  async createFeedback(userSession: UserSession, dto: FeedbackBodyInput, files: Express.Multer.File[]) {
    await this.files.withFileUpload(files, async ({ tx }) => {
      const feedback = await tx.feedback.create({
        data: { userId: userSession.user.id, ...dto },
      });
      return {
        parentType: "FEEDBACK" as const,
        parentId: feedback.id,
        accessScope: "ADMIN_ONLY" as const,
        feedbackId: feedback.id,
      };
    });
  }
}
