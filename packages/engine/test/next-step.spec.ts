import {
  createSkillProgress,
  recordAnswer,
  startMasteryCheck,
  type SkillProgress,
} from '../src/mastery';
import { decideNextStep, isStruggling, orderEasierFirst } from '../src/next-step';
import type { ReviewItem } from '../src/review';
import { DEFAULT_BKT_PARAMS } from '../src/skills';
import type { WordBankItem } from '../src/word-bank';

const PARAMS = DEFAULT_BKT_PARAMS;
const due: ReviewItem = {
  wordKey: 's1-cat',
  skillId: 1,
  dueAt: 0,
  intervalDays: 1,
  repetitionCount: 0,
};

function after(results: readonly boolean[], skillId: 1 | 5 = 1): SkillProgress {
  return results.reduce(
    (p, c) => recordAnswer(p, c, PARAMS),
    createSkillProgress(skillId, PARAMS, true),
  );
}

function mastered(skillId: 1 | 5): SkillProgress {
  return { ...after(Array<boolean>(15).fill(true), skillId), status: 'mastered' };
}

describe('next-step rules', () => {
  it('refuses a locked skill', () => {
    expect(() =>
      decideNextStep({ progress: createSkillProgress(2, PARAMS, false), dueReviewItems: [] }),
    ).toThrow(/locked/);
  });

  it('1. keeps going with a running check, even when reviews are due', () => {
    const checking = startMasteryCheck(after(Array<boolean>(15).fill(true)), [
      'a',
      'b',
      'c',
      'd',
      'e',
    ]);
    expect(decideNextStep({ progress: checking, dueReviewItems: [due] })).toEqual({
      kind: 'continue-check',
    });
  });

  it('2. review comes before everything else', () => {
    expect(
      decideNextStep({ progress: after(Array<boolean>(15).fill(true)), dueReviewItems: [due] }),
    ).toEqual({
      kind: 'review',
      items: [due],
    });
  });

  it('3. a due mastery check comes next', () => {
    expect(
      decideNextStep({ progress: after(Array<boolean>(15).fill(true)), dueReviewItems: [] }),
    ).toEqual({
      kind: 'mastery-check',
    });
  });

  it('4. a mastered skill moves on to the next skill; after skill 5 there is none', () => {
    expect(decideNextStep({ progress: mastered(1), dueReviewItems: [] })).toEqual({
      kind: 'move-on',
      nextSkillId: 2,
    });
    expect(decideNextStep({ progress: mastered(5), dueReviewItems: [] })).toEqual({
      kind: 'move-on',
      nextSkillId: null,
    });
  });

  it('5. slows down with scaffolding when the learner struggles', () => {
    expect(
      decideNextStep({ progress: after([true, false, true, false, false]), dueReviewItems: [] }),
    ).toEqual({
      kind: 'slow-down',
      scaffolding: true,
    });
  });

  it('6. otherwise practises without scaffolding', () => {
    expect(
      decideNextStep({ progress: after([true, true, false, true]), dueReviewItems: [] }),
    ).toEqual({
      kind: 'practice',
      scaffolding: false,
    });
  });
});

describe('struggling', () => {
  it('needs a full window of 5 with 2 or fewer right', () => {
    expect(isStruggling(after([false, false, false, false]))).toBe(true);
    expect(isStruggling(after([true, true, false, false]))).toBe(false);
    expect(isStruggling(after([true, true, false, false, false]))).toBe(true);
    expect(isStruggling(after([true, true, true, false, false]))).toBe(false);
  });

  it('or P(L) falling 3 answers in a row', () => {
    const progress = { ...after([true, true, true, true, true]), fallingStreak: 3 };
    expect(isStruggling(progress)).toBe(true);
  });
});

function item(word: string, kind: WordBankItem['kind'], syllables: string[]): WordBankItem {
  return {
    key: `s3-${word}`,
    skillId: 3,
    word,
    kind,
    graphemes: [{ text: word, phonemes: ['AH0'] }],
    syllables,
    syllableTypes: null,
    reviewStatus: 'approved',
    contentVersion: 1,
  };
}

describe('easier items first', () => {
  it('orders real before pseudo, fewer syllables first, known words first, then alphabetical', () => {
    const items = [
      item('vope', 'pseudo', ['vope']),
      item('robot', 'real', ['ro', 'bot']),
      item('make', 'real', ['make']),
      item('bike', 'real', ['bike']),
      item('cake', 'real', ['cake']),
      item('cake', 'real', ['cake']),
    ];
    const ordered = orderEasierFirst(items, new Set(['s3-make']));
    expect(ordered.map((i) => i.word)).toEqual(['make', 'bike', 'cake', 'cake', 'robot', 'vope']);
    const reversed = orderEasierFirst([...items].reverse(), new Set(['s3-make']));
    expect(reversed.map((i) => i.word)).toEqual(['make', 'bike', 'cake', 'cake', 'robot', 'vope']);
  });
});
