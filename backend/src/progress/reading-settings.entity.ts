import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { SyncedEntity } from '../database/synced-entity';
import { User } from '../users/user.entity';

export const BACKGROUND_THEMES = ['light', 'dark', 'beige', 'high_contrast'] as const;
export type BackgroundTheme = (typeof BACKGROUND_THEMES)[number];

/** READING_SETTINGS (Figure 6): one row per registered user, synced from the phone. */
@Entity('reading_settings')
@Index('UQ_reading_settings_user', ['userId'], { unique: true })
export class ReadingSettings extends SyncedEntity {
  @Column({ name: 'user_id', type: 'char', length: 36 })
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: User;

  @Column({ name: 'font_family', type: 'varchar', length: 40 })
  fontFamily!: string;

  @Column({ name: 'font_size', type: 'smallint', unsigned: true })
  fontSize!: number;

  @Column({ name: 'line_spacing', type: 'double' })
  lineSpacing!: number;

  @Column({ name: 'letter_spacing', type: 'double' })
  letterSpacing!: number;

  @Column({ name: 'word_spacing', type: 'double' })
  wordSpacing!: number;

  @Column({ name: 'background_theme', type: 'enum', enum: BACKGROUND_THEMES })
  backgroundTheme!: BackgroundTheme;

  @Column({ name: 'ruler_enabled', type: 'boolean', default: false })
  rulerEnabled!: boolean;
}
