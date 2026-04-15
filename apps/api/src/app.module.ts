import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { UsersModule } from './user/user.module';
import { VehiclesModule } from 'src/vehicles/vehicles.module';
import { GroupsController } from './groups/groups.controller';
import { GroupsModule } from './groups/groups.module';
import { LogsModule } from './logs/logs.module';
import { AppService } from 'src/app.service';
import { TodosModule } from './todos/todos.module';
import { NoteModule } from './note/note.module';
import { ShoppingListModule } from './shopping-list/shopping-list.module';
import { AuthGuard, AuthModule } from '@thallesp/nestjs-better-auth';
import { createAuth } from './auth/auth'; // Better Auth instance
import { APP_GUARD } from '@nestjs/core';
import { EmailService } from 'src/email/email.service';
import { EmailModule } from 'src/email/email.module';
import { QuicklinksController } from './quicklinks/quicklinks.controller';
import { QuicklinksModule } from './quicklinks/quicklinks.module';
import { FeedbackController } from './feedback/feedback.controller';
import { FeedbackModule } from './feedback/feedback.module';
import { MediaModule } from './media/media.module';
import { LimitsModule } from './limits/limits.module';
import { NotificationsModule } from './notifications/notifications.module';
import { TimelineModule } from './timeline/timeline.module';
import { CacheModule } from '@nestjs/cache-manager';
import Keyv from 'keyv';
import { CacheableMemory } from 'cacheable';
import KeyvRedis from '@keyv/redis';
import { MulterModule } from '@nestjs/platform-express';
import { MAX_GENERAL_FILE_SIZE } from '@repo/validation';
import { ScheduleModule } from '@nestjs/schedule';
import { EntitlementModule } from './entitlement/entitlement.module';
import { GrantsModule } from './grants/grants.module';

@Module({
  imports: [
    // To access .env variables inside the server
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    // Redis caching
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: (config: ConfigService) => ({
        stores: [
          // L1: in-memory for hot data (avoids Redis round-trip)
          new Keyv({
            store: new CacheableMemory({ ttl: 60_000, lruSize: 5000 }),
          }),
          // L2: Redis for persistence across restarts/instances
          new KeyvRedis(`redis://${config.get('REDIS_HOST', 'localhost')}:${config.get('REDIS_PORT', 6379)}`),
        ],
      }),
      inject: [ConfigService],
    }),
    // Throttling requests
    ThrottlerModule.forRoot([
      {
        name: 'default',
        ttl: 60000, // 1-minute window
        limit: 60, // 100 requests per IP per window
      },
    ]),
    // Accepting Express.Multer.Files from forms
    MulterModule.register({
      limits: {
        fileSize: MAX_GENERAL_FILE_SIZE,
      },
    }),
    // Job queueing (used for background image-processing)
    BullModule.forRootAsync({
      useFactory: (config: ConfigService) => ({
        connection: {
          host: config.get('REDIS_HOST', 'localhost'),
          port: config.get<number>('REDIS_PORT', 6379),
        },
      }),
      inject: [ConfigService],
    }),
    // Better-Auth
    AuthModule.forRootAsync({
      useFactory: (emailService: EmailService) => ({
        auth: createAuth(emailService), // Create the auth instance with injected EmailService
      }),
      imports: [EmailModule],
      inject: [EmailService],
    }),
    // Background job scheduling (s3 cleanup)
    ScheduleModule.forRoot(),
    UsersModule,
    VehiclesModule,
    GroupsModule,
    LogsModule,
    TodosModule,
    NoteModule,
    ShoppingListModule,
    EmailModule,
    QuicklinksModule,
    FeedbackModule,
    MediaModule,
    LimitsModule,
    NotificationsModule,
    TimelineModule,
    EntitlementModule,
    GrantsModule,
  ],
  controllers: [AppController, GroupsController, QuicklinksController, FeedbackController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
