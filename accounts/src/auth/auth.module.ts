import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthTestController } from './auth-test.controller.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { jwksProvider } from './jwks.provider.js';
import { RolesGuard } from './roles.guard.js';

@Module({
  controllers: [AuthTestController],
  providers: [
    jwksProvider,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AuthModule {}