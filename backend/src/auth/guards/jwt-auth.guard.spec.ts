import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { AuthHarness, buildAuthHarness } from '../../../test/support/auth-harness';
import { OptionalAuth, Public } from '../../common/decorators/public.decorator';
import { JwtAuthGuard } from './jwt-auth.guard';

class Routes {
  @Public()
  open(): void {}

  @OptionalAuth()
  optional(): void {}

  closed(): void {}
}

function contextFor(
  handler: keyof Routes,
  authorization?: string,
): { ctx: ExecutionContext; req: Request } {
  const req = { headers: authorization ? { authorization } : {} } as Request;
  const ctx = {
    getHandler: () => Routes.prototype[handler],
    getClass: () => Routes,
    switchToHttp: () => ({ getRequest: () => req }),
  } as unknown as ExecutionContext;
  return { ctx, req };
}

describe('JwtAuthGuard', () => {
  let h: AuthHarness;
  let guard: JwtAuthGuard;
  let userId: string;
  let accessToken: string;

  beforeEach(async () => {
    h = buildAuthHarness();
    guard = new JwtAuthGuard(new Reflector(), h.tokens, h.users.asRepository());
    const result = await h.auth.register({
      email: 'a@example.com',
      displayName: 'A',
      password: 'password123',
    });
    userId = result.user.id;
    accessToken = result.tokens.accessToken;
  });

  it('lets @Public() routes through without a token', async () => {
    await expect(guard.canActivate(contextFor('open').ctx)).resolves.toBe(true);
  });

  it('requires a token on every other route', async () => {
    await expect(guard.canActivate(contextFor('closed').ctx)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    await expect(
      guard.canActivate(contextFor('closed', 'Bearer nonsense').ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('attaches the account (id and role from the database) for a valid token', async () => {
    const { ctx, req } = contextFor('closed', `Bearer ${accessToken}`);
    await expect(guard.canActivate(ctx)).resolves.toBe(true);
    expect(req.authUser).toEqual({ id: userId, role: 'user' });
  });

  it('rejects a deactivated account on every request, not only at login', async () => {
    await h.users.update({ id: userId }, { isActive: false });
    await expect(
      guard.canActivate(contextFor('closed', `Bearer ${accessToken}`).ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects tokens issued before a password change (token version)', async () => {
    await h.users.update({ id: userId }, { tokenVersion: 1 });
    await expect(
      guard.canActivate(contextFor('closed', `Bearer ${accessToken}`).ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects tokens of deleted accounts', async () => {
    await h.users.delete({ id: userId });
    await expect(
      guard.canActivate(contextFor('closed', `Bearer ${accessToken}`).ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('optional-auth routes allow guests but still reject a bad token', async () => {
    const guest = contextFor('optional');
    await expect(guard.canActivate(guest.ctx)).resolves.toBe(true);
    expect(guest.req.authUser).toBeUndefined();
    await expect(
      guard.canActivate(contextFor('optional', 'Bearer bad').ctx),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
