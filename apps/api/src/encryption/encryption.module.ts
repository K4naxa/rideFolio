import { Global, Module } from '@nestjs/common';
import { S3Service } from './s3/s3.service';
import { FilesService } from './files/files.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Global()
@Module({
  imports: [PrismaModule],
  providers: [S3Service, FilesService],
  exports: [S3Service, FilesService],
})
export class EncryptionModule {}
