import { Controller, Get } from '@nestjs/common';
import { Role } from '../accounts/account.enums.js';
import type { AuthenticatedUser } from './authenticated-user.js';
import { CurrentUser } from './current-user.decorator.js';
import { Public } from './public.decorator.js';
import { Roles } from './roles.decorator.js';

// TEMPORAIRE : sert à vérifier les gardes. À supprimer à l'étape 4.
@Controller('auth-test')
export class AuthTestController {
  @Public()
  @Get('public')
  publicRoute() {
    return { message: 'Route publique' };
  }

  @Get('me')
  me(@CurrentUser() user: AuthenticatedUser) {
    return user;
  }

  @Roles(Role.ADMIN)
  @Get('admin')
  admin(@CurrentUser() user: AuthenticatedUser) {
    return { message: 'Bienvenue administrateur', user };
  }
}