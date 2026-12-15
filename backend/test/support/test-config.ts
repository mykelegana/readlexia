import { AppConfig } from '../../src/config/app-config';

/** Fixed, non-secret values for tests only. bcrypt rounds are low to keep tests fast. */
export function testConfig(overrides: Partial<AppConfig> = {}): AppConfig {
  return {
    nodeEnv: 'test',
    port: 0,
    db: {
      host: '127.0.0.1',
      port: 3306,
      username: 'root',
      password: '',
      database: 'readlexia_test',
    },
    jwt: { accessSecret: 'test-access-secret-0123456789abcdef0123', accessTtlSeconds: 900 },
    refreshTokenTtlDays: 30,
    resetCodeSecret: 'test-reset-secret-0123456789abcdef01234',
    bcryptRounds: 4,
    mail: { provider: 'console', fromEmail: '', fromName: 'Readlexia', brevoApiKey: null },
    corsOrigins: [],
    trustProxy: 1,
    ...overrides,
  };
}

/** The same values as environment variables (for tests that boot the whole app). */
export function testEnv(database: string, port: number): Record<string, string> {
  return {
    NODE_ENV: 'test',
    DB_HOST: process.env.TEST_DB_HOST ?? '127.0.0.1',
    DB_PORT: String(port),
    DB_USERNAME: process.env.TEST_DB_USERNAME ?? 'root',
    DB_PASSWORD: process.env.TEST_DB_PASSWORD ?? '',
    DB_DATABASE: database,
    JWT_ACCESS_SECRET: 'test-access-secret-0123456789abcdef0123',
    RESET_CODE_SECRET: 'test-reset-secret-0123456789abcdef01234',
    BCRYPT_ROUNDS: '4',
    MAIL_PROVIDER: 'console',
    TRUST_PROXY: '1',
  };
}
