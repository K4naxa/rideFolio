import { Controller, Get, Logger, Param, Res } from '@nestjs/common';
import { Session, UserSession } from '@thallesp/nestjs-better-auth';
import { FilesService } from './files.service';
import { Response } from 'express';
import { ZodValidationPipe } from '../../pipes/zod-validation.pipe';
import { cuid } from 'zod';

@Controller('files')
export class FilesController {
  constructor(private readonly filesService: FilesService) {}

  @Get(':fileId')
  async getFile(
    @Session() userSession: UserSession,
    @Param('fileId', new ZodValidationPipe(cuid())) fileId: string,
    @Res() res: Response,
  ) {
    Logger.debug(`Getting file ${fileId}`);
    const { stream, mimeType, originalName } = await this.filesService.getFile(fileId, userSession);

    res.set({
      'Content-Type': mimeType,
      'Content-Disposition': `inline; filename="${originalName}"`,
      'Cache-Control': 'private, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    });
    stream.pipe(res);
  }
}
