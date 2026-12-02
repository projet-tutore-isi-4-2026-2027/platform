import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { errors, jwtVerify, JWTPayload } from 'jose';
import { Role } from '../../../profiles/domain/model/role.enum.js';
import { AuthenticatedUser } from './authenticated-user.interface.js';
import { ACCEPTED_AUDIENCES } from './jwt.constants.js';
import { JWKS } from './jwks.provider.js';
import type { JwksGetKey } from './jwks.provider.js';
import { IS_PUBLIC_KEY } from './public.decorator.js';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly config: ConfigService,
    @Inject(JWKS) private readonly jwks: JwksGetKey,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Route publique : on laisse passer sans rien vérifier.
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    // 2. Lire le jeton dans l'en-tête "Authorization: Bearer <jeton>".
    const request = context.switchToHttp().getRequest();
    const token = this.extractBearerToken(request.headers['authorization']);
    if (!token) {
      throw new UnauthorizedException({
        code: 'AUTH_UNAUTHENTICATED',
        message: 'Missing bearer token',
      });
    }

    // 3. Vérifier signature, expiration, émetteur et audience.
    let payload: JWTPayload;
    try {
      ({ payload } = await jwtVerify(token, this.jwks, {
        issuer: this.config.get<string>('JWT_ISSUER', 'lightway-identity'),
        audience: ACCEPTED_AUDIENCES,
      }));
    } catch (error) {
      if (error instanceof errors.JWTExpired) {
        throw new UnauthorizedException({
          code: 'AUTH_TOKEN_EXPIRED',
          message: 'Access token expired',
        });
      }
      // Identité et accès injoignable : ce n'est pas la faute de l'utilisateur
      if (
        error instanceof errors.JWKSTimeout ||
        !(error instanceof errors.JOSEError)
      ) {
        throw new ServiceUnavailableException({
          code: 'SERVICE_UNAVAILABLE',
          message: 'Cannot verify tokens right now',
        });
      }
      throw new UnauthorizedException({
        code: 'AUTH_UNAUTHENTICATED',
        message: 'Invalid access token',
      });
    }

    // 4. Contrôler que le jeton contient bien ce qu'on attend.
    const role = payload['role'];
    const sessionId = payload['sid'];
    if (
      !payload.sub ||
      typeof sessionId !== 'string' ||
      !Object.values(Role).includes(role as Role)
    ) {
      throw new UnauthorizedException({
        code: 'AUTH_UNAUTHENTICATED',
        message: 'Invalid access token',
      });
    }

    // 5. Mettre l'utilisateur dans la requête, pour les contrôleurs et le garde de rôles.
    const user: AuthenticatedUser = {
      userId: payload.sub,
      role: role as Role,
      sessionId,
      audience: Array.isArray(payload.aud)
        ? payload.aud
        : payload.aud
          ? [payload.aud]
          : [],
    };
    request.user = user;
    return true;
  }

  private extractBearerToken(header: unknown): string | null {
    if (typeof header !== 'string') return null;
    const [scheme, value] = header.split(' ');
    return scheme === 'Bearer' && value ? value : null;
  }
}
