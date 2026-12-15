/**
 * Syllable type for EACH syllable (the old code gave one label per word).
 *
 * Checked in this order, on the syllable's vowel grapheme:
 * 1. a whole-syllable unit with a fixed type (-tion closed, -ture r-controlled);
 * 2. consonant + le  -> consonant-le   (ta-BLE)
 * 3. r-controlled    -> r-controlled   (CAR, BIRD, HER)
 * 4. vowel team      -> vowel-team     (RAIN, NIGHT, FREE)
 * 5. split vowel     -> silent-e       (MAKE, CUP-CAKE)
 * 6. single vowel (y counts when it sounds like a vowel):
 *      nothing after it in the syllable -> open (GO, THE, TI-ger, hap-PY, FLY)
 *      a consonant after it              -> closed (CAT, GYM)
 *    A long single vowel followed by a consonant and a silent e-ending is silent-e (BAKED).
 */
import type { SyllableType } from './skills';
import {
  analyzeWord,
  type AnalyzedSegment,
  type SplitOptions,
  type WordAnalysis,
} from './syllables';

const R_CONTROLLED_SPELLING =
  /^(ar|er|ir|or|ur|ore|air|are|ear|eer|ire|our|oar|oor|eir|ere|ure|urr|irr|orr|err|arr|re)$/;

function shapeOf(
  core: AnalyzedSegment,
): 'consonant-le' | 'r-controlled' | 'team' | 'split' | 'single' {
  if (core.split === 'vowel') return 'split';
  // Units ("tion") were handled by the caller, so the shape here is never "unit".
  const shape = core.pairing?.vowel?.shape as ReturnType<typeof shapeOf> | undefined;
  if (shape !== undefined) return shape;
  // Spelling-only words: decide from the letters.
  if (core.text === 'le') return 'consonant-le';
  if (R_CONTROLLED_SPELLING.test(core.text)) return 'r-controlled';
  return core.text.length === 1 ? 'single' : 'team';
}

/** Classifies one syllable given its graphemes (exactly one of them is the vowel core). */
export function classifySyllable(segments: readonly AnalyzedSegment[]): SyllableType {
  const coreIndex = segments.findIndex((s) => s.nucleus);
  if (coreIndex < 0) {
    throw new RangeError('A syllable needs a vowel core');
  }
  const core = segments[coreIndex] as AnalyzedSegment;
  const vowel = core.pairing?.vowel;
  if (vowel?.shape === 'unit') return vowel.syllableType;
  switch (shapeOf(core)) {
    case 'consonant-le':
      return 'consonant-le';
    case 'r-controlled':
      return 'r-controlled';
    case 'team':
      return 'vowel-team';
    case 'split':
      return 'silent-e';
    case 'single':
      return classifySingle(core, segments.slice(coreIndex + 1));
  }
}

function soundsAfter(after: readonly AnalyzedSegment[]): AnalyzedSegment[] {
  // In spelling-only words every letter counts; in aligned words silent letters do not.
  return after.filter((s) => s.pairing === null || s.phonemes.length > 0);
}

function classifySingle(core: AnalyzedSegment, after: readonly AnalyzedSegment[]): SyllableType {
  const audible = soundsAfter(after);
  if (audible.length === 0) return 'open';
  const long = core.pairing?.vowel?.quality === 'long';
  const last = after[after.length - 1] as AnalyzedSegment;
  const silentEEnding =
    last.text.startsWith('e') &&
    last !== audible[0] &&
    !last.nucleus &&
    last.phonemes.every((p) => !/[012]$/.test(p));
  return long && silentEEnding ? 'silent-e' : 'closed';
}

export interface SyllableInfo {
  /** The syllable with original capitals. */
  readonly text: string;
  /** Null for exception words, whose graphemes are not analysed. */
  readonly type: SyllableType | null;
}

/** Splits a word and labels each syllable. */
export function syllableTypes(word: string, options: SplitOptions = {}): SyllableInfo[] {
  return typesFromAnalysis(analyzeWord(word, options));
}

export function typesFromAnalysis(analysis: WordAnalysis): SyllableInfo[] {
  const segments = analysis.segments;
  if (!segments) return analysis.syllables.map((text) => ({ text, type: null }));
  const starts = [0, ...analysis.breaks];
  return analysis.syllables.map((text, k) => {
    const from = starts[k] as number;
    const to = from + text.length;
    const inside = segments.filter((s) => s.start >= from && s.start < to);
    return { text, type: classifySyllable(inside) };
  });
}
