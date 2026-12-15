import { Column, Entity, JoinColumn, ManyToOne } from 'typeorm';
import { Skill } from '../content/skill.entity';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

/** GENERATED_PASSAGE (Figure 6): an AI-made decodable passage and its word-check result. */
@Entity('generated_passages')
export class GeneratedPassage extends SyncedEntity {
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

  @Column({ name: 'passage_text', type: 'text' })
  passageText!: string;

  @Column({ name: 'passed_word_check', type: 'boolean' })
  passedWordCheck!: boolean;
}
