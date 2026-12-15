/**
 * Local SQLite schema. It mirrors the server tables of the paper's ERD (Figure 6) so sync
 * is simple: same table and column names, UUID primary keys made on the phone, UTC
 * timestamps as ISO text, and created_at / updated_at on every synced table.
 *
 * Differences from the server (each one logged in docs/DEVIATIONS.md):
 * - user_id is NULL while the user is a guest, and has no foreign key (there is no local USER table);
 * - synced tables have synced_at (NULL = not uploaded yet);
 * - reading_settings has the extra columns ruler_mode, ruler_height, tts_rate, show_syllables;
 * - word_bank_items keeps its graphemes (with sounds) and syllable types as JSON.
 *
 * Migrations only ever move forward. Never edit one that has shipped: add a new one.
 */
export interface Migration {
  readonly version: number;
  readonly name: string;
  readonly statements: readonly string[];
}

const REVIEW_STATUS = "('pending', 'approved', 'rejected')";

export const MIGRATIONS: readonly Migration[] = [
  {
    version: 1,
    name: 'initial-schema',
    statements: [
      `CREATE TABLE app_meta (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE skills (
        id INTEGER PRIMARY KEY NOT NULL,
        level_no INTEGER NOT NULL,
        name TEXT NOT NULL,
        order_index INTEGER NOT NULL UNIQUE,
        p_init REAL NOT NULL,
        p_learn REAL NOT NULL,
        p_slip REAL NOT NULL,
        p_guess REAL NOT NULL,
        review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ${REVIEW_STATUS}),
        reviewed_by TEXT,
        reviewed_at TEXT,
        content_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      )`,
      `CREATE TABLE word_bank_items (
        id INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL,
        item_key TEXT NOT NULL UNIQUE,
        skill_id INTEGER NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
        word TEXT NOT NULL,
        graphemes TEXT NOT NULL,
        syllables TEXT NOT NULL,
        syllable_types TEXT,
        is_pseudo_word INTEGER NOT NULL DEFAULT 0 CHECK (is_pseudo_word IN (0, 1)),
        is_high_frequency INTEGER NOT NULL DEFAULT 0 CHECK (is_high_frequency IN (0, 1)),
        review_status TEXT NOT NULL DEFAULT 'pending' CHECK (review_status IN ${REVIEW_STATUS}),
        reviewed_by TEXT,
        reviewed_at TEXT,
        content_version INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        UNIQUE (skill_id, word)
      )`,
      `CREATE TABLE reading_settings (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        font_family TEXT NOT NULL,
        font_size INTEGER NOT NULL,
        line_spacing REAL NOT NULL,
        letter_spacing REAL NOT NULL,
        word_spacing REAL NOT NULL,
        background_theme TEXT NOT NULL CHECK (background_theme IN ('light', 'dark', 'beige', 'high_contrast')),
        ruler_enabled INTEGER NOT NULL DEFAULT 0 CHECK (ruler_enabled IN (0, 1)),
        ruler_mode TEXT NOT NULL DEFAULT 'finger' CHECK (ruler_mode IN ('finger', 'line')),
        ruler_height INTEGER NOT NULL DEFAULT 60,
        tts_rate REAL NOT NULL DEFAULT 1,
        show_syllables INTEGER NOT NULL DEFAULT 1 CHECK (show_syllables IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
      // One settings row per owner: one for the guest (user_id NULL) and one per signed-in user.
      `CREATE UNIQUE INDEX UQ_reading_settings_owner ON reading_settings (COALESCE(user_id, ''))`,
      `CREATE TABLE exercise_attempts (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        skill_id INTEGER NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
        word_item_id INTEGER NOT NULL REFERENCES word_bank_items (id) ON DELETE RESTRICT,
        exercise_type TEXT NOT NULL CHECK (exercise_type IN
          ('phoneme_segmentation', 'sound_blending', 'syllable_types', 'pseudo_word_decoding')),
        is_correct INTEGER NOT NULL CHECK (is_correct IN (0, 1)),
        response_time_ms INTEGER NOT NULL,
        replay_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
      `CREATE INDEX IDX_exercise_attempts_user_skill ON exercise_attempts (user_id, skill_id)`,
      `CREATE TABLE skill_mastery (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        skill_id INTEGER NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
        p_known REAL NOT NULL,
        status TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'practicing', 'mastered', 'review')),
        attempt_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
      `CREATE UNIQUE INDEX UQ_skill_mastery_owner_skill ON skill_mastery (COALESCE(user_id, ''), skill_id)`,
      `CREATE TABLE review_items (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        word_item_id INTEGER NOT NULL REFERENCES word_bank_items (id) ON DELETE RESTRICT,
        due_at TEXT NOT NULL,
        interval_days INTEGER NOT NULL,
        repetition_count INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
      `CREATE UNIQUE INDEX UQ_review_items_owner_word ON review_items (COALESCE(user_id, ''), word_item_id)`,
      `CREATE INDEX IDX_review_items_owner_due ON review_items (user_id, due_at)`,
      `CREATE TABLE generated_passages (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        skill_id INTEGER NOT NULL REFERENCES skills (id) ON DELETE RESTRICT,
        passage_text TEXT NOT NULL,
        passed_word_check INTEGER NOT NULL CHECK (passed_word_check IN (0, 1)),
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
      `CREATE TABLE feedback (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT,
        category TEXT NOT NULL CHECK (category IN ('question', 'problem', 'idea', 'other')),
        message TEXT NOT NULL,
        reply_email TEXT,
        status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'in_progress', 'resolved')),
        admin_note TEXT,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        synced_at TEXT
      )`,
    ],
  },
];
