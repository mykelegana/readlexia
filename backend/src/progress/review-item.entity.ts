import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { WordBankItem } from '../content/word-bank-item.entity';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

/** REVIEW_ITEM (Figure 6): spaced-repetition schedule for a missed word. */
@Entity('review_items')
@Index('UQ_review_items_user_word', ['userId', 'wordItemId'], { unique: true })
@Index('IDX_review_items_user_due', ['userId', 'dueAt'])
export class ReviewItem extends SyncedEntity {
  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'word_item_id', type: 'int', unsigned: true })
  wordItemId!: number;

  @ManyToOne(() => WordBankItem, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'word_item_id' })
  wordItem?: WordBankItem;

  @Column({ name: 'due_at', type: 'datetime', precision: 3 })
  dueAt!: Date;

  @Column({ name: 'interval_days', type: 'int', unsigned: true })
  intervalDays!: number;

  @Column({ name: 'repetition_count', type: 'int', unsigned: true, default: 0 })
  repetitionCount!: number;
}
