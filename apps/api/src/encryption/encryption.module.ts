import { Global, Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { S3Service } from './s3/s3.service';
import { FilesService } from './files/files.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { FileTransformerService } from './files/file-transformer.service';
import { FilesController } from './files/files.controller';
import { ImageProcessingService } from './files/image-processing.service';
import { ImageProcessingProcessor } from './files/image-processing.processor';
import { IMAGE_PROCESSING_QUEUE } from './files/image-processing.constants';

@Global()
@Module({
  imports: [PrismaModule, BullModule.registerQueue({ name: IMAGE_PROCESSING_QUEUE })],
  providers: [S3Service, FilesService, FileTransformerService, ImageProcessingService, ImageProcessingProcessor],
  controllers: [FilesController],
  exports: [S3Service, FilesService, FileTransformerService],
})
export class EncryptionModule {}
