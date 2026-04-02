import { Body, Controller, Delete, Get, Patch, UploadedFile, UseInterceptors } from '@nestjs/common';
import { UsersService } from 'src/user/user.service';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import {
  MAX_PROFILE_IMAGE_SIZE,
  TBasicProfile,
  UpdatePreferenceSchema,
  UpdatePreferenceValues,
} from '@repo/validation';
import { ZodValidationPipe } from 'src/pipes/zod-validation.pipe';
import { ZodType } from 'zod';
import { LimitsService } from 'src/limits/limits.service';
import { FileInterceptor } from '@nestjs/platform-express';
import { FileValidationPipe } from '../pipes/file-validation.pipe';

@Controller('users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    private limitsService: LimitsService,
  ) {}

  @Get('me')
  async getProfile(@Session() session: UserSession) {
    return this.usersService.getBasicProfile(session.user.id);
  }

  @Patch('preferences')
  async updatePreferences(
    @Session() session: UserSession,
    @Body(new ZodValidationPipe(UpdatePreferenceSchema as ZodType)) data: UpdatePreferenceValues,
  ): Promise<TBasicProfile> {
    return this.usersService.updatePreferences(session.user.id, data);
  }

  @Patch('image')
  @UseInterceptors(
    FileInterceptor('image', {
      limits: { fileSize: Number(MAX_PROFILE_IMAGE_SIZE) },
    }),
  )
  async updateUserImage(
    @Session() userSession: UserSession,
    @UploadedFile(new FileValidationPipe('images', { required: true }))
    image: Express.Multer.File,
  ): Promise<TBasicProfile> {
    return await this.usersService.updateUserImage(image, userSession);
  }

  @Delete('image')
  async deleteUserImage(@Session() userSession: UserSession) {
    await this.usersService.deleteUserImage(userSession);
  }
}
