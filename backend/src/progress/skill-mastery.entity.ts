import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { Skill } from '../content/skill.entity';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

export const MASTERY_STATUSES = ['locked', 'practicing', 'mastered', 'review'] as const;
export type MasteryStatus = (typeof MASTERY_STATUSES)[number];

/** SKILL_MASTERY (Figure 6): the BKT estimate P(L) per user and skill. */
@Entity('skill_mastery')
@Index('UQ_skill_mastery_user_skill', ['userId', 'skillId'], { unique: true })
export class SkillMastery extends SyncedEntity {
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

  @Column({ name: 'p_known', type: 'double' })
  pKnown!: number;

  @Column({ type: 'enum', enum: MASTERY_STATUSES, default: 'locked' })
  status!: MasteryStatus;

  @Column({ name: 'attempt_count', type: 'int', unsigned: true, default: 0 })
  attemptCount!: number;
}
