import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from '../common/decorators/public.decorator';
import { AuthResult, AuthService } from './auth.service';
import {
  ForgotPasswordDto,
  LoginDto,
  RefreshTokenDto,
  RegisterDto,
  ResetPasswordDto,
} from './dto/auth.dto';
import { PasswordResetService } from './password-reset.service';
import { TokenPair, TokenService } from './token.service';

const MINUTE = 60_000;

/** Strict per-IP limits on the endpoints that attackers would brute-force. */
export const AUTH_LIMITS = {
  register: { limit: 3, ttl: MINUTE },
  login: { limit: 5, ttl: MINUTE },
  refresh: { limit: 20, ttl: MINUTE },
  forgot: { limit: 3, ttl: 15 * MINUTE },
  reset: { limit: 5, ttl: 15 * MINUTE },
} as const;

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly auth: AuthService,
    private readonly tokens: TokenService,
    private readonly passwordReset: PasswordResetService,
  ) {}

  @Throttle({ default: AUTH_LIMITS.register })
  @Post('register')
  register(@Body() body: RegisterDto): Promise<AuthResult> {
    return this.auth.register(body);
  }

  @Throttle({ default: AUTH_LIMITS.login })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(@Body() body: LoginDto): Promise<AuthResult> {
    return this.auth.login(body);
  }

  @Throttle({ default: AUTH_LIMITS.refresh })
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  refresh(@Body() body: RefreshTokenDto): Promise<TokenPair> {
    return this.tokens.rotate(body.refreshToken);
  }

  @Throttle({ default: AUTH_LIMITS.refresh })
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Body() body: RefreshTokenDto): Promise<void> {
    await this.tokens.revoke(body.refreshToken);
  }

  @Throttle({ default: AUTH_LIMITS.forgot })
  @Post('password/forgot')
  @HttpCode(HttpStatus.ACCEPTED)
  async forgotPassword(@Body() body: ForgotPasswordDto): Promise<{ message: string }> {
    await this.passwordReset.requestCode(body.email);
    return {
      message:
        'If an account uses this email, a 6-digit code is on its way. It expires in 15 minutes.',
    };
  }

  @Throttle({ default: AUTH_LIMITS.reset })
  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(@Body() body: ResetPasswordDto): Promise<void> {
    await this.passwordReset.resetPassword(body.email, body.code, body.newPassword);
  }
}
