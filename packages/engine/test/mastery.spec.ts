import {
  choosePseudoWordsForCheck,
  createSkillProgress,
  DEFAULT_MASTERY_CONFIG,
  isMasteryCheckDue,
  recordAnswer,
  recordCheckAnswer,
  skillPathStatus,
  startMasteryCheck,
  unlockSkill,
  type SkillProgress,
} from '../src/mastery';
import { DEFAULT_BKT_PARAMS } from '../src/skills';
import { seededRandom } from './helpers';

const PARAMS = DEFAULT_BKT_PARAMS;
const POOL = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6', 'p7', 'p8', 'p9', 'p10'];

function answer(progress: SkillProgress, results: readonly boolean[]): SkillProgress {
  return results.reduce((p, correct) => recordAnswer(p, correct, PARAMS), progress);
}

function readyForCheck(): SkillProgress {
  const progress = answer(createSkillProgress(1, PARAMS, true), Array<boolean>(15).fill(true));
  expect(isMasteryCheckDue(progress)).toBe(true);
  return progress;
}

function runCheck(progress: SkillProgress, items: readonly string[], results: readonly boolean[]) {
  let current = startMasteryCheck(progress, items);
  let outcome = 'in-progress';
  for (const correct of results) {
    const step = recordCheckAnswer(current, correct, PARAMS);
    current = step.progress;
    outcome = step.outcome;
  }
  return { progress: current, outcome };
}

describe('skill progress', () => {
  it('starts at P(L0), locked or practising', () => {
    const locked = createSkillProgress(2, PARAMS, false);
    expect(locked).toMatchObject({
      skillId: 2,
      status: 'locked',
      pKnown: 0.1,
      attemptCount: 0,
      check: null,
    });
    expect(unlockSkill(locked).status).toBe('practicing');
    const open = createSkillProgress(1, PARAMS, true);
    expect(unlockSkill(open)).toBe(open);
  });

  it('records answers: BKT update, count, recent window, falling streak', () => {
    let progress = createSkillProgress(1, PARAMS, true);
    progress = answer(progress, [true, true, true, true, true, true]);
    expect(progress.attemptCount).toBe(6);
    expect(progress.recent).toHaveLength(DEFAULT_MASTERY_CONFIG.recentWindow);
    expect(progress.fallingStreak).toBe(0);
    progress = answer(progress, [false, false]);
    expect(progress.fallingStreak).toBe(2);
    expect(progress.recent).toEqual([true, true, true, false, false]);
    progress = answer(progress, [true]);
    expect(progress.fallingStreak).toBe(0);
    expect(progress.answersSinceCheck).toBeNull();
  });

  it('refuses answers for a locked skill or while a check is running', () => {
    expect(() => recordAnswer(createSkillProgress(3, PARAMS, false), true, PARAMS)).toThrow(
      /locked/,
    );
    const checking = startMasteryCheck(readyForCheck(), POOL.slice(0, 5));
    expect(() => recordAnswer(checking, true, PARAMS)).toThrow(/recordCheckAnswer/);
  });
});

