/**
 * Syllable splitter (our own; the old web splitter is never reused).
 *
 * Order of work for one word:
 * 1. The exceptions table, for words the rules cannot handle.
 * 2. Line the word up with its dictionary sounds so each grapheme knows its sound
 *    (or, for words not in the dictionary, parse the spelling with the taught graphemes).
 * 3. Each vowel sound is the core of one syllable.
 * 4. Prefixes, suffixes and compound parts get a break, when their sounds check out.
 * 5. Between two vowel sounds, the consonants decide the break:
 *    none: between the vowels (li-on); one: VC/V after a short stressed vowel (cab-in),
 *    otherwise V/CV (ro-bot); more: keep a taught blend together on the right
 *    (hun-dred, se-cret) and split the rest (sand-wich, pump-kin); doubled letters split
 *    (rab-bit); a consonant before -le joins it (ta-ble) but ck stays (pick-le).
 * 6. Breaks are mapped back to the original letters, so capitals are kept.
 */
import { bundledDictionary } from './data/default-dictionary';
import { SYLLABLE_EXCEPTIONS } from './data/syllable-exceptions';
import type { PronunciationDictionary } from './dictionary';
import {
  alignPronunciation,
  isConsonantLetter,
  isVowelLetter,
  parseGraphemes,
  segmentHasVowelSound,
  type GraphemeSegment,
} from './graphemes';
import { findMorphParts } from './morphology';
import { countVowelSounds, stressOf } from './phonemes';
import { ALL_PAIRINGS, TAUGHT_BLENDS, TAUGHT_PAIRINGS, type SoundPairing } from './skills';

export type SplitSource = 'exception' | 'pronunciation' | 'rules';

export interface AnalyzedSegment extends GraphemeSegment {
  /** True when this grapheme is the vowel core of a syllable. */
  readonly nucleus: boolean;
}

export interface WordAnalysis {
  /** The word as given (letters only), with its original capitals. */
  readonly word: string;
  /** Syllables with the original capitals. Their concatenation is the word. */
  readonly syllables: readonly string[];
  /** Letter index where each syllable after the first starts. */
  readonly breaks: readonly number[];
  readonly source: SplitSource;
  /** Graphemes of the lowercase word; absent for exception words. */
  readonly segments?: readonly AnalyzedSegment[];
  /** The pronunciation used, when one was found. */
  readonly pronunciation?: readonly string[];
}

export interface SplitOptions {
  /** Use this pronunciation instead of looking the word up (pseudo-words). */
  readonly pronunciation?: readonly string[];
  readonly dictionary?: PronunciationDictionary;
}

/** Two-letter graphemes that are split down the middle at a syllable break (rab-bit, ex-cite). */
const SPLITTABLE = new Set([
  'bb',
  'cc',
  'dd',
  'ff',
  'gg',
  'll',
  'mm',
  'nn',
  'pp',
  'rr',
  'ss',
  'tt',
  'zz',
  'xc',
]);
const NEVER_STARTS_SYLLABLE = new Set(['ck', 'ng', 'x', 'tch', 'dge', 'xc', 'mn', 'mb']);
const BLENDS = new Set(TAUGHT_BLENDS);

function sliceByBreaks(word: string, breaks: readonly number[]): string[] {
  const cuts = [0, ...breaks, word.length];
  const syllables: string[] = [];
  for (let k = 0; k + 1 < cuts.length; k += 1) {
    syllables.push(word.slice(cuts[k], cuts[k + 1]));
  }
  return syllables;
}

/** Splits one word made of letters only (A-Z, a-z). Throws for anything else. */
export function analyzeWord(word: string, options: SplitOptions = {}): WordAnalysis {
  if (!/^[A-Za-z]+$/.test(word)) {
    throw new RangeError(`analyzeWord expects letters only, got "${word}"`);
  }
  const lower = word.toLowerCase();
  const exception = SYLLABLE_EXCEPTIONS[lower];
  if (exception && !options.pronunciation) {
    const breaks: number[] = [];
    let at = 0;
    for (const part of exception.slice(0, -1)) {
      at += part.length;
      breaks.push(at);
    }
    return { word, syllables: sliceByBreaks(word, breaks), breaks, source: 'exception' };
  }

  const dictionary = options.dictionary ?? bundledDictionary();
  // Prefer the fullest pronunciation (most vowel sounds): it matches the written vowels
  // best (in-ter-est-ing, not in-terest-ing).
  const candidates = options.pronunciation
    ? [options.pronunciation]
    : [...(dictionary.lookup(lower) ?? [])].sort(
        (a, b) => countVowelSounds(b) - countVowelSounds(a),
      );
  for (const pronunciation of candidates) {
    const alignment = alignPronunciation(lower, pronunciation, ALL_PAIRINGS);
    if (!alignment) continue;
    const segments = alignment.segments.map((s) => ({ ...s, nucleus: segmentHasVowelSound(s) }));
    const forced = findMorphParts(lower, pronunciation, dictionary)
      .filter((part) => part.makesSyllable && part.spellingChange !== true)
      .map((part) => part.boundary);
    const breaks = placeBreaks(segments, forced, true);
    return {
      word,
      syllables: sliceByBreaks(word, breaks),
      breaks,
      source: 'pronunciation',
      segments,
      pronunciation,
    };
  }

  const segments = segmentsByRules(lower);
  const breaks = placeBreaks(segments, [], false);
  return { word, syllables: sliceByBreaks(word, breaks), breaks, source: 'rules', segments };
}

