import { CallHandler, ExecutionContext, Injectable, Logger, NestInterceptor } from "@nestjs/common";
import { AuthService, type UserSession } from "@thallesp/nestjs-better-auth";
import type { Request } from "express";
import type { Observable } from "rxjs";
import type { createAuth } from "src/auth/auth";

type Auth = ReturnType<typeof createAuth>;
type AuthSession = UserSession<Auth>;

const ACTIVE_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes, same as the session TTL in Better Auth

/*
  Keeps User.lastActiveAt within an hour of the user's latest request. It runs
  after the global AuthGuard, which has already put the session on the request.

  The write goes through Better Auth's internal adapter, not Prisma: sessions
  live in Redis with a copy of the user, and `updateUser` refreshes those
  copies. A Prisma update would leave the cached lastActiveAt stale, and every
  request after the first hour would write again. The copy comes back from
  Redis as JSON, so the date may arrive as a string.

  Impersonated sessions are skipped: an admin looking around is not the user
  being active.
*/
@Injectable()
export class LastActiveInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LastActiveInterceptor.name);
  // A page load fires several requests at once; only the first one writes.
  private readonly pending = new Set<string>();

  constructor(private readonly authService: AuthService<Auth>) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() === "http") {
      const { session } = context.switchToHttp().getRequest<Request & { session?: AuthSession | null }>();
      if (session) this.touch(session);
    }
    return next.handle();
  }

  private touch({ user, session }: AuthSession) {
    if (session.impersonatedBy) return;

    const lastActive = user.lastActiveAt ? new Date(user.lastActiveAt).getTime() : 0;
    if (Date.now() - lastActive < ACTIVE_INTERVAL_MS || this.pending.has(user.id)) return;

    this.pending.add(user.id);
    void this.authService.instance.$context
      .then((ctx) => ctx.internalAdapter.updateUser(user.id, { lastActiveAt: new Date() }))
      .catch((error: unknown) => this.logger.error(`Could not update lastActiveAt for user ${user.id}`, error))
      .finally(() => this.pending.delete(user.id));
  }
}
