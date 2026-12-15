import { INestApplication } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import request from 'supertest';
import { App } from 'supertest/types';
import { AuthHarness, buildAuthHarness } from '../../test/support/auth-harness';
import { configureApp } from '../app.setup';
import { DEFAULT_RATE_LIMIT } from '../app.module';
import { AUTH_LIMITS, AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetService } from './password-reset.service';
import { TokenService } from './token.service';

/**
 * HTTP-level tests of the auth controller with the real validation pipe, error
 * filter and rate limiter, backed by in-memory repositories (no database).
 */
describe('AuthController (HTTP, no database)', () => {
  let h: AuthHarness;
  let app: INestApplication<App>;
  let ip = 0;
  // Each test uses its own client IP so rate-limit buckets do not leak between tests.
  const nextIp = () => `10.0.0.${(ip += 1)}`;

  beforeEach(async () => {
    h = buildAuthHarness();
    const moduleRef = await Test.createTestingModule({
      imports: [ThrottlerModule.forRoot([DEFAULT_RATE_LIMIT])],
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: h.auth },
        { provide: TokenService, useValue: h.tokens },
        { provide: PasswordResetService, useValue: h.passwordReset },
        { provide: APP_GUARD, useClass: ThrottlerGuard },
      ],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app, h.config);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  const post = (path: string, body: object, clientIp: string) =>
    request(app.getHttpServer()).post(path).set('X-Forwarded-For', clientIp).send(body);

  it('sign-up rejects a "role" field (400) and creates nothing', async () => {
    const res = await post(
      '/auth/register',
      { email: 'x@example.com', displayName: 'X', password: 'password123', role: 'admin' },
      nextIp(),
    );
    expect(res.status).toBe(400);
    expect(h.users.rows).toHaveLength(0);
  });

  it('sign-up validates input', async () => {
    const res = await post(
      '/auth/register',
      { email: 'not-an-email', displayName: '', password: 'short' },
      nextIp(),
    );
    expect(res.status).toBe(400);
  });

  it(`login allows ${AUTH_LIMITS.login.limit} tries per minute per IP, then answers 429`, async () => {
    const clientIp = nextIp();
    for (let i = 0; i < AUTH_LIMITS.login.limit; i += 1) {
      const res = await post(
        '/auth/login',
        { email: 'a@example.com', password: 'wrong-password' },
        clientIp,
      );
      expect(res.status).toBe(401);
    }
    const blocked = await post(
      '/auth/login',
      { email: 'a@example.com', password: 'wrong-password' },
      clientIp,
    );
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({
      message: 'Too many tries. Please wait a little and try again.',
    });

    const otherIp = await post(
      '/auth/login',
      { email: 'a@example.com', password: 'wrong-password' },
      nextIp(),
    );
    expect(otherIp.status).toBe(401);
  });

  it(`register is limited to ${AUTH_LIMITS.register.limit} per minute per IP`, async () => {
    const clientIp = nextIp();
    for (let i = 0; i < AUTH_LIMITS.register.limit; i += 1) {
      const res = await post(
        '/auth/register',
        { email: `user${i}@example.com`, displayName: 'U', password: 'password123' },
        clientIp,
      );
      expect(res.status).toBe(201);
    }
    const blocked = await post(
      '/auth/register',
      { email: 'late@example.com', displayName: 'U', password: 'password123' },
      clientIp,
    );
    expect(blocked.status).toBe(429);
  });

  it(`forgot-password is limited to ${AUTH_LIMITS.forgot.limit} per 15 minutes and never returns a code`, async () => {
    const clientIp = nextIp();
    for (let i = 0; i < AUTH_LIMITS.forgot.limit; i += 1) {
      const res = await post('/auth/password/forgot', { email: 'someone@example.com' }, clientIp);
      expect(res.status).toBe(202);
      expect(JSON.stringify(res.body)).not.toMatch(/\d{6}|token|code"/i);
    }
    const blocked = await post('/auth/password/forgot', { email: 'someone@example.com' }, clientIp);
    expect(blocked.status).toBe(429);
  });

  it(`password reset is limited to ${AUTH_LIMITS.reset.limit} per 15 minutes`, async () => {
    const clientIp = nextIp();
    const body = { email: 'someone@example.com', code: '123456', newPassword: 'new password' };
    for (let i = 0; i < AUTH_LIMITS.reset.limit; i += 1) {
      expect((await post('/auth/password/reset', body, clientIp)).status).toBe(400);
    }
    expect((await post('/auth/password/reset', body, clientIp)).status).toBe(429);
  });
});
