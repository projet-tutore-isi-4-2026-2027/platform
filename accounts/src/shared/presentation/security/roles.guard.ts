import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../../../profiles/domain/model/role.enum.js';
import { AuthenticatedUser } from './authenticated-user.interface.js';
import { ADMIN_AUDIENCE } from './jwt.constants.js';
import { ROLES_KEY } from './roles.decorator.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    // Pas de @Roles(...) : n'importe quel utilisateur connecté peut passer.
    if (!roles || roles.length === 0) return true;

    const user: AuthenticatedUser | undefined = context
      .switchToHttp()
      .getRequest().user;

    // Les routes d'administration exigent aussi le jeton de la plateforme d'administration.
    const needsAdminAudience = roles.includes(Role.ADMIN);
    const allowed =
      !!user &&
      roles.includes(user.role) &&
      (!needsAdminAudience || user.audience.includes(ADMIN_AUDIENCE));

    if (!allowed) {
      throw new ForbiddenException({
        code: 'AUTH_FORBIDDEN',
        message: 'Insufficient role or audience',
      });
    }
    return true;
  }
}
