import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { User } from '../../users/user.entity';

/**
 * Auth support table (not in Figure 6, see docs/DEVIATIONS.md). At most one active
 * code per user, keyed by user_id so lookup never scans other users. The code is
 * stored as an HMAC-SHA256 digest keyed with RESET_CODE_SECRET, never in plain text.
 */
@Entity('password_reset_codes')
export class PasswordResetCode {
  @PrimaryColumn({ name: 'user_id', type: 'char', length: 36 })
  userId!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'code_hash', type: 'char', length: 64 })
  codeHash!: string;

  @Column({ name: 'expires_at', type: 'datetime', precision: 3 })
  expiresAt!: Date;

  @Column({ type: 'tinyint', unsigned: true, default: 0 })
  attempts!: number;

  /** Set explicitly on every new code; used for the resend cooldown. */
  @Column({ name: 'created_at', type: 'datetime', precision: 3 })
  createdAt!: Date;
}
