import { Provider } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet } from 'jose';

export const JWKS = Symbol('JWKS');
export type JwksGetKey = ReturnType<typeof createRemoteJWKSet>;

export const jwksProvider: Provider = {
  provide: JWKS,
  inject: [ConfigService],
  useFactory: (config: ConfigService): JwksGetKey =>
    createRemoteJWKSet(new URL(config.getOrThrow<string>('JWT_JWKS_URL')), {
      cacheMaxAge: 10 * 60 * 1000, // clés gardées 10 minutes
      cooldownDuration: 30 * 1000, // au plus un rechargement toutes les 30 s
      timeoutDuration: 5000, // abandonne après 5 s
    }),
};