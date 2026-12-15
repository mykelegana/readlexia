import { loadConfig } from './app-config';

const validEnv = {
  NODE_ENV: 'production',
  DB_HOST: 'db',
  DB_USERNAME: 'readlexia',
  DB_DATABASE: 'readlexia',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  RESET_CODE_SECRET: 'b'.repeat(32),
  MAIL_PROVIDER: 'brevo',
  MAIL_FROM_EMAIL: 'noreply@example.com',
  BREVO_API_KEY: 'key',
};

describe('loadConfig', () => {
  it('accepts a complete production environment and applies defaults', () => {
    const config = loadConfig(validEnv);
    expect(config.port).toBe(3001);
    expect(config.jwt.accessTtlSeconds).toBe(900);
    expect(config.bcryptRounds).toBe(12);
    expect(config.corsOrigins).toEqual([]);
  });

  it('has no fallback secrets: missing secrets fail', () => {
    const env: Record<string, string | undefined> = { ...validEnv, JWT_ACCESS_SECRET: undefined };
    expect(() => loadConfig(env)).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('rejects secrets shorter than 32 characters without printing them', () => {
    const env = { ...validEnv, RESET_CODE_SECRET: 'short-secret' };
    expect(() => loadConfig(env)).toThrow(/RESET_CODE_SECRET/);
    expect(() => loadConfig(env)).not.toThrow(/short-secret/);
  });

  it('refuses the console mail sender in production', () => {
    expect(() => loadConfig({ ...validEnv, MAIL_PROVIDER: 'console' })).toThrow(/MAIL_PROVIDER/);
  });

  it('requires a Brevo key and sender when MAIL_PROVIDER=brevo', () => {
    const env: Record<string, string | undefined> = { ...validEnv, BREVO_API_KEY: undefined };
    expect(() => loadConfig(env)).toThrow(/BREVO_API_KEY/);
  });

  it('parses CORS_ORIGINS as a list', () => {
    const config = loadConfig({
      ...validEnv,
      CORS_ORIGINS: 'https://a.example, https://b.example',
    });
    expect(config.corsOrigins).toEqual(['https://a.example', 'https://b.example']);
  });
});
