import {
  alignPronunciation,
  contextAllows,
  isConsonantLetter,
  isVowelLetter,
  parseGraphemes,
  segmentHasVowelSound,
} from '../src/graphemes';
import { ALL_PAIRINGS, pairingsUpTo, type SoundPairing } from '../src/skills';

const texts = (word: string, skill: 1 | 2 | 3 | 4 | 5): string[] | number =>
  ((r) =>
    r.complete
      ? r.segments.map((s) => (s.split === 'vowel' ? `${s.text}_` : s.text))
      : (r.failedAt as number))(parseGraphemes(word, pairingsUpTo(skill)));

describe('parseGraphemes (spelling only, longest match first, taught graphemes only)', () => {
  it('keeps blends as separate letters (the old splitter made "str" one sound)', () => {
    expect(texts('street', 4)).toEqual(['s', 't', 'r', 'ee', 't']);
    expect(texts('splash', 2)).toEqual(['s', 'p', 'l', 'a', 'sh']);
  });

  it('takes the longest grapheme taught so far', () => {
    expect(texts('night', 4)).toEqual(['n', 'igh', 't']);
    expect(texts('match', 2)).toEqual(['m', 'a', 'tch']);
    expect(texts('ship', 2)).toEqual(['sh', 'i', 'p']);
    expect(texts('bell', 1)).toEqual(['b', 'e', 'll']);
  });

  it('fails where no taught grapheme fits (a q without u)', () => {
    expect(texts('iraq', 5)).toBe(3);
    expect(texts('quiz', 1)).toEqual(['qu', 'i', 'z']);
  });

  it('is spelling only: ship parses as s-h-i-p at skill 1, so the sound check must reject it', () => {
    expect(texts('ship', 1)).toEqual(['s', 'h', 'i', 'p']);
  });

  it('reads split vowels from skill 3 (m-a_e-k), but only before a final or consonant-led e', () => {
    expect(texts('make', 2)).toEqual(['m', 'a', 'k', 'e']);
    expect(texts('make', 3)).toEqual(['m', 'a_', 'k', 'e']);
    expect(texts('makes', 3)).toEqual(['m', 'a_', 'k', 'e', 's']);
    expect(texts('lately', 3)).toEqual(['l', 'a_', 't', 'e', 'l', 'y']);
  });

  it('does not take a split vowel when the middle is not a single consonant grapheme', () => {
    expect(texts('ache', 3)).toEqual(['a_', 'ch', 'e']);
    expect(texts('agree', 4)).toEqual(['a', 'g', 'r', 'ee']);
  });
});

describe('letters', () => {
  it('splits vowels and consonants', () => {
    expect(isVowelLetter('a')).toBe(true);
    expect(isVowelLetter('y')).toBe(false);
    expect(isConsonantLetter('y')).toBe(true);
    expect(isConsonantLetter('e')).toBe(false);
    expect(isConsonantLetter('')).toBe(false);
    expect(isConsonantLetter('B')).toBe(false);
  });
});

describe('contextAllows', () => {
  const base: SoundPairing = { id: 'x', grapheme: 'e', phonemes: [], skill: 4, example: 'x' };
  it('checks every kind of context', () => {
    expect(contextAllows(base, 'horse', 4, 5)).toBe(true);
    expect(contextAllows({ ...base, context: { before: ['k'] } }, 'ink', 1, 2)).toBe(true);
    expect(contextAllows({ ...base, context: { before: ['k'] } }, 'in', 1, 2)).toBe(false);
    expect(contextAllows({ ...base, context: { after: ['s'] } }, 'horse', 4, 5)).toBe(true);
    expect(contextAllows({ ...base, context: { after: ['c'] } }, 'horse', 4, 5)).toBe(false);
    expect(contextAllows({ ...base, context: { afterConsonant: true } }, 'table', 3, 5)).toBe(true);
    expect(contextAllows({ ...base, context: { afterConsonant: true } }, 'aisle', 0, 1)).toBe(
      false,
    );
    expect(contextAllows({ ...base, context: { end: 'word' } }, 'jumped', 4, 6)).toBe(true);
    expect(contextAllows({ ...base, context: { end: 'word' } }, 'edge', 0, 2)).toBe(false);
    expect(contextAllows({ ...base, context: { end: 'word-or-s' } }, 'horses', 4, 5)).toBe(true);
    expect(contextAllows({ ...base, context: { end: 'word-or-s' } }, 'horsey', 4, 5)).toBe(false);
    expect(contextAllows({ ...base, context: { end: 'word-s-or-d' } }, 'tabled', 3, 5)).toBe(true);
    expect(contextAllows({ ...base, context: { end: 'word-s-or-d' } }, 'tablet', 3, 5)).toBe(false);
  });
});

