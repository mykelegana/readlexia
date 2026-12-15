/**
 * Next-step rules, applied after every answer. The first rule that applies wins:
 * 1. a mastery check is running            -> keep going with it
 * 2. review items are due                  -> review (oldest due first)
 * 3. a mastery check is due                -> mastery check (Pseudo-Word Decoding)
 * 4. the skill is mastered                 -> move on (next skill unlocks)
 * 5. the learner is struggling             -> slow down: easier items, scaffolding on
 *    (2 or fewer right in the last 5 answers, or P(L) fell 3 answers in a row)
 * 6. otherwise                             -> practise the current skill
 */
import {
  DEFAULT_MASTERY_CONFIG,
  isMasteryCheckDue,
  type MasteryConfig,
  type SkillProgress,
} from './mastery';
import type { ReviewItem } from './review';
import type { SkillId } from './skills';
import type { WordBankItem } from './word-bank';

export type NextStep =
  | { readonly kind: 'continue-check' }
  | { readonly kind: 'review'; readonly items: readonly ReviewItem[] }
  | { readonly kind: 'mastery-check' }
  | { readonly kind: 'move-on'; readonly nextSkillId: SkillId | null }
  | { readonly kind: 'slow-down'; readonly scaffolding: true }
  | { readonly kind: 'practice'; readonly scaffolding: false };

/** Number of right answers at or below which a full recent window counts as struggling. */
export const STRUGGLING_MAX_RIGHT = 2;
/** Answers in a row that lowered P(L) before the learner counts as struggling. */
export const STRUGGLING_FALLING_STREAK = 3;

export function isStruggling(
  progress: SkillProgress,
  config: MasteryConfig = DEFAULT_MASTERY_CONFIG,
): boolean {
  const fullWindow = progress.recent.length >= config.recentWindow;
  const right = progress.recent.filter(Boolean).length;
  return (
    (fullWindow && right <= STRUGGLING_MAX_RIGHT) ||
    progress.fallingStreak >= STRUGGLING_FALLING_STREAK
  );
}

export interface NextStepInput {
  readonly progress: SkillProgress;
  /** Review items due now, across all skills, oldest first (see dueReviewItems). */
  readonly dueReviewItems: readonly ReviewItem[];
  readonly config?: MasteryConfig;
}

export function decideNextStep(input: NextStepInput): NextStep {
  const config = input.config ?? DEFAULT_MASTERY_CONFIG;
  const { progress } = input;
  if (progress.status === 'locked') throw new Error(`Skill ${progress.skillId} is locked`);
  if (progress.check) return { kind: 'continue-check' };
  if (input.dueReviewItems.length > 0) return { kind: 'review', items: input.dueReviewItems };
  if (isMasteryCheckDue(progress, config)) return { kind: 'mastery-check' };
  if (progress.status === 'mastered') {
    return {
      kind: 'move-on',
      nextSkillId: progress.skillId < 5 ? ((progress.skillId + 1) as SkillId) : null,
    };
  }
  if (isStruggling(progress, config)) return { kind: 'slow-down', scaffolding: true };
  return { kind: 'practice', scaffolding: false };
}

/**
 * Orders items easiest first for "slow down": real words before pseudo-words, fewer
 * syllables first, words the learner already got right first, then alphabetical.
 */
export function orderEasierFirst(
  items: readonly WordBankItem[],
  answeredRight: ReadonlySet<string>,
): WordBankItem[] {
  const kindRank = (item: WordBankItem): number => (item.kind === 'pseudo' ? 1 : 0);
  return [...items].sort(
    (a, b) =>
      kindRank(a) - kindRank(b) ||
      a.syllables.length - b.syllables.length ||
      Number(answeredRight.has(b.key)) - Number(answeredRight.has(a.key)) ||
      (a.word < b.word ? -1 : a.word > b.word ? 1 : 0),
  );
}
