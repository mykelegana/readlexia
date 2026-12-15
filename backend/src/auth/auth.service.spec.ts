import { ConflictException, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { AuthHarness, buildAuthHarness } from '../../test/support/auth-harness';

describe('AuthService', () => {
  let h: AuthHarness;

  beforeEach(() => {
    h = buildAuthHarness();
  });

  const register = (email = 'Reader@Example.com') =>
    h.auth.register({ email, displayName: ' Ana ', password: 'correct horse' });

  describe('register', () => {
    it('creates a normal user account with a hashed password and returns tokens', async () => {
      const result = await register();
      expect(result.user).toMatchObject({
        email: 'reader@example.com',
        displayName: 'Ana',
        role: 'user',
        consentGiven: false,
      });
      expect(result.tokens.accessToken).toEqual(expect.any(String));
      expect(result.tokens.refreshToken).toEqual(expect.any(String));
      const stored = h.users.rows[0];
      expect(stored?.passwordHash).not.toContain('correct horse');
      expect(await h.hasher.verify('correct horse', stored?.passwordHash ?? '')).toBe(true);
    });

    it('can never set a role, even if extra fields reach the service', async () => {
      // Simulates a request body with an extra field (the HTTP layer rejects it before this).
      const input = {
        email: 'x@example.com',
        displayName: 'X',
        password: 'password123',
        role: 'admin',
      };
      const result = await h.auth.register(input);
      expect(result.user.role).toBe('user');
      expect(h.users.rows[0]?.role).toBe('user');
    });

    it('rejects a duplicate email (case-insensitive) with 409', async () => {
      await register('ana@example.com');
      await expect(register('ANA@example.com')).rejects.toBeInstanceOf(ConflictException);
    });

    it('never puts the password or hash in the returned user', async () => {
      const result = await register();
      expect(Object.keys(result.user).sort()).toEqual(
        ['consentGiven', 'createdAt', 'displayName', 'email', 'id', 'role'].sort(),
      );
    });
  });

  describe('login', () => {
    it('logs in with the right password', async () => {
      await register();
      const result = await h.auth.login({ email: 'reader@example.com', password: 'correct horse' });
      expect(result.user.email).toBe('reader@example.com');
      expect(result.tokens.refreshToken).toEqual(expect.any(String));
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      await register();
      const wrong = h.auth.login({ email: 'reader@example.com', password: 'wrong password' });
      const unknown = h.auth.login({ email: 'nobody@example.com', password: 'wrong password' });
      await expect(wrong).rejects.toThrow(UnauthorizedException);
      await expect(unknown).rejects.toThrow(UnauthorizedException);
      await expect(h.auth.login({ email: 'nobody@example.com', password: 'x' })).rejects.toThrow(
        'Email or password is incorrect.',
      );
    });

    it('rejects a deactivated account with 403', async () => {
      const { user } = await register();
      await h.users.update({ id: user.id }, { isActive: false });
      await expect(
        h.auth.login({ email: 'reader@example.com', password: 'correct horse' }),
      ).rejects.toBeInstanceOf(ForbiddenException);
    });
  });
});
