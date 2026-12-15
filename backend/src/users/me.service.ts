import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { EMAIL_TAKEN } from '../auth/auth.service';
import { normalizeEmail } from '../auth/email';
import { PasswordHasher } from '../auth/password-hasher.service';
import { TokenPair, TokenService } from '../auth/token.service';
import { isDuplicateEntryError } from '../common/db-errors';
import { ChangePasswordDto, UpdateMeDto } from './dto/me.dto';
import { User } from './user.entity';
import { toUserView, UserView } from './user.view';

const WRONG_PASSWORD = 'Your current password is not correct.';

/**
 * Self-service account endpoints. Every method takes the id of the signed-in
 * account from the access token; no method accepts another user's id.
 */
@Injectable()
export class MeService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async get(userId: string): Promise<UserView> {
    return toUserView(await this.load(userId));
  }

  async update(userId: string, input: UpdateMeDto): Promise<UserView> {
    const user = await this.load(userId);
    const changes: Partial<Pick<User, 'displayName' | 'email' | 'consentGiven'>> = {};

    if (input.displayName !== undefined) {
      changes.displayName = input.displayName.trim();
    }
    if (input.consentGiven !== undefined) {
      changes.consentGiven = input.consentGiven;
    }
    if (input.email !== undefined) {
      const email = normalizeEmail(input.email);
      if (email !== user.email) {
        if (input.currentPassword === undefined) {
          throw new BadRequestException('Enter your current password to change your email.');
        }
        await this.assertPassword(user, input.currentPassword);
        changes.email = email;
      }
    }

    if (Object.keys(changes).length > 0) {
      try {
        await this.users.update({ id: userId }, changes);
      } catch (error) {
        if (isDuplicateEntryError(error)) throw new ConflictException(EMAIL_TAKEN);
        throw error;
      }
    }
    return toUserView(await this.load(userId));
  }

  /**
   * Changes the password, ends every session (old access and refresh tokens stop
   * working) and returns a fresh token pair for this device.
   */
  async changePassword(userId: string, input: ChangePasswordDto): Promise<TokenPair> {
    const user = await this.load(userId);
    await this.assertPassword(user, input.currentPassword);
    const passwordHash = await this.hasher.hash(input.newPassword);

    return this.dataSource.transaction(async (manager) => {
      const repo = manager.getRepository(User);
      await repo.update({ id: userId }, { passwordHash, tokenVersion: user.tokenVersion + 1 });
      await this.tokens.revokeAllForUser(userId, manager);
      const updated = await repo.findOneByOrFail({ id: userId });
      return this.tokens.issueTokens(updated, manager);
    });
  }

  /**
   * Deletes the account. Foreign keys cascade, so reading settings, attempts,
   * mastery, review items, passages, feedback and sessions are deleted with it.
   */
  async deleteAccount(userId: string, password: string): Promise<void> {
    const user = await this.load(userId);
    await this.assertPassword(user, password);
    await this.users.delete({ id: userId });
  }

  private async load(userId: string): Promise<User> {
    const user = await this.users.findOne({ where: { id: userId } });
    if (!user) {
      throw new NotFoundException('Account not found.');
    }
    return user;
  }

  private async assertPassword(user: User, password: string): Promise<void> {
    if (!(await this.hasher.verify(password, user.passwordHash))) {
      throw new BadRequestException(WRONG_PASSWORD);
    }
  }
}
