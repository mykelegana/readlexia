import { UnauthorizedException } from '@nestjs/common';
import { AuthHarness, buildAuthHarness } from '../../test/support/auth-harness';
import { hashRefreshToken } from './token.service';

describe('TokenService', () => {
  let h: AuthHarness;
  let userId: string;
  let refreshToken: string;

  beforeEach(async () => {
    h = buildAuthHarness();
    const result = await h.auth.register({
      email: 'reader@example.com',
      displayName: 'Ana',
      password: 'password123',
    });
    userId = result.user.id;
    refreshToken = result.tokens.refreshToken;
  });

  it('stores only the SHA-256 hash of refresh tokens', () => {
    const stored = h.refreshTokens.rows[0];
    expect(stored?.tokenHash).toBe(hashRefreshToken(refreshToken));
    expect(JSON.stringify(h.refreshTokens.rows)).not.toContain(refreshToken);
  });

  it('issues access tokens that verify, with the account id and token version', async () => {
    const pair = await h.tokens.rotate(refreshToken);
    const payload = await h.tokens.verifyAccessToken(pair.accessToken);
    expect(payload).toEqual(expect.objectContaining({ sub: userId, ver: 0, typ: 'access' }));
    expect(pair.expiresIn).toBe(900);
  });

  it('rejects access tokens signed with another secret', async () => {
    const forged = await h.jwt.signAsync(
      { sub: userId, ver: 0, typ: 'access' },
      { secret: 'another-secret-another-secret-another', algorithm: 'HS256' },
    );
    await expect(h.tokens.verifyAccessToken(forged)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rotates: the new refresh token works and the old one is revoked', async () => {
    const next = await h.tokens.rotate(refreshToken);
    expect(next.refreshToken).not.toBe(refreshToken);
    const old = h.refreshTokens.rows.find(
      (row) => row.tokenHash === hashRefreshToken(refreshToken),
    );
    expect(old?.revokedAt).toBeInstanceOf(Date);
    expect(old?.replacedById).toEqual(expect.any(String));
    await expect(h.tokens.rotate(next.refreshToken)).resolves.toBeDefined();
  });

  it('reuse of a rotated token revokes the whole family (theft detection)', async () => {
    const next = await h.tokens.rotate(refreshToken);
    await expect(h.tokens.rotate(refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(h.tokens.rotate(next.refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('rejects expired and unknown refresh tokens', async () => {
    await h.refreshTokens.update({}, { expiresAt: new Date(Date.now() - 1000) });
    await expect(h.tokens.rotate(refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(h.tokens.rotate('not-a-real-token')).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('refuses to refresh for a deactivated account', async () => {
    await h.users.update({ id: userId }, { isActive: false });
    await expect(h.tokens.rotate(refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('logout revokes the session', async () => {
    await h.tokens.revoke(refreshToken);
    await expect(h.tokens.rotate(refreshToken)).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
