/**
 * Phoneme inventory. Readlexia stores sounds in ARPAbet, the notation of the CMU
 * Pronouncing Dictionary (for example "night" = N AY1 T). Vowels carry a stress digit:
 * 1 = main stress, 2 = secondary stress, 0 = unstressed. Consonants have no digit.
 */

export const VOWEL_PHONEMES = [
  'AA',
  'AE',
  'AH',
  'AO',
  'AW',
  'AY',
  'EH',
  'ER',
  'EY',
  'IH',
  'IY',
  'OW',
  'OY',
  'UH',
  'UW',
] as const;

export const CONSONANT_PHONEMES = [
  'B',
  'CH',
  'D',
  'DH',
  'F',
  'G',
  'HH',
  'JH',
  'K',
  'L',
  'M',
  'N',
  'NG',
  'P',
  'R',
  'S',
  'SH',
  'T',
  'TH',
  'V',
  'W',
  'Y',
  'Z',
  'ZH',
] as const;

export type VowelPhoneme = (typeof VOWEL_PHONEMES)[number];
export type ConsonantPhoneme = (typeof CONSONANT_PHONEMES)[number];
export type BasePhoneme = VowelPhoneme | ConsonantPhoneme;
export type Stress = 0 | 1 | 2;

const VOWEL_SET: ReadonlySet<string> = new Set(VOWEL_PHONEMES);
const CONSONANT_SET: ReadonlySet<string> = new Set(CONSONANT_PHONEMES);

/** "AY1" -> "AY", "T" -> "T". */
export function basePhoneme(phoneme: string): string {
  return phoneme.replace(/[012]$/, '');
}

/** True for a vowel phoneme with or without its stress digit. */
export function isVowelPhoneme(phoneme: string): boolean {
  return VOWEL_SET.has(basePhoneme(phoneme));
}

/** Stress digit of a vowel phoneme, or null for consonants and vowels written without one. */
export function stressOf(phoneme: string): Stress | null {
  const last = phoneme.charAt(phoneme.length - 1);
  if (last === '0' || last === '1' || last === '2') {
    return Number(last) as Stress;
  }
  return null;
}

/**
 * True when the string is a valid ARPAbet phoneme as stored by Readlexia: a consonant
 * without a digit, or a vowel with exactly one stress digit.
 */
export function isValidPhoneme(phoneme: string): boolean {
  if (CONSONANT_SET.has(phoneme)) {
    return true;
  }
  const stress = stressOf(phoneme);
  return stress !== null && VOWEL_SET.has(phoneme.slice(0, -1));
}

/** Count of vowel sounds, which is the number of spoken syllables. */
export function countVowelSounds(phonemes: readonly string[]): number {
  return phonemes.filter(isVowelPhoneme).length;
}

const IPA: Readonly<Record<BasePhoneme, string>> = {
  AA: 'ɑ',
  AE: 'æ',
  AH: 'ʌ',
  AO: 'ɔ',
  AW: 'aʊ',
  AY: 'aɪ',
  EH: 'ɛ',
  ER: 'ɝ',
  EY: 'eɪ',
  IH: 'ɪ',
  IY: 'i',
  OW: 'oʊ',
  OY: 'ɔɪ',
  UH: 'ʊ',
  UW: 'u',
  B: 'b',
  CH: 'tʃ',
  D: 'd',
  DH: 'ð',
  F: 'f',
  G: 'g',
  HH: 'h',
  JH: 'dʒ',
  K: 'k',
  L: 'l',
  M: 'm',
  N: 'n',
  NG: 'ŋ',
  P: 'p',
  R: 'r',
  S: 's',
  SH: 'ʃ',
  T: 't',
  TH: 'θ',
  V: 'v',
  W: 'w',
  Y: 'j',
  Z: 'z',
  ZH: 'ʒ',
};

/** IPA for one phoneme. Unstressed AH and ER are written as the schwa forms ə and ɚ. */
export function phonemeToIpa(phoneme: string): string {
  const base = basePhoneme(phoneme);
  if (!isValidPhoneme(phoneme)) {
    throw new RangeError(`Not an ARPAbet phoneme: ${phoneme}`);
  }
  if (stressOf(phoneme) === 0) {
    if (base === 'AH') return 'ə';
    if (base === 'ER') return 'ɚ';
  }
  return IPA[base as BasePhoneme];
}

/** IPA for a sequence, written between slashes: ["N", "AY1", "T"] -> "/naɪt/". */
export function toIpa(phonemes: readonly string[]): string {
  return `/${phonemes.map(phonemeToIpa).join('')}/`;
}
