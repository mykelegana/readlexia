import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CREATED_AT, UPDATED_AT } from '../database/timestamps';
import { User } from '../users/user.entity';
import { REVIEW_STATUSES, ReviewStatus } from './review-status';

/**
 * SKILL (Figure 6): the five ordered phonics skills with their BKT parameters.
 * Ids are fixed so the app's bundled copy and the server agree. The review columns
 * cover Safeguard 4 (the skill order is evaluator-reviewed content).
 */
@Entity('skills')
export class Skill {
  @PrimaryColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'level_no', type: 'tinyint', unsigned: true })
  levelNo!: number;

  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ name: 'order_index', type: 'smallint', unsigned: true, unique: true })
  orderIndex!: number;

  @Column({ name: 'p_init', type: 'double' })
  pInit!: number;

  @Column({ name: 'p_learn', type: 'double' })
  pLearn!: number;

  @Column({ name: 'p_slip', type: 'double' })
  pSlip!: number;

  @Column({ name: 'p_guess', type: 'double' })
  pGuess!: number;

  @Column({ name: 'review_status', type: 'enum', enum: REVIEW_STATUSES, default: 'pending' })
  reviewStatus!: ReviewStatus;

  @Column({ name: 'reviewed_by', type: 'char', length: 36, nullable: true })
  reviewedById!: string | null;

  @ManyToOne(() => User, { onDelete: 'SET NULL', nullable: true })
  @JoinColumn({ name: 'reviewed_by' })
  reviewedBy?: User | null;

  @Column({ name: 'reviewed_at', type: 'datetime', precision: 3, nullable: true })
  reviewedAt!: Date | null;

  @Column({ name: 'content_version', type: 'int', unsigned: true, default: 1 })
  contentVersion!: number;

  @CreateDateColumn(CREATED_AT)
  createdAt!: Date;

  @UpdateDateColumn(UPDATED_AT)
  updatedAt!: Date;
}
