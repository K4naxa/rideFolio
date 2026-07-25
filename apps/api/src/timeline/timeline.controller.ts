import { Controller, Get, Query } from "@nestjs/common";
import { TimelineService } from "./timeline.service";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";
import { type TimelineQueryInput, TimelineQuerySchema } from "@repo/validation";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";

@Controller("timeline")
export class TimelineController {
  constructor(private timelineService: TimelineService) {}

  @Get()
  async getTimeline(
    @Session() session: UserSession,
    @Query(new ZodValidationPipe(TimelineQuerySchema))
    query: TimelineQueryInput,
  ) {
    return await this.timelineService.getTimeline(session, query);
  }
}
