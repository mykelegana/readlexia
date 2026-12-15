/**
 * Spaced repetition (matches REVIEW_ITEM: due_at, interval_days, repetition_count).
 *
 * A missed word enters the review list, due in 1 day. Each right answer in review moves it
 * to the next interval (1 -> 3 -> 7 -> 14 -> 30 days); a right answer at 30 days retires it.
 * A wrong answer starts it again at 1 day. Time is always passed in (`now`, in ms since
 * 1970), never read from a clock, so the rules are testable.
 */
import type { SkillId } from './skills';

export const REVIEW_INTERVALS_DAYS: readonly number[] = [1, 3, 7, 14, 30];
export const DAY_MS = 24 * 60 * 60 * 1000;

export interface ReviewItem {
  readonly wordKey: string;
  readonly skillId: SkillId;
  /** When the item is due, in ms since 1970 (UTC). */
  readonly dueAt: number;
  readonly intervalDays: number;
  /** Right answers in a row since the item last entered review. */
  readonly repetitionCount: number;
}

function validateNow(now: number): void {
  if (!Number.isFinite(now)) throw new RangeError('now must be a finite number of milliseconds');
}

/** Called when a word is answered wrong (in practice or in review). */
export function scheduleAfterMiss(wordKey: string, skillId: SkillId, now: number): ReviewItem {
  validateNow(now);
  const first = REVIEW_INTERVALS_DAYS[0] as number;
  return { wordKey, skillId, dueAt: now + first * DAY_MS, intervalDays: first, repetitionCount: 0 };
}

export type ReviewResult =
  { readonly retired: false; readonly item: ReviewItem } | { readonly retired: true };

/** Records an answer to a review item. */
export function recordReviewAnswer(item: ReviewItem, correct: boolean, now: number): ReviewResult {
  validateNow(now);
  if (!correct) {
    return { retired: false, item: scheduleAfterMiss(item.wordKey, item.skillId, now) };
  }
  const next = REVIEW_INTERVALS_DAYS.find((days) => days > item.intervalDays);
  if (next === undefined) return { retired: true };
  return {
    retired: false,
    item: {
      ...item,
      dueAt: now + next * DAY_MS,
      intervalDays: next,
      repetitionCount: item.repetitionCount + 1,
    },
  };
}

/** Items due at `now`, oldest due first (ties by word key, so the order is stable). */
export function dueReviewItems(items: readonly ReviewItem[], now: number): ReviewItem[] {
  validateNow(now);
  return items
    .filter((item) => item.dueAt <= now)
    .sort(
      (a, b) => a.dueAt - b.dueAt || (a.wordKey < b.wordKey ? -1 : a.wordKey > b.wordKey ? 1 : 0),
    );
}
