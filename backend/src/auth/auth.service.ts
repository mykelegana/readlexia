import {
  ConflictException,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { isDuplicateEntryError } from '../common/db-errors';
import { User } from '../users/user.entity';
import { toUserView, UserView } from '../users/user.view';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { normalizeEmail } from './email';
import { PasswordHasher } from './password-hasher.service';
import { TokenPair, TokenService } from './token.service';

export interface AuthResult {
  user: UserView;
  tokens: TokenPair;
}

export const EMAIL_TAKEN = 'An account with this email already exists.';
const BAD_CREDENTIALS = 'Email or password is incorrect.';
export const ACCOUNT_INACTIVE = 'This account is not active. Please contact the Readlexia team.';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private readonly users: Repository<User>,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Sign-up always creates a normal "user" account, whatever the input contains. */
  async register(input: RegisterDto): Promise<AuthResult> {
    const email = normalizeEmail(input.email);
    if (await this.users.exists({ where: { email } })) {
      throw new ConflictException(EMAIL_TAKEN);
    }
    const user = this.users.create({
      id: randomUUID(),
      email,
      displayName: input.displayName.trim(),
      passwordHash: await this.hasher.hash(input.password),
      role: 'user',
      isActive: true,
      consentGiven: false,
      lastSyncAt: null,
      tokenVersion: 0,
    });
    try {
      await this.users.insert(user);
    } catch (error) {
      if (isDuplicateEntryError(error)) throw new ConflictException(EMAIL_TAKEN);
      throw error;
    }
    const saved = await this.users.findOneOrFail({ where: { id: user.id } });
    return { user: toUserView(saved), tokens: await this.tokens.issueTokens(saved) };
  }

  async login(input: LoginDto): Promise<AuthResult> {
    const user = await this.users.findOne({ where: { email: normalizeEmail(input.email) } });
    if (!user) {
      await this.hasher.verifyAgainstDummy(input.password);
      throw new UnauthorizedException(BAD_CREDENTIALS);
    }
    if (!(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new UnauthorizedException(BAD_CREDENTIALS);
    }
    if (!user.isActive) {
      throw new ForbiddenException(ACCOUNT_INACTIVE);
    }
    return { user: toUserView(user), tokens: await this.tokens.issueTokens(user) };
  }
}
