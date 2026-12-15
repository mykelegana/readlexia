/**
 * Simulation required by the Phase 3 brief: a learner who answers right 90% of the time
 * reaches mastery; one who answers right 30% of the time does not. Answers are random but
 * seeded, so the numbers below are the same on every run. They are reported in
 * docs/engine-explained.md.
 */
import {
  choosePseudoWordsForCheck,
  createSkillProgress,
  isMasteryCheckDue,
  recordAnswer,
  recordCheckAnswer,
  startMasteryCheck,
  type SkillProgress,
} from '../src/mastery';
import { DEFAULT_BKT_PARAMS } from '../src/skills';
import { seededRandom } from './helpers';

const PSEUDO_WORDS = Array.from({ length: 25 }, (_, k) => `s1-pseudo${k}`);
const LEARNERS = 2000;

/** Answers given until mastery, or null if not mastered within `limit` answers. */
function answersToMastery(rightRate: number, limit: number, random: () => number): number | null {
  let progress: SkillProgress = createSkillProgress(1, DEFAULT_BKT_PARAMS, true);
  for (let answers = 1; answers <= limit; answers += 1) {
    const correct = random() < rightRate;
    if (progress.check) {
      const step = recordCheckAnswer(progress, correct, DEFAULT_BKT_PARAMS);
      progress = step.progress;
      if (step.outcome === 'passed') return answers;
    } else {
      progress = recordAnswer(progress, correct, DEFAULT_BKT_PARAMS);
      if (isMasteryCheckDue(progress)) {
        const items = choosePseudoWordsForCheck(PSEUDO_WORDS, progress, random) as string[];
        progress = startMasteryCheck(progress, items);
      }
    }
  }
  return null;
}

function simulate(rightRate: number, limit: number, seed: number) {
  const random = seededRandom(seed);
  const results = Array.from({ length: LEARNERS }, () =>
    answersToMastery(rightRate, limit, random),
  );
  const mastered = results.filter((r): r is number => r !== null).sort((a, b) => a - b);
  return {
    rate: mastered.length / LEARNERS,
    median: mastered.length > 0 ? mastered[Math.floor(mastered.length / 2)] : null,
  };
}

describe('mastery simulation (2,000 seeded learners each)', () => {
  it('a learner right 90% of the time reaches mastery within 60 answers (measured with this seed: 2,000 of 2,000, median 20 answers)', () => {
    const result = simulate(0.9, 60, 20260101);
    expect(result.rate).toBeGreaterThanOrEqual(0.99);
    expect(result.median).toBeLessThanOrEqual(25);
  });

  it('a learner right 30% of the time does not reach mastery within 200 answers (measured with this seed: 23 of 2,000 = 1.15%; bound 2%)', () => {
    const result = simulate(0.3, 200, 20260102);
    expect(result.rate).toBeLessThanOrEqual(0.02);
  });

  it('a learner who always answers right is mastered after 15 answers plus the 5-word check', () => {
    expect(answersToMastery(1, 200, () => 0)).toBe(20);
  });

  it('a learner who always answers wrong never reaches a check', () => {
    expect(answersToMastery(0, 500, () => 0.5)).toBeNull();
  });
});
