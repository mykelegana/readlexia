import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailModule } from '../mail/mail.module';
import { User } from '../users/user.entity';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { PasswordResetCode } from './entities/password-reset-code.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { PasswordHasher } from './password-hasher.service';
import { PasswordResetService } from './password-reset.service';
import { TokenService } from './token.service';

@Module({
  // The secret is passed on every sign/verify call from AppConfig, so there is no
  // module-level default (and no fallback secret).
  imports: [
    TypeOrmModule.forFeature([User, RefreshToken, PasswordResetCode]),
    JwtModule.register({}),
    MailModule,
  ],
  controllers: [AuthController],
  providers: [AuthService, TokenService, PasswordResetService, PasswordHasher, JwtAuthGuard],
  exports: [TokenService, PasswordHasher, JwtAuthGuard],
})
export class AuthModule {}
