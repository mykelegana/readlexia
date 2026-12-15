/**
 * Grapheme parsing.
 *
 * 1. parseGraphemes: spelling only, longest match first, using only the graphemes the
 *    learner has been taught. This is the first step of the decodability checker.
 * 2. alignPronunciation: lines up a word's spelling with its dictionary sounds, so each
 *    grapheme gets its real phonemes (n -> N, igh -> AY1, t -> T). Sounds never come
 *    from guessing letter by letter.
 */
import { basePhoneme, isVowelPhoneme, stressOf } from './phonemes';
import type { SoundPairing } from './skills';

export interface GraphemeSegment {
  /** Letters of this grapheme as they appear in the (lowercase) word. */
  readonly text: string;
  /** Start index in the word. */
  readonly start: number;
  /** End index (exclusive). */
  readonly end: number;
  /** The sound pairing used, or null when only the spelling was parsed. */
  readonly pairing: SoundPairing | null;
  /** Phonemes with stress digits; empty for silent letters or a spelling-only parse. */
  readonly phonemes: readonly string[];
  /** Set on both parts of a split vowel such as a_e in "make". */
  readonly split?: 'vowel' | 'e';
}

const VOWEL_LETTERS = new Set(['a', 'e', 'i', 'o', 'u']);

export function isVowelLetter(letter: string): boolean {
  return VOWEL_LETTERS.has(letter);
}

/** A letter other than a, e, i, o, u. */
export function isConsonantLetter(letter: string): boolean {
  return /^[a-z]$/.test(letter) && !VOWEL_LETTERS.has(letter);
}

/** True when the pairing's spelling rules allow it at word[start, end). */
export function contextAllows(
  pairing: SoundPairing,
  word: string,
  start: number,
  end: number,
): boolean {
  const context = pairing.context;
  if (!context) return true;
  const rest = word.slice(end);
  if (context.before && !context.before.some((letters) => rest.startsWith(letters))) {
    return false;
  }
  if (context.after && !context.after.some((letters) => word.slice(0, start).endsWith(letters))) {
    return false;
  }
  if (context.afterConsonant && !isConsonantLetter(word.charAt(start - 1))) {
    return false;
  }
  if (context.end === 'word' && rest !== '') return false;
  if (context.end === 'word-or-s' && rest !== '' && rest !== 's') return false;
  if (context.end === 'word-s-or-d' && rest !== '' && rest !== 's' && rest !== 'd') return false;
  return true;
}

interface PairingIndex {
  /** Ordinary pairings grouped by their first letter. */
  readonly byFirstLetter: ReadonlyMap<string, readonly SoundPairing[]>;
  /** Split vowel pairings (a_e) grouped by their vowel letter. */
  readonly splitByVowel: ReadonlyMap<string, readonly SoundPairing[]>;
}

const indexCache = new WeakMap<readonly SoundPairing[], PairingIndex>();

function indexPairings(pairings: readonly SoundPairing[]): PairingIndex {
  const cached = indexCache.get(pairings);
  if (cached) return cached;
  const byFirstLetter = new Map<string, SoundPairing[]>();
  const splitByVowel = new Map<string, SoundPairing[]>();
  for (const pairing of pairings) {
    const isSplit = pairing.vowel?.shape === 'split';
    const map = isSplit ? splitByVowel : byFirstLetter;
    const key = pairing.grapheme.charAt(0);
    const list = map.get(key) ?? [];
    list.push(pairing);
    map.set(key, list);
  }
  const index: PairingIndex = { byFirstLetter, splitByVowel };
  indexCache.set(pairings, index);
  return index;
}

/** Ordinary pairings whose spelling matches the word at `start` and whose context allows it. */
function matchingPairings(
  index: PairingIndex,
  word: string,
  start: number,
): readonly SoundPairing[] {
  const candidates = index.byFirstLetter.get(word.charAt(start)) ?? [];
  return candidates.filter(
    (p) =>
      word.startsWith(p.grapheme, start) &&
      contextAllows(p, word, start, start + p.grapheme.length),
  );
}

