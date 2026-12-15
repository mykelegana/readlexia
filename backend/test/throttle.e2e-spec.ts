import { createE2eApp, E2eContext, uniqueEmail } from './support/e2e-app';

describe('Rate limiting (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('login: 5 tries per minute per IP, then 429; another IP is not affected', async () => {
    const client = ctx.client();
    const body = { email: uniqueEmail(), password: 'wrong-password' };
    for (let i = 0; i < 5; i += 1) {
      expect((await client.post('/auth/login', body)).status).toBe(401);
    }
    expect((await client.post('/auth/login', body)).status).toBe(429);
    expect((await ctx.client().post('/auth/login', body)).status).toBe(401);
  });

  it('register: 3 per minute per IP', async () => {
    const client = ctx.client();
    for (let i = 0; i < 3; i += 1) {
      const res = await client.post('/auth/register', {
        email: uniqueEmail(),
        displayName: 'R',
        password: 'password123',
      });
      expect(res.status).toBe(201);
    }
    const blocked = await client.post('/auth/register', {
      email: uniqueEmail(),
      displayName: 'R',
      password: 'password123',
    });
    expect(blocked.status).toBe(429);
  });

  it('forgot-password: 3 per 15 minutes per IP', async () => {
    const client = ctx.client();
    for (let i = 0; i < 3; i += 1) {
      expect((await client.post('/auth/password/forgot', { email: uniqueEmail() })).status).toBe(
        202,
      );
    }
    expect((await client.post('/auth/password/forgot', { email: uniqueEmail() })).status).toBe(429);
  });
});
