import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthUser } from '../../auth/auth-user';
import { Roles } from '../decorators/roles.decorator';
import { RolesGuard } from './roles.guard';

class Routes {
  @Roles('admin')
  adminOnly(): void {}

  @Roles('evaluator', 'admin')
  staff(): void {}

  anyone(): void {}
}

function contextFor(handler: keyof Routes, authUser?: AuthUser): ExecutionContext {
  const req = { authUser } as Request;
  return {
    getHandler: () => Routes.prototype[handler],
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const guard = new RolesGuard(new Reflector());
  const user: AuthUser = { id: 'u', role: 'user' };
  const evaluator: AuthUser = { id: 'e', role: 'evaluator' };
  const admin: AuthUser = { id: 'a', role: 'admin' };

  it('blocks normal users from staff routes', () => {
    expect(() => guard.canActivate(contextFor('adminOnly', user))).toThrow(ForbiddenException);
    expect(() => guard.canActivate(contextFor('staff', user))).toThrow(ForbiddenException);
  });

  it('blocks evaluators from admin-only routes', () => {
    expect(() => guard.canActivate(contextFor('adminOnly', evaluator))).toThrow(ForbiddenException);
  });

  it('allows the listed roles', () => {
    expect(guard.canActivate(contextFor('adminOnly', admin))).toBe(true);
    expect(guard.canActivate(contextFor('staff', evaluator))).toBe(true);
    expect(guard.canActivate(contextFor('staff', admin))).toBe(true);
  });

  it('blocks requests with no account on role-protected routes', () => {
    expect(() => guard.canActivate(contextFor('staff'))).toThrow(ForbiddenException);
  });

  it('does nothing on routes without @Roles()', () => {
    expect(guard.canActivate(contextFor('anyone', user))).toBe(true);
  });
});
