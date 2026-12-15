import { SKILLS, type SkillId, type WordBank } from '@readlexia/engine';

import { getMeta, META_KEYS, setMeta } from './meta';
import { numberColumn, textColumn, type SqlDatabase, type SqlExecutor } from '../sql';

/**
 * Copies the engine's bundled skills and word bank into SQLite so the rest of the app
 * (and later the sync) reads one place.
 *
 * Safeguard 4: pending items are only copied when `includePending` is true, which the app
 * passes only in debug builds. A release build copies approved items only.
 */
export interface SeedOptions {
  readonly includePending: boolean;
  readonly now?: () => Date;
}

function visible(status: string, includePending: boolean): boolean {
  return status === 'approved' || (includePending && status === 'pending');
}

/**
 * Seeds the skills and the words once per bundled content version (and per
 * includePending choice). A newer content version updates the rows already stored.
 */
export async function seedContent(
  db: SqlDatabase,
  bank: WordBank,
  options: SeedOptions,
): Promise<boolean> {
  const marker = `v${bank.contentVersion}:${options.includePending ? 'debug' : 'release'}`;
  if ((await getMeta(db, META_KEYS.seededContent)) === marker) return false;
  const now = options.now ?? ((): Date => new Date());
  const stamp = now().toISOString();

  await db.transaction(async (tx) => {
    for (const skill of SKILLS) {
      await tx.run(
        'INSERT INTO skills (id, level_no, name, order_index, p_init, p_learn, p_slip, p_guess, ' +
          'review_status, content_version, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ' +
          'ON CONFLICT (id) DO UPDATE SET name = excluded.name, level_no = excluded.level_no, ' +
          'order_index = excluded.order_index, p_init = excluded.p_init, p_learn = excluded.p_learn, ' +
          'p_slip = excluded.p_slip, p_guess = excluded.p_guess, updated_at = excluded.updated_at',
        [
          skill.id,
          skill.levelNo,
          skill.name,
          skill.orderIndex,
          skill.bkt.pInit,
          skill.bkt.pLearn,
          skill.bkt.pSlip,
          skill.bkt.pGuess,
          'pending',
          bank.contentVersion,
          stamp,
          stamp,
        ],
      );
    }
    for (const item of bank.items) {
      if (!visible(item.reviewStatus, options.includePending)) continue;
      await tx.run(
        'INSERT INTO word_bank_items (item_key, skill_id, word, graphemes, syllables, syllable_types, ' +
          'is_pseudo_word, is_high_frequency, review_status, content_version, created_at, updated_at) ' +
          'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?) ' +
          'ON CONFLICT (item_key) DO UPDATE SET graphemes = excluded.graphemes, syllables = excluded.syllables, ' +
          'syllable_types = excluded.syllable_types, review_status = excluded.review_status, ' +
          'content_version = excluded.content_version, updated_at = excluded.updated_at ' +
          'WHERE excluded.content_version > word_bank_items.content_version',
        [
          item.key,
          item.skillId,
          item.word,
          JSON.stringify(item.graphemes),
          JSON.stringify(item.syllables),
          item.syllableTypes === null ? null : JSON.stringify(item.syllableTypes),
          item.kind === 'pseudo' ? 1 : 0,
          item.kind === 'high-frequency' ? 1 : 0,
          item.reviewStatus,
          item.contentVersion,
          stamp,
          stamp,
        ],
      );
    }
    await setMeta(tx, META_KEYS.seededContent, marker, now);
  });
  return true;
}

export interface SkillPathEntry {
  readonly skillId: SkillId;
  readonly name: string;
  readonly description: string;
  readonly status: 'locked' | 'practicing' | 'mastered' | 'review';
  readonly reviewStatus: 'pending' | 'approved' | 'rejected';
  readonly wordCount: number;
}

const SKILL_STATUSES = ['locked', 'practicing', 'mastered', 'review'] as const;

function skillStatus(value: string): SkillPathEntry['status'] {
  return SKILL_STATUSES.find((s) => s === value) ?? 'locked';
}

/**
 * Makes sure the guest has one mastery row per skill: skill 1 open ("practicing"), the
 * others locked, each starting at the skill's P(L0).
 */
export async function ensureMasteryRows(
  db: SqlExecutor,
  newId: () => string,
  now: () => Date = () => new Date(),
): Promise<void> {
  const stamp = now().toISOString();
  const skills = await db.all('SELECT id, order_index, p_init FROM skills ORDER BY order_index');
  for (const skill of skills) {
    const skillId = numberColumn(skill, 'id');
    const exists = await db.all(
      'SELECT 1 AS present FROM skill_mastery WHERE user_id IS NULL AND skill_id = ?',
      [skillId],
    );
    if (exists.length > 0) continue;
    await db.run(
      'INSERT INTO skill_mastery (id, user_id, skill_id, p_known, status, attempt_count, created_at, updated_at) ' +
        'VALUES (?, NULL, ?, ?, ?, 0, ?, ?)',
      [
        newId(),
        skillId,
        numberColumn(skill, 'p_init'),
        numberColumn(skill, 'order_index') === 1 ? 'practicing' : 'locked',
        stamp,
        stamp,
      ],
    );
  }
}

/**
 * The skill path the learner sees, in order. Skills that the evaluator has not approved
 * are shown only when `includePending` is true (debug builds), as Safeguard 4 requires.
 */
export async function loadSkillPath(
  db: SqlExecutor,
  includePending: boolean,
): Promise<SkillPathEntry[]> {
  const rows = await db.all(
    'SELECT s.id AS id, s.name AS name, s.review_status AS review_status, ' +
      "COALESCE(m.status, 'locked') AS status, " +
      '(SELECT COUNT(*) FROM word_bank_items w WHERE w.skill_id = s.id) AS word_count ' +
      'FROM skills s LEFT JOIN skill_mastery m ON m.skill_id = s.id AND m.user_id IS NULL ' +
      'ORDER BY s.order_index',
  );
  const entries: SkillPathEntry[] = [];
  for (const row of rows) {
    const reviewStatus = textColumn(row, 'review_status');
    if (!visible(reviewStatus, includePending)) continue;
    const skillId = numberColumn(row, 'id') as SkillId;
    const skill = SKILLS.find((s) => s.id === skillId);
    entries.push({
      skillId,
      name: textColumn(row, 'name'),
      description: skill?.description ?? '',
      status: skillStatus(textColumn(row, 'status')),
      reviewStatus:
        reviewStatus === 'approved' || reviewStatus === 'rejected' ? reviewStatus : 'pending',
      wordCount: numberColumn(row, 'word_count'),
    });
  }
  return entries;
}
