/**
 * Skill progress and the mastery rule.
 *
 * Mastery = P(L) >= threshold AND a passed Pseudo-Word Decoding check (CLAUDE.md).
 * The check: when P(L) reaches the threshold (and at least `minAnswersBeforeCheck`
 * answers were given in the skill), the learner reads `checkSize` pseudo-words that were
 * not in the previous check. `checkPassCount` or more right = mastered. Otherwise the
 * learner keeps practising, and the next check comes only after P(L) is back at the
 * threshold and `answersBetweenChecks` more answers. Check answers also update BKT.
 * All numbers are starting settings that the team tunes during testing.
 */
import { bktUpdate } from './bkt';
import type { BktParams, SkillId } from './skills';

export interface MasteryConfig {
  readonly threshold: number;
  readonly checkSize: number;
  readonly checkPassCount: number;
  readonly minAnswersBeforeCheck: number;
  readonly answersBetweenChecks: number;
  /** How many recent answers the next-step rules look at. */
  readonly recentWindow: number;
}

export const DEFAULT_MASTERY_CONFIG: MasteryConfig = {
  threshold: 0.95,
  checkSize: 5,
  checkPassCount: 4,
  minAnswersBeforeCheck: 15,
  answersBetweenChecks: 10,
  recentWindow: 5,
};

export type SkillStatus = 'locked' | 'practicing' | 'mastered';

export interface ActiveCheck {
  /** Word-bank keys of the pseudo-words in this check. */
  readonly items: readonly string[];
  readonly results: readonly boolean[];
}

export interface SkillProgress {
  readonly skillId: SkillId;
  readonly status: SkillStatus;
  /** P(L), the BKT estimate that the skill is known. */
  readonly pKnown: number;
  readonly attemptCount: number;
  /** Results of the most recent answers, oldest first (at most recentWindow). */
  readonly recent: readonly boolean[];
  /** How many answers in a row lowered P(L). */
  readonly fallingStreak: number;
  /** Answers since the last failed check, or null before the first check. */
  readonly answersSinceCheck: number | null;
  /** Pseudo-words used in the last check, so the next check uses new ones. */
  readonly lastCheckItems: readonly string[];
  readonly check: ActiveCheck | null;
}

export function createSkillProgress(
  skillId: SkillId,
  params: BktParams,
  unlocked: boolean,
): SkillProgress {
  return {
    skillId,
    status: unlocked ? 'practicing' : 'locked',
    pKnown: params.pInit,
    attemptCount: 0,
    recent: [],
    fallingStreak: 0,
    answersSinceCheck: null,
    lastCheckItems: [],
    check: null,
  };
}

export function unlockSkill(progress: SkillProgress): SkillProgress {
  return progress.status === 'locked' ? { ...progress, status: 'practicing' } : progress;
}

function afterAnswer(
  progress: SkillProgress,
  correct: boolean,
  params: BktParams,
  config: MasteryConfig,
): SkillProgress {
  const pKnown = bktUpdate(progress.pKnown, correct, params);
  return {
    ...progress,
    pKnown,
    attemptCount: progress.attemptCount + 1,
    recent: [...progress.recent, correct].slice(-config.recentWindow),
    fallingStreak: pKnown < progress.pKnown ? progress.fallingStreak + 1 : 0,
  };
}

/**
 * Records a practice or review answer. Mastered skills keep their status (review answers
 * still update P(L)). Throws for a locked skill or while a mastery check is running.
 */
export function recordAnswer(
  progress: SkillProgress,
  correct: boolean,
  params: BktParams,
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): SkillProgress {
  if (progress.status === 'locked') throw new Error(`Skill ${progress.skillId} is locked`);
  if (progress.check) throw new Error('A mastery check is running; use recordCheckAnswer');
  const next = afterAnswer(progress, correct, params, config);
  return {
    ...next,
    answersSinceCheck: progress.answersSinceCheck === null ? null : progress.answersSinceCheck + 1,
  };
}

export function isMasteryCheckDue(
  progress: SkillProgress,
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): boolean {
  return (
    progress.status === 'practicing' &&
    progress.check === null &&
    progress.pKnown >= config.threshold &&
    progress.attemptCount >= config.minAnswersBeforeCheck &&
    (progress.answersSinceCheck === null ||
      progress.answersSinceCheck >= config.answersBetweenChecks)
  );
}

/**
 * Picks the pseudo-words for a check: `checkSize` keys not used in the last check, in a
 * random order. `random` returns numbers in [0, 1) (Math.random in the app; seeded in tests).
 * Returns null when there are not enough unused pseudo-words.
 */
export function choosePseudoWordsForCheck(
  candidates: readonly string[],
  progress: SkillProgress,
  random: () => number,
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): string[] | null {
  const used = new Set(progress.lastCheckItems);
  const pool = [...new Set(candidates)].filter((key) => !used.has(key));
  if (pool.length < config.checkSize) return null;
  for (let k = pool.length - 1; k > 0; k -= 1) {
    const j = Math.floor(random() * (k + 1));
    [pool[k], pool[j]] = [pool[j] as string, pool[k] as string];
  }
  return pool.slice(0, config.checkSize);
}

export function startMasteryCheck(
  progress: SkillProgress,
  items: readonly string[],
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): SkillProgress {
  if (!isMasteryCheckDue(progress, config)) throw new Error('A mastery check is not due');
  if (new Set(items).size !== config.checkSize) {
    throw new Error(`A mastery check needs ${config.checkSize} different pseudo-words`);
  }
  if (items.some((item) => progress.lastCheckItems.includes(item))) {
    throw new Error('A mastery check must not reuse pseudo-words from the last check');
  }
  return { ...progress, check: { items: [...items], results: [] } };
}

export type CheckOutcome = 'in-progress' | 'passed' | 'failed';

export function recordCheckAnswer(
  progress: SkillProgress,
  correct: boolean,
  params: BktParams,
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): { progress: SkillProgress; outcome: CheckOutcome } {
  const check = progress.check;
  if (!check) throw new Error('No mastery check is running');
  const results = [...check.results, correct];
  const next = afterAnswer(progress, correct, params, config);
  if (results.length < config.checkSize) {
    return { progress: { ...next, check: { ...check, results } }, outcome: 'in-progress' };
  }
  const passed = results.filter(Boolean).length >= config.checkPassCount;
  return {
    progress: {
      ...next,
      check: null,
      lastCheckItems: check.items,
      status: passed ? 'mastered' : 'practicing',
      answersSinceCheck: 0,
    },
    outcome: passed ? 'passed' : 'failed',
  };
}

export type SkillPathStatus = 'locked' | 'practicing' | 'mastered' | 'review';

/** Status shown on the skill path: a mastered skill with due review items shows "review". */
export function skillPathStatus(progress: SkillProgress, dueReviewCount: number): SkillPathStatus {
  if (progress.status === 'mastered' && dueReviewCount > 0) return 'review';
  return progress.status;
}
