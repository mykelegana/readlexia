import { BadRequestException, ConflictException } from '@nestjs/common';
import { AuthHarness, buildAuthHarness } from '../../test/support/auth-harness';

describe('MeService', () => {
  let h: AuthHarness;
  let aliceId: string;
  let bobId: string;

  beforeEach(async () => {
    h = buildAuthHarness();
    aliceId = (
      await h.auth.register({
        email: 'alice@example.com',
        displayName: 'Alice',
        password: 'alice-pass',
      })
    ).user.id;
    bobId = (
      await h.auth.register({
        email: 'bob@example.com',
        displayName: 'Bob',
        password: 'bob-password',
      })
    ).user.id;
  });

  it('returns only the signed-in account', async () => {
    await expect(h.me.get(aliceId)).resolves.toMatchObject({ email: 'alice@example.com' });
  });

  it('updates the display name and AI consent without a password', async () => {
    const updated = await h.me.update(aliceId, { displayName: 'Ali', consentGiven: true });
    expect(updated).toMatchObject({ displayName: 'Ali', consentGiven: true });
    expect(h.users.rows.find((u) => u.id === bobId)?.displayName).toBe('Bob');
  });

  it('needs the current password to change the email', async () => {
    await expect(h.me.update(aliceId, { email: 'new@example.com' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    await expect(
      h.me.update(aliceId, { email: 'new@example.com', currentPassword: 'wrong-pass' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      h.me.update(aliceId, { email: 'New@Example.com', currentPassword: 'alice-pass' }),
    ).resolves.toMatchObject({ email: 'new@example.com' });
  });

  it("cannot take another account's email", async () => {
    await expect(
      h.me.update(aliceId, { email: 'bob@example.com', currentPassword: 'alice-pass' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('changing the password ends old sessions and returns a new one', async () => {
    const before = await h.auth.login({ email: 'alice@example.com', password: 'alice-pass' });
    const fresh = await h.me.changePassword(aliceId, {
      currentPassword: 'alice-pass',
      newPassword: 'alice-new-pass',
    });
    await expect(h.tokens.rotate(before.tokens.refreshToken)).rejects.toThrow();
    await expect(h.tokens.rotate(fresh.refreshToken)).resolves.toBeDefined();
    expect(h.users.rows.find((u) => u.id === aliceId)?.tokenVersion).toBe(1);
  });

  it('deletes only the signed-in account, and only with the right password', async () => {
    await expect(h.me.deleteAccount(aliceId, 'wrong')).rejects.toBeInstanceOf(BadRequestException);
    await h.me.deleteAccount(aliceId, 'alice-pass');
    expect(h.users.rows.map((u) => u.id)).toEqual([bobId]);
  });
});
