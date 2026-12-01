import { Module } from "@nestjs/common";
import { AppController } from "./app.controller";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ThrottlerModule } from "@nestjs/throttler";
import { BullModule } from "@nestjs/bullmq";
import { UsersModule } from "./user/user.module";
import { VehiclesModule } from "src/vehicles/vehicles.module";
import { GroupsController } from "./groups/groups.controller";
import { GroupsModule } from "./groups/groups.module";
import { AppService } from "src/app.service";
import { TodosModule } from "./todos/todos.module";
import { NoteModule } from "./note/note.module";
import { AuthGuard, AuthModule } from "@thallesp/nestjs-better-auth";
import { createAuth } from "./auth/auth"; // Better Auth instance
import { APP_GUARD, APP_INTERCEPTOR } from "@nestjs/core";
import { EmailService } from "src/email/email.service";
import { EmailModule } from "src/email/email.module";
import { FeedbackController } from "./feedback/feedback.controller";
import { FeedbackModule } from "./feedback/feedback.module";
import { MediaModule } from "./media/media.module";
import { LimitsModule } from "./limits/limits.module";
import { NotificationsModule } from "./notifications/notifications.module";
import { TimelineModule } from "./timeline/timeline.module";
import { CacheModule } from "@nestjs/cache-manager";
import Keyv from "keyv";
import { CacheableMemory } from "cacheable";
import KeyvRedis from "@keyv/redis";
import { MulterModule } from "@nestjs/platform-express";
import { MAX_GENERAL_FILE_SIZE } from "@repo/validation";
import { ScheduleModule } from "@nestjs/schedule";
import { EntitlementModule } from "./entitlement/entitlement.module";
import { GrantsModule } from "./grants/grants.module";
import { RefillsModule } from "./refill/refills.module";
import { ServicesModule } from "./services/service-records.module";
import { UserOrIpThrottlerGuard } from "./lib/user-or-ip-throttler.guard";
import { LastActiveInterceptor } from "./auth/last-active.interceptor";
import { AdminModule } from "./admin/admin.module";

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
          new KeyvRedis(config.get("REDIS_URL")),
        ],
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

    // Throttling requests
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const nodeEnv = config.get<string | undefined>("NODE_ENV");
        const throttleDisabled = config.get("DISABLE_THROTTLE") === "true";

        // Hard guard: never allow disabling in production, no matter what
        if (nodeEnv === "production") {
          return [{ ttl: 60_000, limit: 100 }];
        }

        if (throttleDisabled) {
          return [{ ttl: 60_000, limit: 1_000_000 }];
        }

        // Default rate limits
        return [{ ttl: 60_000, limit: 100 }];
      },
    }),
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
          url: config.get("REDIS_URL"),
        },
      }),
      inject: [ConfigService],
    }),

    // Background job scheduling (s3 cleanup)
    ScheduleModule.forRoot(),
    UsersModule,
    VehiclesModule,
    GroupsModule,
    ServicesModule,
    TodosModule,
    NoteModule,
    EmailModule,
    FeedbackModule,
    MediaModule,
    LimitsModule,
    NotificationsModule,
    TimelineModule,
    EntitlementModule,
    GrantsModule,
    RefillsModule,
    AdminModule,
  ],
  controllers: [AppController, GroupsController, FeedbackController],
  providers: [
    AppService,
    {
      provide: APP_GUARD,
      useClass: AuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: UserOrIpThrottlerGuard,
    },
    {
      provide: APP_INTERCEPTOR,
      useClass: LastActiveInterceptor,
    },
  ],
})
export class AppModule {}
