import { bktPosterior, bktUpdate, validateBktParams } from '../src/bkt';
import { DEFAULT_BKT_PARAMS, type BktParams } from '../src/skills';

/** The worked example in docs/engine-explained.md uses these round numbers. */
const EXAMPLE: BktParams = { pInit: 0.1, pLearn: 0.1, pSlip: 0.1, pGuess: 0.2 };

describe('BKT against hand-calculated values', () => {
  it('right answer from P(L)=0.10: 0.09 / (0.09 + 0.18) = 0.3333, then + 0.6667 x 0.10 = 0.4000', () => {
    expect(bktPosterior(0.1, true, EXAMPLE)).toBeCloseTo(1 / 3, 12);
    expect(bktUpdate(0.1, true, EXAMPLE)).toBeCloseTo(0.4, 12);
  });

  it('wrong answer from P(L)=0.10: 0.01 / (0.01 + 0.72) = 0.0136986, then learning gives 0.1123288', () => {
    expect(bktPosterior(0.1, false, EXAMPLE)).toBeCloseTo(0.01 / 0.73, 12);
    expect(bktUpdate(0.1, false, EXAMPLE)).toBeCloseTo(0.01 / 0.73 + (1 - 0.01 / 0.73) * 0.1, 12);
    expect(bktUpdate(0.1, false, EXAMPLE)).toBeCloseTo(0.1123288, 7);
  });

  it('two right answers in a row from 0.40: 0.36 / (0.36 + 0.12) = 0.75, then 0.775', () => {
    const second = bktUpdate(bktUpdate(0.1, true, EXAMPLE), true, EXAMPLE);
    expect(second).toBeCloseTo(0.775, 12);
  });

  it('with the default values (T=0.05, S=0.10, G=0.30): right from 0.10 gives 0.09/0.36 = 0.25, then 0.2875', () => {
    expect(bktPosterior(0.1, true, DEFAULT_BKT_PARAMS)).toBeCloseTo(0.25, 12);
    expect(bktUpdate(0.1, true, DEFAULT_BKT_PARAMS)).toBeCloseTo(0.2875, 12);
  });

  it('with the default values: wrong from 0.50 gives 0.05/0.40 = 0.125, then 0.16875', () => {
    expect(bktUpdate(0.5, false, DEFAULT_BKT_PARAMS)).toBeCloseTo(0.16875, 12);
  });

  it('the sequence in docs/engine-explained.md: right, right, wrong, right, right', () => {
    const values: number[] = [];
    let p = 0.1;
    for (const correct of [true, true, false, true, true]) {
      p = bktUpdate(p, correct, DEFAULT_BKT_PARAMS);
      values.push(Number(p.toFixed(4)));
    }
    expect(values).toEqual([0.2875, 0.5702, 0.2014, 0.4591, 0.7322]);
  });

  it('handles the edges 0 and 1', () => {
    expect(bktPosterior(0, true, EXAMPLE)).toBe(0);
    expect(bktUpdate(0, true, EXAMPLE)).toBeCloseTo(0.1, 12);
    expect(bktUpdate(1, false, EXAMPLE)).toBe(1);
  });

  it('a right answer never lowers P(L) and a wrong one never raises the posterior', () => {
    for (let p = 0.05; p < 1; p += 0.05) {
      expect(bktUpdate(p, true, DEFAULT_BKT_PARAMS)).toBeGreaterThan(p);
      expect(bktPosterior(p, false, DEFAULT_BKT_PARAMS)).toBeLessThan(p);
    }
  });
});

describe('BKT input checks', () => {
  it('accepts the defaults', () => {
    expect(() => validateBktParams(DEFAULT_BKT_PARAMS)).not.toThrow();
  });

  it.each([
    ['pInit', 0],
    ['pLearn', 1],
    ['pSlip', -0.1],
    ['pGuess', Number.NaN],
  ])('rejects %s = %p', (name, value) => {
    expect(() => validateBktParams({ ...DEFAULT_BKT_PARAMS, [name]: value })).toThrow(RangeError);
  });

  it('rejects slip + guess of 1 or more', () => {
    expect(() => validateBktParams({ ...DEFAULT_BKT_PARAMS, pSlip: 0.5, pGuess: 0.5 })).toThrow(
      /below 1/,
    );
  });

  it('rejects P(L) outside 0..1', () => {
    expect(() => bktUpdate(1.5, true, DEFAULT_BKT_PARAMS)).toThrow(RangeError);
    expect(() => bktUpdate(-0.1, true, DEFAULT_BKT_PARAMS)).toThrow(RangeError);
    expect(() => bktUpdate(Number.POSITIVE_INFINITY, true, DEFAULT_BKT_PARAMS)).toThrow(RangeError);
  });
});
