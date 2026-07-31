import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { UsersService } from "src/user/user.service";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import {
  MAX_PROFILE_IMAGE_SIZE,
  type UserProfile,
  type UserStats,
  userPreferenceUpdateSchema,
  type UserPreferenceUpdateInput,
} from "@repo/validation";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { FileInterceptor } from "@nestjs/platform-express";
import { FileValidationPipe } from "../pipes/file-validation.pipe";

@Controller("users")
export class UsersController {
  constructor(private usersService: UsersService) {}

  @Get("me")
  async getProfile(@Session() session: UserSession) {
    return this.usersService.getBasicProfile(session.user.id);
  }

  @Get("me/stats")
  async getStats(@Session() session: UserSession): Promise<UserStats> {
    return this.usersService.getUserStats(session.user.id);
  }

  @Patch("preferences")
  async updatePreferences(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(userPreferenceUpdateSchema))
    data: UserPreferenceUpdateInput,
  ): Promise<UserProfile> {
    return this.usersService.updatePreferences(session.user.id, data);
  }

  @Patch("image")
  @UseInterceptors(
    FileInterceptor("image", {
      limits: { fileSize: Number(MAX_PROFILE_IMAGE_SIZE) },
    }),
  )
  async updateUserImage(
    @Session() userSession: UserSession,
    @UploadedFile(new FileValidationPipe("images", { required: true }))
    image: Express.Multer.File,
  ): Promise<UserProfile> {
    return await this.usersService.updateUserImage(image, userSession);
  }

  @Delete("image")
  async deleteUserImage(@Session() userSession: UserSession) {
    await this.usersService.deleteUserImage(userSession);
  }
}
