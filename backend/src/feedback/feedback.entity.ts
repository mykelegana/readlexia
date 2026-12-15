import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

export const FEEDBACK_CATEGORIES = ['question', 'problem', 'idea', 'other'] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];

export const FEEDBACK_STATUSES = ['new', 'in_progress', 'resolved'] as const;
export type FeedbackStatus = (typeof FEEDBACK_STATUSES)[number];

/**
 * FEEDBACK (revised Figure 6). user_id is null for guests. The id comes from the
 * phone so feedback written offline is stored once when it is finally sent.
 */
@Entity('feedback')
export class Feedback extends SyncedEntity {
  @Column({ name: 'user_id', type: 'char', length: 36, nullable: true })
  userId!: string | null;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: true })
  @JoinColumn({ name: 'user_id' })
  user?: User | null;

  @Column({ type: 'enum', enum: FEEDBACK_CATEGORIES })
  category!: FeedbackCategory;

  @Column({ type: 'text' })
  message!: string;

  @Column({ name: 'reply_email', type: 'varchar', length: 254, nullable: true })
  replyEmail!: string | null;

  @Column({ type: 'enum', enum: FEEDBACK_STATUSES, default: 'new' })
  status!: FeedbackStatus;

  @Column({ name: 'admin_note', type: 'text', nullable: true })
  adminNote!: string | null;
}