describe('mastery check (Pseudo-Word Decoding, 4 of 5)', () => {
  it('is not due before 15 answers even if P(L) is high', () => {
    const progress = answer(createSkillProgress(1, PARAMS, true), Array<boolean>(14).fill(true));
    expect(progress.pKnown).toBeGreaterThanOrEqual(0.95);
    expect(isMasteryCheckDue(progress)).toBe(false);
  });

  it('is not due while P(L) is below the threshold', () => {
    const progress = answer(
      createSkillProgress(1, PARAMS, true),
      Array.from({ length: 20 }, (_, k) => k % 2 === 0),
    );
    expect(progress.attemptCount).toBe(20);
    expect(progress.pKnown).toBeLessThan(0.95);
    expect(isMasteryCheckDue(progress)).toBe(false);
  });

  it('passes with 4 of 5 right: the skill is mastered', () => {
    const { progress, outcome } = runCheck(readyForCheck(), POOL.slice(0, 5), [
      true,
      true,
      false,
      true,
      true,
    ]);
    expect(outcome).toBe('passed');
    expect(progress.status).toBe('mastered');
    expect(progress.check).toBeNull();
    expect(progress.lastCheckItems).toEqual(POOL.slice(0, 5));
    expect(isMasteryCheckDue(progress)).toBe(false);
  });

  it('reports in-progress until the fifth answer', () => {
    const started = startMasteryCheck(readyForCheck(), POOL.slice(0, 5));
    const step = recordCheckAnswer(started, true, PARAMS);
    expect(step.outcome).toBe('in-progress');
    expect(step.progress.check?.results).toEqual([true]);
    expect(step.progress.attemptCount).toBe(16);
  });

  it('fails with 3 of 5: practise again, next check after 10 more answers and P(L) back at 0.95', () => {
    const failed = runCheck(readyForCheck(), POOL.slice(0, 5), [true, false, true, false, true]);
    expect(failed.outcome).toBe('failed');
    expect(failed.progress.status).toBe('practicing');
    expect(failed.progress.answersSinceCheck).toBe(0);
    let progress = failed.progress;
    for (let k = 1; k <= 9; k += 1) {
      progress = recordAnswer(progress, true, PARAMS);
      expect(isMasteryCheckDue(progress)).toBe(false);
    }
    progress = recordAnswer(progress, true, PARAMS);
    expect(progress.answersSinceCheck).toBe(10);
    expect(isMasteryCheckDue(progress)).toBe(true);
    expect(() => startMasteryCheck(progress, POOL.slice(0, 5))).toThrow(/reuse/);
    expect(runCheck(progress, POOL.slice(5, 10), [true, true, true, true, true]).outcome).toBe(
      'passed',
    );
  });

  it('validates the check items', () => {
    const progress = readyForCheck();
    expect(() => startMasteryCheck(progress, ['p1', 'p1', 'p2', 'p3', 'p4'])).toThrow(
      /5 different/,
    );
    expect(() => startMasteryCheck(progress, POOL.slice(0, 4))).toThrow(/5 different/);
    expect(() => startMasteryCheck(createSkillProgress(1, PARAMS, true), POOL.slice(0, 5))).toThrow(
      /not due/,
    );
    expect(() => recordCheckAnswer(progress, true, PARAMS)).toThrow(/No mastery check/);
  });

  it('chooses new pseudo-words in a random order, never the last check’s', () => {
    const failed = runCheck(readyForCheck(), POOL.slice(0, 5), [
      false,
      false,
      false,
      false,
      false,
    ]).progress;
    const chosen = choosePseudoWordsForCheck([...POOL, 'p6'], failed, seededRandom(7));
    expect(chosen).toHaveLength(5);
    expect(new Set(chosen)).toEqual(new Set(POOL.slice(5, 10)));
    expect(choosePseudoWordsForCheck(POOL.slice(0, 9), failed, seededRandom(7))).toBeNull();
    const first = choosePseudoWordsForCheck(POOL, createSkillProgress(1, PARAMS, true), () => 0);
    expect(first).toEqual(['p2', 'p3', 'p4', 'p5', 'p6']);
  });
});

describe('skill path status', () => {
  it('shows review for a mastered skill with due items', () => {
    const mastered = runCheck(readyForCheck(), POOL.slice(0, 5), [
      true,
      true,
      true,
      true,
      true,
    ]).progress;
    expect(skillPathStatus(mastered, 2)).toBe('review');
    expect(skillPathStatus(mastered, 0)).toBe('mastered');
    expect(skillPathStatus(createSkillProgress(2, PARAMS, false), 3)).toBe('locked');
    expect(skillPathStatus(createSkillProgress(1, PARAMS, true), 3)).toBe('practicing');
  });

  it('a mastered skill keeps its status through review answers', () => {
    const mastered = runCheck(readyForCheck(), POOL.slice(0, 5), [
      true,
      true,
      true,
      true,
      true,
    ]).progress;
    expect(recordAnswer(mastered, false, PARAMS).status).toBe('mastered');
  });
});
