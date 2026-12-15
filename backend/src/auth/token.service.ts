import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes, randomUUID } from 'crypto';
import { EntityManager, IsNull, Repository } from 'typeorm';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { User } from '../users/user.entity';
import { RefreshToken } from './entities/refresh-token.entity';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
  /** Access token lifetime in seconds. */
  expiresIn: number;
}

export interface AccessTokenPayload {
  sub: string;
  ver: number;
  typ: 'access';
}

const DAY_MS = 24 * 60 * 60 * 1000;
const INVALID_REFRESH = 'Your session has ended. Please log in again.';

export function hashRefreshToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

function isAccessTokenPayload(value: unknown): value is AccessTokenPayload {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.sub === 'string' &&
    typeof candidate.ver === 'number' &&
    candidate.typ === 'access'
  );
}

/**
 * Access tokens: short-lived JWTs carrying the account id and token_version.
 * Refresh tokens: opaque random strings for the mobile app, stored only as a
 * SHA-256 hash, rotated on every use, with reuse detection per token family.
 */
@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    @InjectRepository(RefreshToken) private readonly refreshTokens: Repository<RefreshToken>,
    @InjectRepository(User) private readonly users: Repository<User>,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
  ) {}

  /** Starts a new session (new refresh token family). */
  async issueTokens(user: User, manager?: EntityManager): Promise<TokenPair> {
    const refreshToken = await this.createRefreshToken(user.id, randomUUID(), manager);
    return { ...(await this.signAccessToken(user)), refreshToken };
  }

  async verifyAccessToken(token: string): Promise<AccessTokenPayload> {
    let payload: unknown;
    try {
      payload = await this.jwtService.verifyAsync<object>(token, {
        secret: this.config.jwt.accessSecret,
        algorithms: ['HS256'],
      });
    } catch {
      throw new UnauthorizedException();
    }
    if (!isAccessTokenPayload(payload)) {
      throw new UnauthorizedException();
    }
    return payload;
  }

  /**
   * Exchanges a refresh token for a new pair. A token that was already used
   * revokes its whole family (it was probably stolen).
   */
  async rotate(rawToken: string): Promise<TokenPair> {
    const now = new Date();
    const current = await this.refreshTokens.findOne({
      where: { tokenHash: hashRefreshToken(rawToken) },
    });
    if (!current) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (current.revokedAt !== null) {
      await this.revokeFamily(current.familyId);
      throw new UnauthorizedException(INVALID_REFRESH);
    }
    if (current.expiresAt.getTime() <= now.getTime()) {
      throw new UnauthorizedException(INVALID_REFRESH);
    }

    const user = await this.users.findOne({ where: { id: current.userId } });
    if (!user || !user.isActive) {
      await this.revokeFamily(current.familyId);
      throw new UnauthorizedException(INVALID_REFRESH);
    }

    // Atomic claim: only one concurrent request can rotate this token.
    const claimed = await this.refreshTokens.update(
      { id: current.id, revokedAt: IsNull() },
      { revokedAt: now },
    );
    if (claimed.affected !== 1) {
      await this.revokeFamily(current.familyId);
      throw new UnauthorizedException(INVALID_REFRESH);
    }

    const next = await this.createRefreshTokenRecord(current.userId, current.familyId);
    await this.refreshTokens.update({ id: current.id }, { replacedById: next.record.id });
    return { ...(await this.signAccessToken(user)), refreshToken: next.raw };
  }

  /** Logout: ends the session that this refresh token belongs to. Unknown tokens are ignored. */
  async revoke(rawToken: string): Promise<void> {
    const current = await this.refreshTokens.findOne({
      where: { tokenHash: hashRefreshToken(rawToken) },
    });
    if (current) {
      await this.revokeFamily(current.familyId);
    }
  }

  /** Ends every session of the account (password change, reset, deactivation). */
  async revokeAllForUser(userId: string, manager?: EntityManager): Promise<void> {
    const repo = manager ? manager.getRepository(RefreshToken) : this.refreshTokens;
    await repo.update({ userId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private async revokeFamily(familyId: string): Promise<void> {
    await this.refreshTokens.update({ familyId, revokedAt: IsNull() }, { revokedAt: new Date() });
  }

  private async signAccessToken(user: User): Promise<Omit<TokenPair, 'refreshToken'>> {
    const payload: AccessTokenPayload = { sub: user.id, ver: user.tokenVersion, typ: 'access' };
    const accessToken = await this.jwtService.signAsync(payload, {
      secret: this.config.jwt.accessSecret,
      algorithm: 'HS256',
      expiresIn: this.config.jwt.accessTtlSeconds,
    });
    return { accessToken, expiresIn: this.config.jwt.accessTtlSeconds };
  }

  private async createRefreshToken(
    userId: string,
    familyId: string,
    manager?: EntityManager,
  ): Promise<string> {
    const created = await this.createRefreshTokenRecord(userId, familyId, manager);
    return created.raw;
  }

  private async createRefreshTokenRecord(
    userId: string,
    familyId: string,
    manager?: EntityManager,
  ): Promise<{ raw: string; record: RefreshToken }> {
    const repo = manager ? manager.getRepository(RefreshToken) : this.refreshTokens;
    const raw = randomBytes(32).toString('base64url');
    const record = repo.create({
      id: randomUUID(),
      userId,
      familyId,
      tokenHash: hashRefreshToken(raw),
      expiresAt: new Date(Date.now() + this.config.refreshTokenTtlDays * DAY_MS),
      revokedAt: null,
      replacedById: null,
    });
    await repo.insert(record);
    return { raw, record };
  }
}
