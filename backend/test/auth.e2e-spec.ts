import {
  AuthBody,
  createE2eApp,
  E2eContext,
  registerUser,
  TokenPairBody,
  uniqueEmail,
} from './support/e2e-app';

describe('Auth (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  describe('register', () => {
    it('creates a "user" account and returns an access and refresh token', async () => {
      const email = uniqueEmail();
      const res = await ctx.client().post('/auth/register', {
        email: email.toUpperCase(),
        displayName: 'Ana',
        password: 'password123',
      });
      expect(res.status).toBe(201);
      const body = res.body as AuthBody;
      expect(body.user).toMatchObject({ email, displayName: 'Ana', role: 'user' });
      expect(body.tokens).toEqual({
        accessToken: expect.any(String) as string,
        refreshToken: expect.any(String) as string,
        expiresIn: 900,
      });
      expect(JSON.stringify(body)).not.toMatch(/password/i);
    });

    it('sign-up can never set a role: a role field is rejected and nothing is stored', async () => {
      const email = uniqueEmail();
      for (const role of ['admin', 'evaluator']) {
        const res = await ctx
          .client()
          .post('/auth/register', { email, displayName: 'X', password: 'password123', role });
        expect(res.status).toBe(400);
      }
      const rows: unknown[] = await ctx.dataSource.query('SELECT id FROM users WHERE email = ?', [
        email,
      ]);
      expect(rows).toHaveLength(0);
    });

    it('rejects a duplicate email with 409', async () => {
      const { user } = await registerUser(ctx);
      const res = await ctx.client().post('/auth/register', {
        email: user.email,
        displayName: 'Again',
        password: 'password123',
      });
      expect(res.status).toBe(409);
    });
  });

  describe('login', () => {
    it('accepts the right password and rejects a wrong one with the same message as an unknown email', async () => {
      const { user, password } = await registerUser(ctx);
      const client = ctx.client();
      expect((await client.post('/auth/login', { email: user.email, password })).status).toBe(200);

      const wrong = await client.post('/auth/login', {
        email: user.email,
        password: 'wrong-password',
      });
      const unknown = await client.post('/auth/login', {
        email: uniqueEmail(),
        password: 'wrong-password',
      });
      expect(wrong.status).toBe(401);
      expect(unknown.status).toBe(401);
      expect((wrong.body as { message: string }).message).toBe(
        (unknown.body as { message: string }).message,
      );
    });
  });

  describe('refresh tokens', () => {
    it('rotate on every use; the access token works on /me', async () => {
      const { tokens } = await registerUser(ctx);
      const client = ctx.client();
      const res = await client.post('/auth/refresh', { refreshToken: tokens.refreshToken });
      expect(res.status).toBe(200);
      const next = res.body as TokenPairBody;
      expect(next.refreshToken).not.toBe(tokens.refreshToken);
      expect((await client.get('/me', next.accessToken)).status).toBe(200);
    });

    it('reusing an old refresh token revokes the whole session', async () => {
      const { tokens } = await registerUser(ctx);
      const client = ctx.client();
      const next = (await client.post('/auth/refresh', { refreshToken: tokens.refreshToken }))
        .body as TokenPairBody;
      expect(
        (await client.post('/auth/refresh', { refreshToken: tokens.refreshToken })).status,
      ).toBe(401);
      expect((await client.post('/auth/refresh', { refreshToken: next.refreshToken })).status).toBe(
        401,
      );
    });

    it('logout ends the session', async () => {
      const { tokens } = await registerUser(ctx);
      const client = ctx.client();
      expect(
        (await client.post('/auth/logout', { refreshToken: tokens.refreshToken })).status,
      ).toBe(204);
      expect(
        (await client.post('/auth/refresh', { refreshToken: tokens.refreshToken })).status,
      ).toBe(401);
    });

    it('stores only hashes of refresh tokens', async () => {
      const { user, tokens } = await registerUser(ctx);
      const rows: { token_hash: string }[] = await ctx.dataSource.query(
        'SELECT token_hash FROM refresh_tokens WHERE user_id = ?',
        [user.id],
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]?.token_hash).toMatch(/^[0-9a-f]{64}$/);
      expect(rows[0]?.token_hash).not.toBe(tokens.refreshToken);
    });
  });

  describe('password reset with an emailed code', () => {
    it('full flow: the code arrives by email only, resets the password and ends old sessions', async () => {
      const { user, tokens } = await registerUser(ctx, 'old-password');
      const client = ctx.client();

      const forgot = await client.post('/auth/password/forgot', { email: user.email });
      expect(forgot.status).toBe(202);
      const code = ctx.mail.lastCodeFor(user.email);
      expect(code).toMatch(/^\d{6}$/);
      expect(JSON.stringify(forgot.body)).not.toContain(code ?? 'no-code');

      const stored: { code_hash: string }[] = await ctx.dataSource.query(
        'SELECT code_hash FROM password_reset_codes WHERE user_id = ?',
        [user.id],
      );
      expect(stored[0]?.code_hash).toMatch(/^[0-9a-f]{64}$/);

      const reset = await client.post('/auth/password/reset', {
        email: user.email,
        code,
        newPassword: 'new-password',
      });
      expect(reset.status).toBe(204);

      expect((await client.get('/me', tokens.accessToken)).status).toBe(401);
      expect(
        (await client.post('/auth/refresh', { refreshToken: tokens.refreshToken })).status,
      ).toBe(401);
      expect(
        (await client.post('/auth/login', { email: user.email, password: 'old-password' })).status,
      ).toBe(401);
      expect(
        (await client.post('/auth/login', { email: user.email, password: 'new-password' })).status,
      ).toBe(200);
    });

    it('answers 202 for unknown emails and sends nothing', async () => {
      const email = uniqueEmail();
      const res = await ctx.client().post('/auth/password/forgot', { email });
      expect(res.status).toBe(202);
      expect(ctx.mail.countFor(email)).toBe(0);
    });

    it('a code stops working after 5 wrong tries', async () => {
      const { user } = await registerUser(ctx);
      await ctx.client().post('/auth/password/forgot', { email: user.email });
      const code = ctx.mail.lastCodeFor(user.email) ?? '';
      const wrong = code === '000000' ? '111111' : '000000';
      const client = ctx.client();
      for (let i = 0; i < 5; i += 1) {
        const res = await client.post('/auth/password/reset', {
          email: user.email,
          code: wrong,
          newPassword: 'whatever-pass',
        });
        expect(res.status).toBe(400);
      }
      const late = await ctx
        .client()
        .post('/auth/password/reset', { email: user.email, code, newPassword: 'whatever-pass' });
      expect(late.status).toBe(400);
    });
  });
});