describe('alignPronunciation (sounds from the dictionary, never letter guessing)', () => {
  const aligned = (word: string, pron: string) =>
    alignPronunciation(word, pron.split(' '), ALL_PAIRINGS)?.segments.map(
      (s) => `${s.text}=${s.phonemes.join('.')}`,
    );

  it('lines up each grapheme with its real sounds', () => {
    expect(aligned('night', 'N AY1 T')).toEqual(['n=N', 'igh=AY1', 't=T']);
    expect(aligned('street', 'S T R IY1 T')).toEqual(['s=S', 't=T', 'r=R', 'ee=IY1', 't=T']);
    expect(aligned('these', 'DH IY1 Z')).toEqual(['th=DH', 'e=IY1', 's=Z', 'e=']);
    expect(aligned('box', 'B AA1 K S')).toEqual(['b=B', 'o=AA1', 'x=K.S']);
  });

  it('marks split vowels on both letters', () => {
    const result = alignPronunciation('make', ['M', 'EY1', 'K'], ALL_PAIRINGS);
    expect(result?.segments.map((s) => s.split ?? '-')).toEqual(['-', 'vowel', '-', 'e']);
    expect(result?.irregularCount).toBe(0);
  });

  it('counts irregular pairings', () => {
    expect(
      alignPronunciation('was', ['W', 'AA1', 'Z'], ALL_PAIRINGS)?.irregularCount,
    ).toBeGreaterThan(0);
  });

  it('respects stress restrictions on vowel pairings', () => {
    expect(alignPronunciation('was', ['W', 'AA1', 'Z'], pairingsUpTo(5))).toBeNull();
    expect(alignPronunciation('sofa', ['S', 'OW1', 'F', 'AH0'], pairingsUpTo(3))).not.toBeNull();
    expect(alignPronunciation('sofa', ['S', 'OW1', 'F', 'AH1'], pairingsUpTo(3))).toBeNull();
  });

  it('returns null when the sounds do not fit the spelling', () => {
    expect(alignPronunciation('cat', ['D', 'AO1', 'G'], ALL_PAIRINGS)).toBeNull();
    expect(alignPronunciation('cat', ['K', 'AE1', 'T', 'S'], ALL_PAIRINGS)).toBeNull();
    expect(alignPronunciation('cat', ['K', 'AE1', 'T', 'T'], ALL_PAIRINGS)).toBeNull();
  });

  it('breaks ties: longer grapheme first, regardless of the order the pairings are listed', () => {
    const p = (grapheme: string, sounds: string[]): SoundPairing => ({
      id: `${grapheme}>${sounds.join('-')}`,
      grapheme,
      phonemes: sounds,
      skill: 1,
      example: grapheme,
    });
    const pairings = [p('a', ['P']), p('bc', ['K']), p('ab', ['P']), p('c', ['K'])];
    expect(alignPronunciation('abc', ['P', 'K'], pairings)?.segments.map((s) => s.text)).toEqual([
      'ab',
      'c',
    ]);
    const reversed = [p('ab', ['P']), p('c', ['K']), p('a', ['P']), p('bc', ['K'])];
    expect(alignPronunciation('abc', ['P', 'K'], reversed)?.segments.map((s) => s.text)).toEqual([
      'ab',
      'c',
    ]);
  });

  it('accepts lowercase letters only', () => {
    expect(() => alignPronunciation('Cat', ['K', 'AE1', 'T'], ALL_PAIRINGS)).toThrow(RangeError);
  });

  it('finds the vowel sound of a segment', () => {
    const segments = alignPronunciation('cat', ['K', 'AE1', 'T'], ALL_PAIRINGS)?.segments ?? [];
    expect(segments.map(segmentHasVowelSound)).toEqual([false, true, false]);
  });
});
