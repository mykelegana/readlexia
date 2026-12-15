import { createE2eApp, E2eContext, registerUser } from './support/e2e-app';

describe('Deactivated accounts (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('are rejected on every request with tokens issued before deactivation, not only at login', async () => {
    const { user, tokens, password } = await registerUser(ctx);
    const client = ctx.client();
    expect((await client.get('/me', tokens.accessToken)).status).toBe(200);

    await ctx.dataSource.query('UPDATE users SET is_active = 0 WHERE id = ?', [user.id]);

    expect((await client.get('/me', tokens.accessToken)).status).toBe(401);
    expect((await client.patch('/me', { displayName: 'x' }, tokens.accessToken)).status).toBe(401);
    expect((await client.post('/auth/refresh', { refreshToken: tokens.refreshToken })).status).toBe(
      401,
    );
    expect((await client.post('/auth/login', { email: user.email, password })).status).toBe(403);
  });

  it('cannot request a reset code', async () => {
    const { user } = await registerUser(ctx);
    await ctx.dataSource.query('UPDATE users SET is_active = 0 WHERE id = ?', [user.id]);
    expect((await ctx.client().post('/auth/password/forgot', { email: user.email })).status).toBe(
      202,
    );
    expect(ctx.mail.countFor(user.email)).toBe(0);
  });
});
