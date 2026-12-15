import { SetMetadata } from '@nestjs/common';
import { Role } from '../../users/role';

export const ROLES_KEY = 'auth:roles';

/** Allow the route only for accounts with one of these roles (checked by RolesGuard). */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
