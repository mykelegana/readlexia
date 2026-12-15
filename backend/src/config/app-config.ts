import { plainToInstance } from 'class-transformer';
import {
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  MinLength,
  ValidateIf,
  validateSync,
} from 'class-validator';

export const NODE_ENVS = ['development', 'production', 'test'] as const;
export type NodeEnv = (typeof NODE_ENVS)[number];

export const MAIL_PROVIDERS = ['brevo', 'console'] as const;
export type MailProvider = (typeof MAIL_PROVIDERS)[number];

export const APP_CONFIG = Symbol('APP_CONFIG');

export interface AppConfig {
  nodeEnv: NodeEnv;
  port: number;
  db: {
    host: string;
    port: number;
    username: string;
    password: string;
    database: string;
  };
  jwt: {
    accessSecret: string;
    accessTtlSeconds: number;
  };
  refreshTokenTtlDays: number;
  resetCodeSecret: string;
  bcryptRounds: number;
  mail: {
    provider: MailProvider;
    fromEmail: string;
    fromName: string;
    brevoApiKey: string | null;
  };
  corsOrigins: string[];
  trustProxy: number;
}

/** Raw environment variables, validated with class-validator. */
class EnvironmentVariables {
  @IsIn(NODE_ENVS)
  NODE_ENV!: NodeEnv;

  @IsInt()
  @Min(1)
  @Max(65535)
  PORT: number = 3001;

  @IsString()
  @IsNotEmpty()
  DB_HOST!: string;

  @IsInt()
  @Min(1)
  @Max(65535)
  DB_PORT: number = 3306;

  @IsString()
  @IsNotEmpty()
  DB_USERNAME!: string;

  // May be empty for a local development database.
  @IsString()
  DB_PASSWORD: string = '';

  @IsString()
  @IsNotEmpty()
  DB_DATABASE!: string;

  @IsString()
  @MinLength(32)
  JWT_ACCESS_SECRET!: string;

  @IsInt()
  @Min(60)
  @Max(3600)
  JWT_ACCESS_TTL_SECONDS: number = 900;

  @IsInt()
  @Min(1)
  @Max(90)
  REFRESH_TOKEN_TTL_DAYS: number = 30;

  @IsString()
  @MinLength(32)
  RESET_CODE_SECRET!: string;

  @IsInt()
  @Min(4)
  @Max(15)
  BCRYPT_ROUNDS: number = 12;

  @IsIn(MAIL_PROVIDERS)
  MAIL_PROVIDER!: MailProvider;

  @ValidateIf((env: EnvironmentVariables) => env.MAIL_PROVIDER === 'brevo')
  @IsEmail()
  MAIL_FROM_EMAIL: string = '';

  @IsString()
  @IsNotEmpty()
  MAIL_FROM_NAME: string = 'Readlexia';

  @ValidateIf((env: EnvironmentVariables) => env.MAIL_PROVIDER === 'brevo')
  @IsString()
  @IsNotEmpty()
  BREVO_API_KEY: string = '';

  @IsOptional()
  @IsString()
  CORS_ORIGINS: string = '';

  @IsInt()
  @Min(0)
  @Max(10)
  TRUST_PROXY: number = 0;
}

const NUMERIC_KEYS = [
  'PORT',
  'DB_PORT',
  'JWT_ACCESS_TTL_SECONDS',
  'REFRESH_TOKEN_TTL_DAYS',
  'BCRYPT_ROUNDS',
  'TRUST_PROXY',
] as const;

/**
 * Validates the environment and returns a typed config. Error messages name the
 * variables that are wrong but never print their values.
 */
export function loadConfig(env: Record<string, string | undefined>): AppConfig {
  const raw: Record<string, string | number> = {};
  for (const [key, value] of Object.entries(env)) {
    if (value === undefined || value === '') continue;
    raw[key] = value;
  }
  for (const key of NUMERIC_KEYS) {
    const value = raw[key];
    if (typeof value === 'string') {
      raw[key] = /^\d+$/.test(value) ? Number(value) : value;
    }
  }

  const vars = plainToInstance(EnvironmentVariables, raw, { excludeExtraneousValues: false });
  const errors = validateSync(vars, { skipMissingProperties: false });
  const problems = errors.map((error) => error.property);

  if (vars.NODE_ENV === 'production' && vars.MAIL_PROVIDER === 'console') {
    problems.push('MAIL_PROVIDER (console is not allowed in production)');
  }
  if (problems.length > 0) {
    throw new Error(`Invalid or missing environment variables: ${problems.join(', ')}`);
  }

  return {
    nodeEnv: vars.NODE_ENV,
    port: vars.PORT,
    db: {
      host: vars.DB_HOST,
      port: vars.DB_PORT,
      username: vars.DB_USERNAME,
      password: vars.DB_PASSWORD,
      database: vars.DB_DATABASE,
    },
    jwt: {
      accessSecret: vars.JWT_ACCESS_SECRET,
      accessTtlSeconds: vars.JWT_ACCESS_TTL_SECONDS,
    },
    refreshTokenTtlDays: vars.REFRESH_TOKEN_TTL_DAYS,
    resetCodeSecret: vars.RESET_CODE_SECRET,
    bcryptRounds: vars.BCRYPT_ROUNDS,
    mail: {
      provider: vars.MAIL_PROVIDER,
      fromEmail: vars.MAIL_FROM_EMAIL,
      fromName: vars.MAIL_FROM_NAME,
      brevoApiKey: vars.BREVO_API_KEY === '' ? null : vars.BREVO_API_KEY,
    },
    corsOrigins: vars.CORS_ORIGINS.split(',')
      .map((origin) => origin.trim())
      .filter((origin) => origin.length > 0),
    trustProxy: vars.TRUST_PROXY,
  };
}
