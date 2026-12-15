import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { DataSource, LessThan, Repository } from 'typeorm';
import { APP_CONFIG, AppConfig } from '../config/app-config';
import { MAIL_SENDER, MailSender } from '../mail/mail-sender';
import { User } from '../users/user.entity';
import { normalizeEmail } from './email';
import { PasswordResetCode } from './entities/password-reset-code.entity';
import { PasswordHasher } from './password-hasher.service';
import { TokenService } from './token.service';

export const RESET_CODE_TTL_MS = 15 * 60 * 1000;
export const RESET_CODE_MAX_ATTEMPTS = 5;
export const RESET_CODE_RESEND_COOLDOWN_MS = 60 * 1000;

const INVALID_CODE = 'That code is not valid or has expired. Please request a new code.';

/**
 * Password reset with a 6-digit code sent by email. The code is never returned by
 * the API. It is stored as an HMAC digest, expires after 15 minutes, allows at most
 * 5 wrong tries, and is looked up by user id (one row per user).
 */
@Injectable()
export class PasswordResetService {
  private readonly logger = new Logger(PasswordResetService.name);

  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectRepository(PasswordResetCode) private readonly codes: Repository<PasswordResetCode>,
    @InjectDataSource() private readonly dataSource: DataSource,
    @Inject(MAIL_SENDER) private readonly mail: MailSender,
    @Inject(APP_CONFIG) private readonly config: AppConfig,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /**
   * Always resolves the same way, whether or not the email has an account, so the
   * response does not reveal which emails are registered.
   */
  async requestCode(rawEmail: string): Promise<void> {
    const user = await this.users.findOne({ where: { email: normalizeEmail(rawEmail) } });
    if (!user || !user.isActive) {
      return;
    }

    const now = Date.now();
    const existing = await this.codes.findOne({ where: { userId: user.id } });
    if (existing && now - existing.createdAt.getTime() < RESET_CODE_RESEND_COOLDOWN_MS) {
      return;
    }

    const code = randomInt(0, 1_000_000).toString().padStart(6, '0');
    await this.codes.save(
      this.codes.create({
        userId: user.id,
        codeHash: this.hashCode(user.id, code),
        expiresAt: new Date(now + RESET_CODE_TTL_MS),
        attempts: 0,
        createdAt: new Date(now),
      }),
    );

    try {
      await this.mail.send({
        to: user.email,
        subject: 'Your Readlexia password reset code',
        text:
          `Your Readlexia password reset code is ${code}.\n\n` +
          'It expires in 15 minutes. If you did not ask to reset your password, you can ignore this email.',
      });
    } catch (error) {
      // Not rethrown on purpose: an error response here would reveal that the email
      // has an account. The failure is logged (user id only) for the team to fix.
      const reason = error instanceof Error ? error.message : 'unknown error';
      this.logger.error(`Could not send reset code to user ${user.id}: ${reason}`);
    }
  }

  async resetPassword(rawEmail: string, code: string, newPassword: string): Promise<void> {
    const user = await this.users.findOne({ where: { email: normalizeEmail(rawEmail) } });
    if (!user || !user.isActive) {
      throw new BadRequestException(INVALID_CODE);
    }
    const record = await this.codes.findOne({ where: { userId: user.id } });
    if (!record) {
      throw new BadRequestException(INVALID_CODE);
    }
    if (record.expiresAt.getTime() <= Date.now() || record.attempts >= RESET_CODE_MAX_ATTEMPTS) {
      await this.codes.delete({ userId: user.id });
      throw new BadRequestException(INVALID_CODE);
    }

    // Claim one attempt atomically before comparing, so parallel guesses cannot
    // exceed the limit.
    const claimed = await this.codes.update(
      { userId: user.id, attempts: LessThan(RESET_CODE_MAX_ATTEMPTS) },
      { attempts: () => 'attempts + 1' },
    );
    if (claimed.affected !== 1) {
      await this.codes.delete({ userId: user.id });
      throw new BadRequestException(INVALID_CODE);
    }

    if (!this.codeMatches(record.codeHash, this.hashCode(user.id, code))) {
      if (record.attempts + 1 >= RESET_CODE_MAX_ATTEMPTS) {
        await this.codes.delete({ userId: user.id });
      }
      throw new BadRequestException(INVALID_CODE);
    }

    const passwordHash = await this.hasher.hash(newPassword);
    await this.dataSource.transaction(async (manager) => {
      await manager
        .getRepository(User)
        .update({ id: user.id }, { passwordHash, tokenVersion: user.tokenVersion + 1 });
      await manager.getRepository(PasswordResetCode).delete({ userId: user.id });
      await this.tokens.revokeAllForUser(user.id, manager);
    });
  }

  private hashCode(userId: string, code: string): string {
    return createHmac('sha256', this.config.resetCodeSecret)
      .update(`${userId}:${code}`)
      .digest('hex');
  }

  private codeMatches(storedHex: string, candidateHex: string): boolean {
    const stored = Buffer.from(storedHex, 'hex');
    const candidate = Buffer.from(candidateHex, 'hex');
    return stored.length === candidate.length && timingSafeEqual(stored, candidate);
  }
}
