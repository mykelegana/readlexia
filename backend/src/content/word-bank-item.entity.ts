import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CREATED_AT, UPDATED_AT } from '../database/timestamps';
import { User } from '../users/user.entity';
import { REVIEW_STATUSES, ReviewStatus } from './review-status';
import { Skill } from './skill.entity';

/** WORD_BANK_ITEM (Figure 6): real words, pseudo-words and high-frequency words per skill. */
@Entity('word_bank_items')
@Index('UQ_word_bank_items_skill_word', ['skillId', 'word'], { unique: true })
export class WordBankItem {
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true })
  id!: number;

  @Column({ name: 'skill_id', type: 'int', unsigned: true })
  skillId!: number;

  @ManyToOne(() => Skill, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'skill_id' })
  skill?: Skill;

  @Column({ type: 'varchar', length: 64 })
  word!: string;

  @Column({ type: 'varchar', length: 255 })
  graphemes!: string;

  @Column({ type: 'varchar', length: 255 })
  syllables!: string;

  @Column({ name: 'is_pseudo_word', type: 'boolean', default: false })
  isPseudoWord!: boolean;

  @Column({ name: 'is_high_frequency', type: 'boolean', default: false })
  isHighFrequency!: boolean;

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
