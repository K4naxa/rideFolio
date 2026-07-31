import { Controller, Get, Param, Post } from "@nestjs/common";
import { GrantsService } from "./grants.service";
import { ZodValidationPipe } from "../pipes/zod-validation.pipe";
import z from "zod";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { UserGrant } from "@repo/validation";
import { Throttle } from "@nestjs/throttler";

@Controller("grants")
export class GrantsController {
  constructor(private readonly grantsService: GrantsService) {}

  @Throttle({ default: { limit: 5, ttl: 1000 * 60 * 30 } })
  @Post("redemption-code/:code")
  async validateRedemptionCode(
    @Session() session: UserSession,
    @Param("code", new ZodValidationPipe(z.string())) code: string,
  ): Promise<UserGrant> {
    return this.grantsService.validateRedemptionCode(code, session);
  }

  @Get("my-grants")
  async getUserGrants(@Session() session: UserSession): Promise<UserGrant[]> {
    return await this.grantsService.getUserGrants(session.user.id);
  }
}
