import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Skill } from '../content/skill.entity';
import { WordBankItem } from '../content/word-bank-item.entity';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

export const EXERCISE_TYPES = [
  'phoneme_segmentation',
  'sound_blending',
  'syllable_types',
  'pseudo_word_decoding',
] as const;
export type ExerciseType = (typeof EXERCISE_TYPES)[number];

/** EXERCISE_ATTEMPT (Figure 6): one answer, with response time and replay count. */
@Entity('exercise_attempts')
@Index('IDX_exercise_attempts_user_skill', ['userId', 'skillId'])
export class ExerciseAttempt extends SyncedEntity {
  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'skill_id', type: 'int', unsigned: true })
  skillId!: number;

  @ManyToOne(() => Skill, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'skill_id' })
  skill?: Skill;

  @Column({ name: 'word_item_id', type: 'int', unsigned: true })
  wordItemId!: number;

  @ManyToOne(() => WordBankItem, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'word_item_id' })
  wordItem?: WordBankItem;

  @Column({ name: 'exercise_type', type: 'enum', enum: EXERCISE_TYPES })
  exerciseType!: ExerciseType;

  @Column({ name: 'is_correct', type: 'boolean' })
  isCorrect!: boolean;

  @Column({ name: 'response_time_ms', type: 'int', unsigned: true })
  responseTimeMs!: number;

  @Column({ name: 'replay_count', type: 'smallint', unsigned: true, default: 0 })
  replayCount!: number;
}
