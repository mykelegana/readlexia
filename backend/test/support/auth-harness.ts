import { JwtService } from '@nestjs/jwt';
import { EntityTarget } from 'typeorm';
import { AuthService } from '../../src/auth/auth.service';
import { PasswordResetCode } from '../../src/auth/entities/password-reset-code.entity';
import { RefreshToken } from '../../src/auth/entities/refresh-token.entity';
import { PasswordHasher } from '../../src/auth/password-hasher.service';
import { PasswordResetService } from '../../src/auth/password-reset.service';
import { TokenService } from '../../src/auth/token.service';
import { AppConfig } from '../../src/config/app-config';
import { MeService } from '../../src/users/me.service';
import { User } from '../../src/users/user.entity';
import { fakeDataSource, InMemoryRepository, RepositorySource } from './in-memory-repository';
import { RecordingMailSender } from './recording-mail-sender';
import { testConfig } from './test-config';

/** Real services wired to in-memory repositories (no database). */
export function buildAuthHarness(configOverrides: Partial<AppConfig> = {}) {
  const config = testConfig(configOverrides);
  const users = new InMemoryRepository<User>('id', ['email']);
  const refreshTokens = new InMemoryRepository<RefreshToken>('id', ['tokenHash']);
  const resetCodes = new InMemoryRepository<PasswordResetCode>('userId');
  const repositories = new Map<EntityTarget<object>, RepositorySource>([
    [User, users],
    [RefreshToken, refreshTokens],
    [PasswordResetCode, resetCodes],
  ]);
  const dataSource = fakeDataSource(repositories);
  const mail = new RecordingMailSender();
  const hasher = new PasswordHasher(config);
  const jwt = new JwtService();
  const tokens = new TokenService(jwt, refreshTokens.asRepository(), users.asRepository(), config);
  const auth = new AuthService(users.asRepository(), hasher, tokens);
  const passwordReset = new PasswordResetService(
    users.asRepository(),
    resetCodes.asRepository(),
    dataSource,
    mail,
    config,
    hasher,
    tokens,
  );
  const me = new MeService(users.asRepository(), dataSource, hasher, tokens);
  return {
    config,
    users,
    refreshTokens,
    resetCodes,
    mail,
    hasher,
    jwt,
    tokens,
    auth,
    passwordReset,
    me,
  };
}

export type AuthHarness = ReturnType<typeof buildAuthHarness>;
