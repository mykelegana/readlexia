import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import { CREATED_AT } from '../../database/timestamps';
import { User } from '../../users/user.entity';

/**
 * Auth support table (not in Figure 6, see docs/DEVIATIONS.md). Stores only the
 * SHA-256 hash of each refresh token. Tokens rotate on every use; a family groups
 * the chain so reuse of an old token can revoke the whole chain.
 */
@Entity('refresh_tokens')
@Index('IDX_refresh_tokens_family', ['familyId'])
export class RefreshToken {
  @PrimaryColumn({ type: 'char', length: 36 })
  id!: string;

  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'family_id', type: 'char', length: 36 })
  familyId!: string;

  @Column({ name: 'token_hash', type: 'char', length: 64, unique: true })
  tokenHash!: string;

  @Column({ name: 'expires_at', type: 'datetime', precision: 3 })
  expiresAt!: Date;

  @Column({ name: 'revoked_at', type: 'datetime', precision: 3, nullable: true })
  revokedAt!: Date | null;

  @Column({ name: 'replaced_by_id', type: 'char', length: 36, nullable: true })
  replacedById!: string | null;

  @CreateDateColumn(CREATED_AT)
  createdAt!: Date;
}
