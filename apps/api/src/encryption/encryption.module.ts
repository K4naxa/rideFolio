import { Global, Module } from '@nestjs/common';
import { S3Service } from './s3/s3.service';
import { FilesService } from './files/files.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { FileTransformerService } from './files/file-transformer.service';
import { FilesController } from './files/files.controller';
import { ImageProcessingService } from './files/image-processing.service';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [S3Service, FilesService, FileTransformerService, ImageProcessingService],
  controllers: [FilesController],
  exports: [S3Service, FilesService, FileTransformerService],
})
export class EncryptionModule {}
