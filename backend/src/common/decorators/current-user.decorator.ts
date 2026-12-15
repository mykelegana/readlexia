import { createParamDecorator, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';
import { AuthUser } from '../../auth/auth-user';

/** The signed-in account. Throws 401 if the route was not authenticated. */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser => {
    const request = ctx.switchToHttp().getRequest<Request>();
    if (!request.authUser) {
      throw new UnauthorizedException();
    }
    return request.authUser;
  },
);

/** The signed-in account, or null for a guest (use with @OptionalAuth()). */
export const MaybeCurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser | null => {
    const request = ctx.switchToHttp().getRequest<Request>();
    return request.authUser ?? null;
  },
);
