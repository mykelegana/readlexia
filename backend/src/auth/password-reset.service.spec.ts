import { BadRequestException } from '@nestjs/common';
import { AuthHarness, buildAuthHarness } from '../../test/support/auth-harness';
import { RESET_CODE_MAX_ATTEMPTS } from './password-reset.service';

const EMAIL = 'reader@example.com';

describe('PasswordResetService', () => {
  let h: AuthHarness;
  let userId: string;
  let refreshToken: string;

  beforeEach(async () => {
    h = buildAuthHarness();
    const result = await h.auth.register({
      email: EMAIL,
      displayName: 'Ana',
      password: 'old password',
    });
    userId = result.user.id;
    refreshToken = result.tokens.refreshToken;
  });

  const requestCode = async (): Promise<string> => {
    await h.passwordReset.requestCode(EMAIL);
    const code = h.mail.lastCodeFor(EMAIL);
    if (code === null) throw new Error('no code was sent');
    return code;
  };

  it('emails a 6-digit code and stores only a hash of it, keyed by user', async () => {
    const code = await requestCode();
    expect(code).toMatch(/^\d{6}$/);
    const row = h.resetCodes.rows[0];
    expect(row?.userId).toBe(userId);
    expect(row?.codeHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row?.codeHash).not.toContain(code);
    expect(row?.expiresAt.getTime()).toBeGreaterThan(Date.now() + 14 * 60_000);
    expect(row?.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 15 * 60_000);
  });

  it('sends nothing for unknown or deactivated emails, and does not throw', async () => {
    await expect(h.passwordReset.requestCode('nobody@example.com')).resolves.toBeUndefined();
    await h.users.update({ id: userId }, { isActive: false });
    await expect(h.passwordReset.requestCode(EMAIL)).resolves.toBeUndefined();
    expect(h.mail.sent).toHaveLength(0);
  });

  it('does not send a second code within the 60 s cooldown', async () => {
    await requestCode();
    await h.passwordReset.requestCode(EMAIL);
    expect(h.mail.countFor(EMAIL)).toBe(1);
  });

  it('still resolves when the email service fails (no account enumeration)', async () => {
    h.mail.failWith = new Error('provider down');
    await expect(h.passwordReset.requestCode(EMAIL)).resolves.toBeUndefined();
  });

  it('resets the password with the right code, then ends all sessions', async () => {
    const code = await requestCode();
    await h.passwordReset.resetPassword(EMAIL, code, 'new password');

    await expect(h.auth.login({ email: EMAIL, password: 'new password' })).resolves.toBeDefined();
    await expect(h.auth.login({ email: EMAIL, password: 'old password' })).rejects.toThrow();
    expect(h.users.rows[0]?.tokenVersion).toBe(1);
    await expect(h.tokens.rotate(refreshToken)).rejects.toThrow();
    expect(h.resetCodes.rows).toHaveLength(0);
  });

  it('a code works only once', async () => {
    const code = await requestCode();
    await h.passwordReset.resetPassword(EMAIL, code, 'new password');
    await expect(
      h.passwordReset.resetPassword(EMAIL, code, 'other password'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it(`deletes the code after ${RESET_CODE_MAX_ATTEMPTS} wrong tries, even if the right code comes next`, async () => {
    const code = await requestCode();
    const wrong = code === '000000' ? '111111' : '000000';
    for (let i = 0; i < RESET_CODE_MAX_ATTEMPTS; i += 1) {
      await expect(
        h.passwordReset.resetPassword(EMAIL, wrong, 'new password'),
      ).rejects.toBeInstanceOf(BadRequestException);
    }
    expect(h.resetCodes.rows).toHaveLength(0);
    await expect(h.passwordReset.resetPassword(EMAIL, code, 'new password')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an expired code', async () => {
    const code = await requestCode();
    await h.resetCodes.update({ userId }, { expiresAt: new Date(Date.now() - 1) });
    await expect(h.passwordReset.resetPassword(EMAIL, code, 'new password')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('a code issued for one account does not work for another account', async () => {
    await h.auth.register({
      email: 'other@example.com',
      displayName: 'B',
      password: 'password123',
    });
    const code = await requestCode();
    await expect(
      h.passwordReset.resetPassword('other@example.com', code, 'new password'),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
