import { Module } from '@nestjs/common';
import { UsersService } from './user.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { NotificationsModule } from 'src/notifications/notifications.module';
import { UsersController } from 'src/user/user.controller';
import { LimitsModule } from 'src/limits/limits.module';
import { VehiclesModule } from 'src/vehicles/vehicles.module';
import { UserRepository } from './user.repository.service';

@Module({
  imports: [PrismaModule, LimitsModule, VehiclesModule, NotificationsModule],
  providers: [UsersService, UserRepository],
  exports: [UsersService, UserRepository],
  controllers: [UsersController],
})
export class UsersModule {}
