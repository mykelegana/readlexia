import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { DataSource } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/app.setup';
import { APP_CONFIG, AppConfig } from '../../src/config/app-config';
import { MAIL_SENDER } from '../../src/mail/mail-sender';
import { RecordingMailSender } from './recording-mail-sender';
import { StaffProbeController } from './staff-probe.controller';

export interface E2eContext {
  app: INestApplication<App>;
  dataSource: DataSource;
  mail: RecordingMailSender;
  /** A supertest agent for one client IP (rate limits are per IP). */
  client: (ip?: string) => Client;
}

export interface TokenPairBody {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export interface AuthBody {
  user: { id: string; email: string; displayName: string; role: string; consentGiven: boolean };
  tokens: TokenPairBody;
}

let ipCounter = 0;
/** A fresh fake client IP, so tests do not share rate-limit buckets. */
export function freshIp(): string {
  ipCounter += 1;
  return `10.${Math.floor(ipCounter / 65536) % 256}.${Math.floor(ipCounter / 256) % 256}.${ipCounter % 256}`;
}

export class Client {
  constructor(
    private readonly app: INestApplication<App>,
    readonly ip: string,
  ) {}

  private withIp(test: request.Test, token?: string): request.Test {
    const withIp = test.set('X-Forwarded-For', this.ip);
    return token ? withIp.set('Authorization', `Bearer ${token}`) : withIp;
  }

  get(path: string, token?: string): request.Test {
    return this.withIp(request(this.app.getHttpServer()).get(path), token);
  }

  post(path: string, body: object, token?: string): request.Test {
    return this.withIp(request(this.app.getHttpServer()).post(path), token).send(body);
  }

  patch(path: string, body: object, token?: string): request.Test {
    return this.withIp(request(this.app.getHttpServer()).patch(path), token).send(body);
  }

  put(path: string, body: object, token?: string): request.Test {
    return this.withIp(request(this.app.getHttpServer()).put(path), token).send(body);
  }

  delete(path: string, body: object, token?: string): request.Test {
    return this.withIp(request(this.app.getHttpServer()).delete(path), token).send(body);
  }
}

export async function createE2eApp(): Promise<E2eContext> {
  const mail = new RecordingMailSender();
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
    controllers: [StaffProbeController],
  })
    .overrideProvider(MAIL_SENDER)
    .useValue(mail)
    .compile();
  const app = moduleRef.createNestApplication<INestApplication<App>>({ logger: ['error'] });
  configureApp(app, app.get<AppConfig>(APP_CONFIG));
  await app.init();
  return {
    app,
    dataSource: app.get(DataSource),
    mail,
    client: (ip = freshIp()) => new Client(app, ip),
  };
}

let emailCounter = 0;
export function uniqueEmail(prefix = 'reader'): string {
  emailCounter += 1;
  return `${prefix}-${Date.now()}-${process.pid}-${emailCounter}@example.com`;
}

/** Registers a new account from a fresh IP and returns the response body. */
export async function registerUser(
  ctx: E2eContext,
  password = 'password123',
  email = uniqueEmail(),
): Promise<AuthBody & { password: string }> {
  const res = await ctx.client().post('/auth/register', { email, displayName: 'Reader', password });
  if (res.status !== 201) {
    throw new Error(`register failed with ${res.status}`);
  }
  return { ...(res.body as AuthBody), password };
}
