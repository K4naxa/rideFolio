import { Controller, Get, Param, Res } from "@nestjs/common";
import { Session, UserSession } from "@thallesp/nestjs-better-auth";
import { FilesService } from "./files.service";
import { Response } from "express";
import { ZodValidationPipe } from "src/pipes/zod-validation.pipe";
import { cuid } from "zod";
import { Throttle } from "@nestjs/throttler";

@Controller("files")
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Throttle({ default: { limit: 200, ttl: 1000 * 60 } })
  @Get(":fileId")
  async getFile(
    @Session() userSession: UserSession,
    @Param("fileId", new ZodValidationPipe(cuid())) fileId: string,
    @Res() res: Response,
  ) {
    const { stream, mimeType, originalName } = await this.filesService.getFile(
      fileId,
      userSession,
    );

    res.set({
      "Content-Type": mimeType,
      "Content-Disposition": `inline; filename="${originalName}"`,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    });
    stream.pipe(res);
  }
}
