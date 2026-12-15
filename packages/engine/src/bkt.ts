/**
 * Bayesian Knowledge Tracing (Corbett and Anderson), exactly as in CLAUDE.md:
 *
 *   correct: P = P(L)(1 - S) / (P(L)(1 - S) + (1 - P(L)) G)
 *   wrong:   P = P(L) S       / (P(L) S       + (1 - P(L)) (1 - G))
 *   then:    P(L) = P + (1 - P) T
 *
 * P(L) is the estimate that the skill is known, S the slip chance, G the guess chance and
 * T the chance of learning from this practice opportunity.
 */
import type { BktParams } from './skills';

function inOpenUnitInterval(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value < 1;
}

/** Throws when the values cannot be used (each must be between 0 and 1, and S + G < 1). */
export function validateBktParams(params: BktParams): void {
  for (const [name, value] of Object.entries(params)) {
    if (!inOpenUnitInterval(value as number)) {
      throw new RangeError(`BKT ${name} must be between 0 and 1 (exclusive), got ${String(value)}`);
    }
  }
  if (params.pSlip + params.pGuess >= 1) {
    throw new RangeError(
      'BKT pSlip + pGuess must be below 1, or a right answer would not mean more than a wrong one',
    );
  }
}

function validateProbability(pKnown: number): void {
  if (!Number.isFinite(pKnown) || pKnown < 0 || pKnown > 1) {
    throw new RangeError(`P(L) must be between 0 and 1, got ${pKnown}`);
  }
}

/** The estimate after seeing the answer, before the learning step. */
export function bktPosterior(pKnown: number, correct: boolean, params: BktParams): number {
  validateBktParams(params);
  validateProbability(pKnown);
  const { pSlip: s, pGuess: g } = params;
  if (correct) {
    return (pKnown * (1 - s)) / (pKnown * (1 - s) + (1 - pKnown) * g);
  }
  return (pKnown * s) / (pKnown * s + (1 - pKnown) * (1 - g));
}

/** One full BKT step: posterior from the answer, then the learning transition. */
export function bktUpdate(pKnown: number, correct: boolean, params: BktParams): number {
  const posterior = bktPosterior(pKnown, correct, params);
  return posterior + (1 - posterior) * params.pLearn;
}
