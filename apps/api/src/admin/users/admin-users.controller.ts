import { Body, Controller, Get, Header, HttpCode, Param, Post, Query, Req } from "@nestjs/common";
import type { Request } from "express";
import { z } from "zod";
import { fromNodeHeaders } from "better-auth/node";
import {
  adminBanUserSchema,
  adminGrantBenefitSchema,
  adminUserListQuerySchema,
  type AdminBanUserInput,
  type AdminBenefitCampaign,
  type AdminGrantBenefitInput,
  type AdminUserDetail,
  type AdminUserList,
  type AdminUserListQuery,
} from "@repo/validation";
import { Roles, Session, type UserSession } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { AdminUsersService } from "./admin-users.service";

// Better Auth ids are not cuids, so only the length is checked.
const userIdPipe = new ZodValidationPipe(z.string().min(1).max(64));

/*
  `@Roles` sits on the class, not on each route: the global AuthGuard reads it
  from the handler or the class, so every route added here is admin-only
  without having to remember the decorator. Non-admins get 403.

  Responses carry personal data (names, emails), so nothing caches them.
*/
@Roles(["admin"])
@Controller("admin/users")
export class AdminUsersController {
  constructor(private readonly adminUsers: AdminUsersService) {}

  @Get()
  @Header("Cache-Control", "no-store")
  list(@Query(new ZodValidationPipe(adminUserListQuerySchema)) query: AdminUserListQuery): Promise<AdminUserList> {
    return this.adminUsers.list(query);
  }

  @Get(":userId")
  @Header("Cache-Control", "no-store")
  detail(@Param("userId", userIdPipe) userId: string): Promise<AdminUserDetail> {
    return this.adminUsers.detail(userId);
  }

  @Post(":userId/sign-out")
  @HttpCode(204)
  signOutEverywhere(
    @Param("userId", userIdPipe) userId: string,
    @Session() session: UserSession,
    @Req() req: Request,
  ): Promise<void> {
    return this.adminUsers.signOutEverywhere(session.user.id, userId, fromNodeHeaders(req.headers));
  }

  @Post(":userId/ban")
  @HttpCode(204)
  ban(
    @Param("userId", userIdPipe) userId: string,
    @Body(new ZodValidationPipe(adminBanUserSchema)) body: AdminBanUserInput,
    @Session() session: UserSession,
    @Req() req: Request,
  ): Promise<void> {
    return this.adminUsers.ban(session.user.id, userId, body, fromNodeHeaders(req.headers));
  }

  @Post(":userId/unban")
  @HttpCode(204)
  unban(
    @Param("userId", userIdPipe) userId: string,
    @Session() session: UserSession,
    @Req() req: Request,
  ): Promise<void> {
    return this.adminUsers.unban(session.user.id, userId, fromNodeHeaders(req.headers));
  }

  // Active campaigns, each flagged when this user already has it.
  @Get(":userId/campaigns")
  @Header("Cache-Control", "no-store")
  campaigns(@Param("userId", userIdPipe) userId: string): Promise<AdminBenefitCampaign[]> {
    return this.adminUsers.campaigns(userId);
  }

  @Post(":userId/grants")
  @HttpCode(204)
  gift(
    @Param("userId", userIdPipe) userId: string,
    @Body(new ZodValidationPipe(adminGrantBenefitSchema)) body: AdminGrantBenefitInput,
  ): Promise<void> {
    return this.adminUsers.gift(userId, body.campaignId);
  }
}