/** The "e" of a split vowel must end the word or be followed by a consonant (makes, lately). */
function splitEndAllowed(word: string, ePosition: number): boolean {
  if (word.charAt(ePosition) !== 'e') return false;
  const next = word.charAt(ePosition + 1);
  return next === '' || isConsonantLetter(next);
}

export interface ParseResult {
  /** True when every letter was covered by a taught grapheme. */
  readonly complete: boolean;
  readonly segments: readonly GraphemeSegment[];
  /** Index of the first letter no taught grapheme could cover (only when incomplete). */
  readonly failedAt?: number;
}

/**
 * Splits a lowercase word into graphemes, reading left to right and taking the longest
 * grapheme the learner has been taught at each position. A single vowel followed by one
 * consonant grapheme and a final e is read as a split vowel (m-a_e-k) when split vowels
 * have been taught.
 */
export function parseGraphemes(word: string, pairings: readonly SoundPairing[]): ParseResult {
  const index = indexPairings(pairings);
  const segments: GraphemeSegment[] = [];
  let position = 0;
  while (position < word.length) {
    const longest = longestGrapheme(matchingPairings(index, word, position));
    if (longest === null) {
      return { complete: false, segments, failedAt: position };
    }
    const split = longest.length === 1 ? splitAt(index, word, position) : null;
    if (split) {
      segments.push(
        {
          text: word.charAt(position),
          start: position,
          end: position + 1,
          pairing: null,
          phonemes: [],
          split: 'vowel',
        },
        {
          text: split.consonant,
          start: position + 1,
          end: split.ePosition,
          pairing: null,
          phonemes: [],
        },
        {
          text: 'e',
          start: split.ePosition,
          end: split.ePosition + 1,
          pairing: null,
          phonemes: [],
          split: 'e',
        },
      );
      position = split.ePosition + 1;
      continue;
    }
    segments.push({
      text: longest,
      start: position,
      end: position + longest.length,
      pairing: null,
      phonemes: [],
    });
    position += longest.length;
  }
  return { complete: true, segments };
}

function longestGrapheme(pairings: readonly SoundPairing[]): string | null {
  let best: string | null = null;
  for (const pairing of pairings) {
    if (best === null || pairing.grapheme.length > best.length) {
      best = pairing.grapheme;
    }
  }
  return best;
}

function splitAt(
  index: PairingIndex,
  word: string,
  position: number,
): { consonant: string; ePosition: number } | null {
  if (!(index.splitByVowel.get(word.charAt(position)) ?? []).length) return null;
  const consonant = longestGrapheme(
    matchingPairings(index, word, position + 1).filter((p) => !p.vowel && p.phonemes.length > 0),
  );
  if (consonant === null) return null;
  const ePosition = position + 1 + consonant.length;
  return splitEndAllowed(word, ePosition) ? { consonant, ePosition } : null;
}

export interface Alignment {
  readonly segments: readonly GraphemeSegment[];
  /** How many segments use an irregular (never taught) pairing. */
  readonly irregularCount: number;
}

function phonemesMatch(
  pairing: SoundPairing,
  pronunciation: readonly string[],
  at: number,
): boolean {
  const expected = pairing.phonemes;
  if (at + expected.length > pronunciation.length) return false;
  for (let k = 0; k < expected.length; k += 1) {
    const actual = pronunciation[at + k] as string;
    if (basePhoneme(actual) !== expected[k]) return false;
    if (pairing.stress && isVowelPhoneme(actual)) {
      const stress = stressOf(actual);
      if (pairing.stress === 'unstressed' && stress !== 0) return false;
      if (pairing.stress === 'stressed' && stress === 0) return false;
    }
  }
  return true;
}

interface Candidate {
  readonly segments: readonly GraphemeSegment[];
  readonly irregularCount: number;
}

function irregular(pairing: SoundPairing): number {
  return pairing.skill === 'irregular' ? 1 : 0;
}

/** Silent letters that are not the e of a split vowel ("e" in house, not in make). */
function lonelySilentCount(segments: readonly GraphemeSegment[]): number {
  return segments.filter((s) => s.phonemes.length === 0 && s.split === undefined).length;
}

/**
 * Prefers fewer irregular pairings, then fewer graphemes (longer graphemes), then the
 * longer grapheme at the first place the two alignments differ (longest match first),
 * then a split vowel over a lone silent e (th-e_e-s, not th-e-s-e).
 */
