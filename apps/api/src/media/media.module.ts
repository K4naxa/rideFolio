import { Global, Module } from "@nestjs/common";
import { BullModule } from "@nestjs/bullmq";
import { S3Service } from "./s3/s3.service";
import { FilesService } from "./files/files.service";
import { PrismaModule } from "src/prisma/prisma.module";
import { FileTransformerService } from "./files/file-transformer.service";
import { FileAccessService } from "./files/file-access.service";
import { FilesController } from "./files/files.controller";
import { ImageProcessingService } from "./image/image-processing.service";
import { ImageProcessingProcessor } from "./image/image-processing.processor";
import { IMAGE_PROCESSING_QUEUE } from "./image/image-processing.constants";
import { EncryptionService } from "./encryption/encryption.service";
import { S3CleanupService } from "./s3/s3-cleanup.service";

@Global()
@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: IMAGE_PROCESSING_QUEUE }),
  ],
  providers: [
    S3Service,
    FilesService,
    FileTransformerService,
    FileAccessService,
    ImageProcessingService,
    ImageProcessingProcessor,
    EncryptionService,
    S3CleanupService,
  ],
  controllers: [FilesController],
  exports: [S3Service, FilesService, FileTransformerService],
})
export class MediaModule {}