/** Spelling-only analysis for words with no known pronunciation. */
function segmentsByRules(word: string): AnalyzedSegment[] {
  const parsed = parseGraphemes(word, TAUGHT_PAIRINGS);
  const segments: GraphemeSegment[] = [...parsed.segments];
  let position = parsed.complete ? word.length : (parsed.failedAt as number);
  // Letters no taught grapheme covers (for example a lone "q") become one-letter segments.
  while (position < word.length) {
    const rest = parseGraphemes(word.slice(position + 1), TAUGHT_PAIRINGS);
    segments.push({
      text: word.charAt(position),
      start: position,
      end: position + 1,
      pairing: null,
      phonemes: [],
    });
    for (const s of rest.segments) {
      segments.push({ ...s, start: s.start + position + 1, end: s.end + position + 1 });
    }
    position = rest.complete ? word.length : position + 1 + (rest.failedAt as number);
  }
  const nuclei = segments.map((segment, k) => isNucleusByRules(word, segments, k, segment));
  // A word always has at least one syllable; if the rules found none, the first vowel letter is it.
  if (!nuclei.includes(true)) {
    const first = segments.findIndex((s) => /[aeiouy]/.test(s.text));
    if (first >= 0) nuclei[first] = true;
  }
  return segments.map((segment, k) => ({ ...segment, nucleus: nuclei[k] as boolean }));
}

const VOWEL_SPELLINGS: ReadonlySet<string> = new Set(
  TAUGHT_PAIRINGS.filter((p) => p.vowel && p.vowel.shape !== 'split').map((p) => p.grapheme),
);

function isNucleusByRules(
  word: string,
  segments: readonly GraphemeSegment[],
  index: number,
  segment: GraphemeSegment,
): boolean {
  if (segment.split === 'e') return false;
  if (segment.split === 'vowel') return true;
  const text = segment.text;
  const atEnd = segment.end === word.length;
  const before = word.charAt(segment.start - 1);
  if (text === 'y') {
    const next = word.charAt(segment.end);
    return segment.start > 0 && !isVowelLetter(next);
  }
  if (text === 'e' && atEnd && segment.start > 0 && isConsonantLetter(before)) {
    // Final e after a consonant is silent when the word already has a vowel (cake, dance).
    return !segments.slice(0, index).some((s) => /[aeiouy]/.test(s.text));
  }
  if (text === 'ed' && atEnd) return before === 't' || before === 'd';
  if (text === 'es' && atEnd) return /(s|x|z|ch|sh|c|g)$/.test(word.slice(0, segment.start));
  return VOWEL_SPELLINGS.has(text);
}

interface ConsonantUnit {
  readonly text: string;
  readonly start: number;
}

/** Consonant letters between two syllable cores, with silent letters glued to the left. */
function consonantUnits(between: readonly AnalyzedSegment[]): ConsonantUnit[] {
  const units: ConsonantUnit[] = [];
  for (const segment of between) {
    const silent =
      segment.split === 'e' || (segment.pairing !== null && segment.phonemes.length === 0);
    if (silent) continue;
    if (SPLITTABLE.has(segment.text)) {
      units.push({ text: segment.text.charAt(0), start: segment.start });
      units.push({ text: segment.text.charAt(1), start: segment.start + 1 });
    } else {
      units.push({ text: segment.text, start: segment.start });
    }
  }
  return units;
}

function canStartSyllable(units: readonly ConsonantUnit[]): boolean {
  if (units.length === 1) return !NEVER_STARTS_SYLLABLE.has((units[0] as ConsonantUnit).text);
  return BLENDS.has(units.map((u) => u.text).join(''));
}

function vowelQuality(segment: AnalyzedSegment, withSounds: boolean): 'short' | 'long' | 'other' {
  const pairing: SoundPairing | null = segment.pairing;
  if (!withSounds || pairing === null) return 'other';
  const quality = pairing.vowel?.quality;
  if (quality === 'long') return 'long';
  if (quality !== 'short') return 'other';
  // Only a short vowel with the main stress keeps the next consonant (lem-on, hos-pi-tal).
  const vowelSound = segment.phonemes.find((p) => stressOf(p) !== null) as string;
  return stressOf(vowelSound) === 1 ? 'short' : 'other';
}

