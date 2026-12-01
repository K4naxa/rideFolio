import { Controller, Get, Header, Param, Query } from "@nestjs/common";
import { z } from "zod";
import {
  adminUserListQuerySchema,
  type AdminUserDetail,
  type AdminUserList,
  type AdminUserListQuery,
} from "@repo/validation";
import { Roles } from "@thallesp/nestjs-better-auth";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { AdminUsersService } from "./admin-users.service";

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

  // Better Auth ids are not cuids, so only the length is checked.
  @Get(":userId")
  @Header("Cache-Control", "no-store")
  detail(@Param("userId", new ZodValidationPipe(z.string().min(1).max(64))) userId: string): Promise<AdminUserDetail> {
    return this.adminUsers.detail(userId);
  }
}
