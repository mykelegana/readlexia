import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { Role } from '../../users/role';
import { ROLES_KEY } from '../decorators/roles.decorator';

/**
 * Checks @Roles() metadata on every request. The role comes from the database
 * (JwtAuthGuard loads the account), not from the token, so a role change or
 * deactivation takes effect immediately.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) {
      return true;
    }
    const user = context.switchToHttp().getRequest<Request>().authUser;
    if (!user || !required.includes(user.role)) {
      throw new ForbiddenException('You do not have access to this area.');
    }
    return true;
  }
}