function better(a: Candidate, b: Candidate): boolean {
  if (a.irregularCount !== b.irregularCount) return a.irregularCount < b.irregularCount;
  if (a.segments.length !== b.segments.length) return a.segments.length < b.segments.length;
  for (let k = 0; k < a.segments.length; k += 1) {
    const lengthA = (a.segments[k] as GraphemeSegment).text.length;
    const lengthB = (b.segments[k] as GraphemeSegment).text.length;
    if (lengthA !== lengthB) return lengthA > lengthB;
  }
  return lonelySilentCount(a.segments) < lonelySilentCount(b.segments);
}

/**
 * Lines up a lowercase word with one dictionary pronunciation using the given pairings.
 * Returns null when the spelling and the sounds cannot be matched with those pairings.
 */
export function alignPronunciation(
  word: string,
  pronunciation: readonly string[],
  pairings: readonly SoundPairing[],
): Alignment | null {
  if (!/^[a-z]+$/.test(word)) {
    throw new RangeError(`alignPronunciation expects lowercase letters only, got "${word}"`);
  }
  const index = indexPairings(pairings);
  const memo = new Map<number, Candidate | null>();
  const width = pronunciation.length + 1;

  const solve = (position: number, at: number): Candidate | null => {
    if (position === word.length) {
      return at === pronunciation.length ? { segments: [], irregularCount: 0 } : null;
    }
    const key = position * width + at;
    if (memo.has(key)) return memo.get(key) as Candidate | null;
    let best: Candidate | null = null;
    const consider = (
      head: readonly GraphemeSegment[],
      irregularHead: number,
      next: number,
      nextAt: number,
    ): void => {
      const rest = solve(next, nextAt);
      if (rest === null) return;
      const candidate: Candidate = {
        segments: [...head, ...rest.segments],
        irregularCount: irregularHead + rest.irregularCount,
      };
      if (best === null || better(candidate, best)) best = candidate;
    };

    for (const pairing of matchingPairings(index, word, position)) {
      if (!phonemesMatch(pairing, pronunciation, at)) continue;
      const end = position + pairing.grapheme.length;
      const count = pairing.phonemes.length;
      consider(
        [
          {
            text: pairing.grapheme,
            start: position,
            end,
            pairing,
            phonemes: pronunciation.slice(at, at + count),
          },
        ],
        irregular(pairing),
        end,
        at + count,
      );
    }

    for (const splitPairing of index.splitByVowel.get(word.charAt(position)) ?? []) {
      if (!phonemesMatch(splitPairing, pronunciation, at)) continue;
      const vowelEnd = at + splitPairing.phonemes.length;
      for (const middle of matchingPairings(index, word, position + 1)) {
        if (middle.vowel || middle.phonemes.length === 0) continue;
        const ePosition = position + 1 + middle.grapheme.length;
        if (!splitEndAllowed(word, ePosition) || !phonemesMatch(middle, pronunciation, vowelEnd)) {
          continue;
        }
        const middleEnd = vowelEnd + middle.phonemes.length;
        consider(
          [
            {
              text: word.charAt(position),
              start: position,
              end: position + 1,
              pairing: splitPairing,
              phonemes: pronunciation.slice(at, vowelEnd),
              split: 'vowel',
            },
            {
              text: middle.grapheme,
              start: position + 1,
              end: ePosition,
              pairing: middle,
              phonemes: pronunciation.slice(vowelEnd, middleEnd),
            },
            {
              text: 'e',
              start: ePosition,
              end: ePosition + 1,
              pairing: splitPairing,
              phonemes: [],
              split: 'e',
            },
          ],
          irregular(splitPairing) + irregular(middle),
          ePosition + 1,
          middleEnd,
        );
      }
    }
    memo.set(key, best);
    return best;
  };

  const result = solve(0, 0);
  return result === null
    ? null
    : { segments: result.segments, irregularCount: result.irregularCount };
}

/** True when the segment carries a vowel sound (it is the core of a syllable). */
export function segmentHasVowelSound(segment: GraphemeSegment): boolean {
  return segment.phonemes.some(isVowelPhoneme);
}
