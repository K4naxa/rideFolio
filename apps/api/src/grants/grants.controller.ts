import { Controller, Get, Param, Post } from '@nestjs/common';
import { GrantsService } from './grants.service';
import { ZodValidationPipe } from '../pipes/zod-validation.pipe';
import z from 'zod';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { ClientUserGrants } from '@repo/validation';

@Controller('grants')
export class GrantsController {
  constructor(private readonly grantsService: GrantsService) {}

  @Post('redemption-code/:code')
  async validateRedemptionCode(
    @Session() session: UserSession,
    @Param('code', new ZodValidationPipe(z.string())) code: string,
  ) {
    await this.grantsService.validateRedemptionCode(code, session);
  }

  @Get('my-grants')
  async getUserGrants(@Session() session: UserSession): Promise<ClientUserGrants> {
    return await this.grantsService.getUserGrants(session.user.id);
  }
}
