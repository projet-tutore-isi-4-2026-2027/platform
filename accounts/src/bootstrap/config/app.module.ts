import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProfilesModule } from '../../profiles/profiles.module.js';
import { JwtAuthGuard } from '../../shared/presentation/security/jwt-auth.guard.js';
import { jwksProvider } from '../../shared/presentation/security/jwks.provider.js';
import { RolesGuard } from '../../shared/presentation/security/roles.guard.js';
import { buildDataSourceOptions } from '../database/data-source-options.js';
import { HealthController } from '../health/health.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CqrsModule.forRoot(),
    TypeOrmModule.forRootAsync({
      useFactory: () => buildDataSourceOptions(),
    }),
    ProfilesModule,
  ],
  controllers: [HealthController],
  providers: [
    jwksProvider,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