function placeBreaks(
  segments: readonly AnalyzedSegment[],
  forced: readonly number[],
  withSounds: boolean,
): number[] {
  const cores = segments.flatMap((s, k) => (s.nucleus ? [k] : []));
  const breaks: number[] = [];
  for (let n = 0; n + 1 < cores.length; n += 1) {
    const leftIndex = cores[n] as number;
    const rightIndex = cores[n + 1] as number;
    const left = segments[leftIndex] as AnalyzedSegment;
    const right = segments[rightIndex] as AnalyzedSegment;
    const forcedBreak = forced.find((b) => b > left.start && b <= right.start);
    if (forcedBreak !== undefined && segments.some((s) => s.start === forcedBreak)) {
      breaks.push(forcedBreak);
      continue;
    }
    const units = consonantUnits(segments.slice(leftIndex + 1, rightIndex));
    breaks.push(breakBetween(left, right, units, withSounds));
  }
  return breaks;
}

function breakBetween(
  left: AnalyzedSegment,
  right: AnalyzedSegment,
  units: readonly ConsonantUnit[],
  withSounds: boolean,
): number {
  if (units.length === 0) return right.start;
  const last = units[units.length - 1] as ConsonantUnit;
  if (right.text === 'le' && right.end === right.start + 2 && isConsonantLeCore(right)) {
    return last.text === 'ck' ? right.start : last.start;
  }
  // One consonant: V/CV unless the first vowel is short and stressed (VC/V).
  // Two or more: split them (VC/CV) unless the first vowel is long, or it is weak and the
  // whole group is an r- or l-blend (se-cret, a-gree); s-blends split (es-cape).
  const quality = vowelQuality(left, withSounds);
  const first = units[0] as ConsonantUnit;
  const wholeGroupMayMove =
    units.length === 1 ||
    quality === 'long' ||
    (quality === 'other' && withSounds && first.text !== 's');
  const firstAllowed = quality === 'short' || !wholeGroupMayMove ? 1 : 0;
  for (let k = firstAllowed; k < units.length; k += 1) {
    if (canStartSyllable(units.slice(k))) return (units[k] as ConsonantUnit).start;
  }
  return right.start;
}

function isConsonantLeCore(segment: AnalyzedSegment): boolean {
  return segment.pairing === null || segment.pairing.vowel?.shape === 'consonant-le';
}

export interface WordToken {
  readonly kind: 'word';
  /** The word as written, including inner apostrophes (don't, children's). */
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export interface OtherToken {
  readonly kind: 'other';
  /** Spaces, punctuation, digits and symbols, exactly as written. */
  readonly text: string;
  readonly start: number;
  readonly end: number;
}

export type TextToken = WordToken | OtherToken;

const WORD_PATTERN = /[A-Za-z]+(?:['’][A-Za-z]+)*/g;

/**
 * Splits text into word tokens and everything else, keeping every character, so
 * punctuation is never glued to a word ("table," -> "table" + ",").
 */
export function tokenize(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  let last = 0;
  for (const match of text.matchAll(WORD_PATTERN)) {
    const start = match.index;
    if (start > last)
      tokens.push({ kind: 'other', text: text.slice(last, start), start: last, end: start });
    const end = start + match[0].length;
    tokens.push({ kind: 'word', text: match[0], start, end });
    last = end;
  }
  if (last < text.length)
    tokens.push({ kind: 'other', text: text.slice(last), start: last, end: text.length });
  return tokens;
}

export interface WordSplit {
  /** Text before the word (quotes, brackets). */
  readonly leading: string;
  /** The word, with original capitals and any inner apostrophe. */
  readonly word: string;
  /** Text after the word (punctuation). */
  readonly trailing: string;
  /** Syllables of the word; empty when the input has no letters. */
  readonly syllables: readonly string[];
  readonly source: SplitSource | null;
}

/**
 * Splits a tapped word such as "Wednesday," or "(table)" into leading text, syllables
 * and trailing text. The part after an apostrophe stays on the last syllable (chil-dren's).
 */
export function splitWord(raw: string, options: SplitOptions = {}): WordSplit {
  const tokens = tokenize(raw);
  const index = tokens.findIndex((t) => t.kind === 'word');
  if (index < 0) return { leading: raw, word: '', trailing: '', syllables: [], source: null };
  const wordToken = tokens[index] as WordToken;
  const leading = raw.slice(0, wordToken.start);
  const trailing = raw.slice(wordToken.end);
  const apostrophe = wordToken.text.search(/['’]/);
  const letters = apostrophe < 0 ? wordToken.text : wordToken.text.slice(0, apostrophe);
  const tail = apostrophe < 0 ? '' : wordToken.text.slice(apostrophe);
  const analysis = analyzeWord(letters, options);
  const syllables = [...analysis.syllables];
  syllables[syllables.length - 1] += tail;
  return { leading, word: wordToken.text, trailing, syllables, source: analysis.source };
}

/** Splits every word in a passage; other text is passed through unchanged. */
export function splitText(
  text: string,
  options: SplitOptions = {},
): readonly (OtherToken | (WordToken & { readonly syllables: readonly string[] }))[] {
  return tokenize(text).map((token) =>
    token.kind === 'word'
      ? { ...token, syllables: splitWord(token.text, options).syllables }
      : token,
  );
}
