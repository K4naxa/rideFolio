import { Controller, Get } from "@nestjs/common";
import { EntitlementService } from "./entitlement.service";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { UserEntitlements } from "@repo/validation";

@Controller("entitlements")
export class EntitlementController {
  constructor(private readonly entitlementService: EntitlementService) {}

  @Get("me")
  async getUserEntitlements(
    @Session() session: UserSession,
  ): Promise<UserEntitlements> {
    return this.entitlementService.getUserEntitlements(session.user.id);
  }
}
