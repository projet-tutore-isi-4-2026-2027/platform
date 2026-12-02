import { SetMetadata } from '@nestjs/common';
import { Role } from '../../../profiles/domain/model/role.enum.js';

export const ROLES_KEY = 'roles';

// Restreint une route à certains rôles, par exemple @Roles(Role.ADMIN).
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
