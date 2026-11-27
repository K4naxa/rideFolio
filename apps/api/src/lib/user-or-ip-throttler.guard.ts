import { Injectable } from "@nestjs/common";
import { ThrottlerGuard } from "@nestjs/throttler";
import type { Request } from "express";

/*
 * AuthGuard (@thallesp/nestjs-better-auth) runs before this guard and sets
 * req.user = session?.user ?? null on every route, public ones included.
 * CF-Connecting-IP is only trustworthy because the origin accepts traffic
 * from Cloudflare's IP ranges alone; req.ip is the local-dev fallback.
 */
type TrackedRequest = Request & { user?: { id: string } | null };

@Injectable()
export class UserOrIpThrottlerGuard extends ThrottlerGuard {
  protected override getTracker(req: TrackedRequest): Promise<string> {
    if (req.user?.id) return Promise.resolve(`user:${req.user.id}`);

    const cfIp = req.headers["cf-connecting-ip"];
    const ip = typeof cfIp === "string" && cfIp ? cfIp : (req.ip ?? "unknown");
    return Promise.resolve(`ip:${ip}`);
  }
}
