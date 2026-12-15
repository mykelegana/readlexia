import {
  DAY_MS,
  dueReviewItems,
  recordReviewAnswer,
  REVIEW_INTERVALS_DAYS,
  scheduleAfterMiss,
  type ReviewItem,
} from '../src/review';

const NOW = Date.UTC(2026, 0, 5, 8, 0, 0);

describe('spaced repetition', () => {
  it('a missed word is due in 1 day', () => {
    expect(scheduleAfterMiss('s1-cat', 1, NOW)).toEqual({
      wordKey: 's1-cat',
      skillId: 1,
      dueAt: NOW + DAY_MS,
      intervalDays: 1,
      repetitionCount: 0,
    });
  });

  it('right answers walk the intervals 1 -> 3 -> 7 -> 14 -> 30, then the item retires', () => {
    let item: ReviewItem = scheduleAfterMiss('s1-cat', 1, NOW);
    const seen = [item.intervalDays];
    for (;;) {
      const now = item.dueAt;
      const result = recordReviewAnswer(item, true, now);
      if (result.retired) break;
      item = result.item;
      expect(item.dueAt).toBe(now + item.intervalDays * DAY_MS);
      seen.push(item.intervalDays);
    }
    expect(seen).toEqual([...REVIEW_INTERVALS_DAYS]);
    expect(item.repetitionCount).toBe(4);
  });

  it('a wrong answer in review starts again at 1 day', () => {
    const item: ReviewItem = {
      wordKey: 's2-ship',
      skillId: 2,
      dueAt: NOW,
      intervalDays: 14,
      repetitionCount: 3,
    };
    expect(recordReviewAnswer(item, false, NOW)).toEqual({
      retired: false,
      item: {
        wordKey: 's2-ship',
        skillId: 2,
        dueAt: NOW + DAY_MS,
        intervalDays: 1,
        repetitionCount: 0,
      },
    });
  });

  it('lists due items oldest first, ties by word key', () => {
    const a: ReviewItem = {
      wordKey: 's1-b',
      skillId: 1,
      dueAt: NOW - 10,
      intervalDays: 1,
      repetitionCount: 0,
    };
    const b: ReviewItem = { ...a, wordKey: 's1-a' };
    const c: ReviewItem = { ...a, wordKey: 's1-c', dueAt: NOW - 20 };
    const notDue: ReviewItem = { ...a, wordKey: 's1-d', dueAt: NOW + 1 };
    const same: ReviewItem = { ...b };
    expect(dueReviewItems([a, notDue, b, c, same], NOW).map((i) => i.wordKey)).toEqual([
      's1-c',
      's1-a',
      's1-a',
      's1-b',
    ]);
    expect(dueReviewItems([b, a], NOW).map((i) => i.wordKey)).toEqual(['s1-a', 's1-b']);
  });

  it('rejects a time that is not a number', () => {
    expect(() => scheduleAfterMiss('s1-cat', 1, Number.NaN)).toThrow(RangeError);
    const item = scheduleAfterMiss('s1-cat', 1, NOW);
    expect(() => recordReviewAnswer(item, true, Number.POSITIVE_INFINITY)).toThrow(RangeError);
    expect(() => dueReviewItems([], Number.NaN)).toThrow(RangeError);
  });
});
