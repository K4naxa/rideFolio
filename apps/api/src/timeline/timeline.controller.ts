import { Controller, Get } from "@nestjs/common";
import { TimelineService } from "./timeline.service";
import type { UserSession } from "@thallesp/nestjs-better-auth";
import { Session } from "@thallesp/nestjs-better-auth";

@Controller("timeline")
export class TimelineController {
  constructor(private timelineService: TimelineService) {}

  @Get()
  async getTimeline(@Session() session: UserSession) {
    return await this.timelineService.getTimeline(session);
  }
}
