import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/guards/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { RequestIdMiddleware } from './common/middleware/request-id.middleware';
import { APP_CONFIG, AppConfig } from './config/app-config';
import { AppConfigModule } from './config/app-config.module';
import { buildTypeOrmOptions } from './database/typeorm-options';
import { FeedbackModule } from './feedback/feedback.module';
import { HealthController } from './health.controller';
import { UsersModule } from './users/users.module';

/** Default per-IP limit for every route; auth routes set stricter limits. */
export const DEFAULT_RATE_LIMIT = { name: 'default', limit: 100, ttl: 60_000 };

@Module({
  imports: [
    AppConfigModule,
    TypeOrmModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => buildTypeOrmOptions(config),
    }),
    ThrottlerModule.forRoot([DEFAULT_RATE_LIMIT]),
    AuthModule,
    UsersModule,
    FeedbackModule,
  ],
  controllers: [HealthController],
  providers: [
    // Order matters: rate limit first, then authentication, then roles.
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useExisting: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestIdMiddleware).forRoutes('*');
  }
}
