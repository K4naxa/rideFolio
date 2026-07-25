import { ForbiddenException, Injectable } from "@nestjs/common";
import { QuicklinkSchemaType } from "@repo/validation";
import { UserSession } from "@thallesp/nestjs-better-auth";
import { PrismaService } from "src/prisma/prisma.service";
import { FAIR_USE_COUNT_LIMITS } from "../limits/limits.constants";

@Injectable()
export class QuicklinksService {
  constructor(private readonly prisma: PrismaService) {}

  getQuicklinksForUser(userSession: UserSession) {
    return this.prisma.quickLink.findMany({
      where: { userId: userSession.user.id },
    });
  }

  async createQuickLink(
    userSession: UserSession,
    quickLink: QuicklinkSchemaType,
  ) {
    const count = await this.prisma.quickLink.count({
      where: { userId: userSession.user.id },
    });
    const limit = FAIR_USE_COUNT_LIMITS["QuickLink"];
    if (count >= limit)
      throw new ForbiddenException({
        code: "RECORD_LIMIT_EXCEEDED",
        message: `Record limit reached. Please contact support.`,
      });

    return await this.prisma.$transaction(async (tx) => {
      return tx.quickLink.create({
        data: {
          userId: userSession.user.id,
          url: quickLink.url,
          name: quickLink.name,
          description: quickLink.description,
        },
      });
    });
  }

  async deleteQuicklink(userSession: UserSession, id: string) {
    return this.prisma.quickLink.delete({
      where: {
        userId: userSession.user.id,
        id: id,
      },
    });
  }
}
