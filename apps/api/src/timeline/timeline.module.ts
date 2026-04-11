import { Module } from '@nestjs/common';
import { TimelineController } from './timeline.controller';
import { TimelineService } from './timeline.service';
import { PrismaService } from '../prisma/prisma.service';
import { VehiclesModule } from '../vehicles/vehicles.module';
import { LogsModule } from '../logs/logs.module';
import { TodosModule } from '../todos/todos.module';
import { AuthValidationModule } from '../utils/authValidation.module';

@Module({
  imports: [VehiclesModule, LogsModule, TodosModule, AuthValidationModule],
  controllers: [TimelineController],
  providers: [TimelineService, PrismaService],
})
export class TimelineModule {}
