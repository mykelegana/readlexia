/**
 * Pronunciation dictionary. Real-word sounds come from a subset of the CMU Pronouncing
 * Dictionary (see src/data/cmudict-subset.ts for its licence). Each phoneme with its stress
 * digit is stored as one character to keep the app small; this module turns it back
 * into ARPAbet.
 */
import { CONSONANT_PHONEMES, VOWEL_PHONEMES } from './phonemes';

const TOKENS: readonly string[] = [
  ...CONSONANT_PHONEMES,
  ...VOWEL_PHONEMES.flatMap((vowel) => [`${vowel}0`, `${vowel}1`, `${vowel}2`]),
];

/** One printable character per token. 69 tokens; no space, comma, quote or backslash. */
const CODE_CHARS =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!#$%&()*+-./:;<=>?@[]^_{}~';

const CODE_BY_TOKEN = new Map<string, string>(TOKENS.map((t, i) => [t, CODE_CHARS.charAt(i)]));
const TOKEN_BY_CODE = new Map<string, string>(TOKENS.map((t, i) => [CODE_CHARS.charAt(i), t]));

export function encodePronunciation(phonemes: readonly string[]): string {
  return phonemes
    .map((phoneme) => {
      const code = CODE_BY_TOKEN.get(phoneme);
      if (code === undefined) throw new RangeError(`Cannot encode phoneme "${phoneme}"`);
      return code;
    })
    .join('');
}

export function decodePronunciation(encoded: string): string[] {
  return [...encoded].map((code) => {
    const token = TOKEN_BY_CODE.get(code);
    if (token === undefined) throw new RangeError(`Unknown phoneme code "${code}"`);
    return token;
  });
}

export type Pronunciations = readonly (readonly string[])[];

export interface PronunciationDictionary {
  /** All pronunciations of a lowercase word, most common first, or undefined. */
  lookup(word: string): Pronunciations | undefined;
  has(word: string): boolean;
  readonly size: number;
}

/**
 * Builds a dictionary from the compact text format: one entry per line,
 * "word<space>code[,code...]".
 */
export function createDictionary(encoded: string): PronunciationDictionary {
  const entries = new Map<string, string>();
  for (const line of encoded.split('\n')) {
    if (line === '') continue;
    const space = line.indexOf(' ');
    if (space <= 0) throw new RangeError(`Bad dictionary line "${line}"`);
    entries.set(line.slice(0, space), line.slice(space + 1));
  }
  const decoded = new Map<string, Pronunciations>();
  return {
    lookup(word: string): Pronunciations | undefined {
      const cached = decoded.get(word);
      if (cached) return cached;
      const raw = entries.get(word);
      if (raw === undefined) return undefined;
      const value = raw.split(',').map(decodePronunciation);
      decoded.set(word, value);
      return value;
    },
    has(word: string): boolean {
      return entries.has(word);
    },
    size: entries.size,
  };
}

/** Builds the compact text format from a map of word -> pronunciations. */
export function serializeDictionary(entries: ReadonlyMap<string, Pronunciations>): string {
  return [...entries.keys()]
    .sort()
    .map(
      (word) =>
        `${word} ${(entries.get(word) as Pronunciations).map(encodePronunciation).join(',')}`,
    )
    .join('\n');
}
