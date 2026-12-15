import { IsBoolean, IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { IsPassword, NormalizeEmail, Trim } from '../../common/validation';

/** No role, is_active or token fields: those can never be changed through /me. */
export class UpdateMeDto {
  @IsOptional()
  @Trim()
  @IsString()
  @Length(1, 100)
  displayName?: string;

  @IsOptional()
  @NormalizeEmail()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  /** Consent for AI requests (Safeguard 2). The user can withdraw it at any time. */
  @IsOptional()
  @IsBoolean()
  consentGiven?: boolean;

  /** Required when changing the email. */
  @IsOptional()
  @IsString()
  @MaxLength(200)
  currentPassword?: string;
}

export class ChangePasswordDto {
  @IsString()
  @MaxLength(200)
  currentPassword!: string;

  @IsPassword()
  newPassword!: string;
}

export class DeleteMeDto {
  @IsString()
  @MaxLength(200)
  password!: string;
}
