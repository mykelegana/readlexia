/**
 * Decodability checker for AI-written passages (Feature 13).
 *
 * A word passes when it is on the high-frequency list of the current or an earlier level,
 * or when ALL of these hold:
 * 1. it parses into graphemes taught so far, reading left to right, longest match first;
 * 2. it is in the bundled dictionary and its real sounds (full form, not a weak form such
 *    as W AH0 Z for "was") line up with sounds taught for those graphemes (so "bread",
 *    "was" and "come" fail even though they look regular);
 * 3. it fits the word shapes taught so far: one syllable in skills 1-2, two in skills
 *    3-4, any number in skill 5; consonant blends from skill 2; prefixes and suffixes
 *    from skill 5 (plural -s from skill 1).
 * A passage passes only if every word passes, and it contains no digits or non-English
 * letters. The result lists every failing word and why.
 */
import { bundledDictionary } from './data/default-dictionary';
import { highFrequencyUpTo } from './data/high-frequency';
import type { PronunciationDictionary } from './dictionary';
import { alignPronunciation, parseGraphemes, type GraphemeSegment } from './graphemes';
import { findMorphParts } from './morphology';
import { countVowelSounds, isVowelPhoneme, stressOf } from './phonemes';
import { getSkill, pairingsUpTo, type SkillId } from './skills';
import { tokenize } from './syllables';

export type WordCheckReason =
  | 'high-frequency'
  | 'decodable'
  | 'not-a-word'
  | 'graphemes-not-taught'
  | 'not-in-dictionary'
  | 'sounds-not-taught'
  | 'too-many-syllables'
  | 'blend-not-taught'
  | 'affix-not-taught';

export interface WordCheck {
  /** The word as written in the passage. */
  readonly word: string;
  readonly passes: boolean;
  readonly reason: WordCheckReason;
  /** Plain-language detail for failures, used in the retry prompt and in logs. */
  readonly detail?: string;
}

export interface CheckOptions {
  readonly dictionary?: PronunciationDictionary;
  /** High-frequency words allowed (defaults to the bundled lists up to the skill). */
  readonly highFrequency?: ReadonlySet<string>;
}

function fail(word: string, reason: WordCheckReason, detail: string): WordCheck {
  return { word, passes: false, reason, detail };
}

function isConsonantSegment(segment: GraphemeSegment): boolean {
  return segment.phonemes.length > 0 && !segment.phonemes.some(isVowelPhoneme);
}

/** Checks one word (letters, optionally with an apostrophe) at a skill level. */
export function checkWord(word: string, skillId: SkillId, options: CheckOptions = {}): WordCheck {
  const lower = word.toLowerCase().replace(/’/g, "'");
  const highFrequency = options.highFrequency ?? highFrequencyUpTo(skillId);
  if (highFrequency.has(lower)) return { word, passes: true, reason: 'high-frequency' };
  if (!/^[a-z]+$/.test(lower)) {
    return fail(
      word,
      'not-a-word',
      'only plain letters a-z can be checked (no apostrophes, digits or accents)',
    );
  }

  const taught = pairingsUpTo(skillId);
  const parse = parseGraphemes(lower, taught);
  if (!parse.complete) {
    const at = parse.failedAt as number;
    return fail(
      word,
      'graphemes-not-taught',
      `"${lower.slice(at)}" (from letter ${at + 1}) uses graphemes not taught yet`,
    );
  }

  const dictionary = options.dictionary ?? bundledDictionary();
  const pronunciations = dictionary.lookup(lower);
  if (!pronunciations)
    return fail(word, 'not-in-dictionary', 'the word is not in the bundled dictionary');
  return checkSounds(word, lower, pronunciations, skillId, dictionary);
}

/**
 * Checks a word whose sounds are given instead of looked up (used for pseudo-words, which
 * are not in any dictionary). Steps 1 and 3 are the same as for real words.
 */
export function checkWordWithPronunciation(
  word: string,
  pronunciation: readonly string[],
  skillId: SkillId,
  options: CheckOptions = {},
): WordCheck {
  const lower = word.toLowerCase();
  if (!/^[a-z]+$/.test(lower))
    return fail(word, 'not-a-word', 'only plain letters a-z can be checked');
  const parse = parseGraphemes(lower, pairingsUpTo(skillId));
  if (!parse.complete) {
    return fail(
      word,
      'graphemes-not-taught',
      `uses graphemes not taught yet (from letter ${(parse.failedAt as number) + 1})`,
    );
  }
  return checkSounds(
    word,
    lower,
    [pronunciation],
    skillId,
    options.dictionary ?? bundledDictionary(),
  );
}

export interface DecodingAlignment {
  readonly segments: readonly GraphemeSegment[];
  readonly pronunciation: readonly string[];
}

/**
 * A one-syllable pronunciation with an unstressed vowel is a "weak form" used in fast speech
 * (was = W AH0 Z, of = AH0 V). A learner decoding the word reads its full form, so weak
 * forms never make a word decodable.
 */
export function isWeakForm(pronunciation: readonly string[]): boolean {
  const vowels = pronunciation.filter(isVowelPhoneme);
  return vowels.length === 1 && stressOf(vowels[0] as string) === 0;
}

/** The first full-form pronunciation that lines up with the pairings taught up to the skill. */
export function decodingAlignment(
  word: string,
  pronunciations: readonly (readonly string[])[],
  skillId: SkillId,
): DecodingAlignment | null {
  for (const pronunciation of pronunciations) {
    if (isWeakForm(pronunciation)) continue;
    const alignment = alignPronunciation(word, pronunciation, pairingsUpTo(skillId));
    if (alignment) return { segments: alignment.segments, pronunciation };
  }
  return null;
}

function checkSounds(
  word: string,
  lower: string,
  pronunciations: readonly (readonly string[])[],
  skillId: SkillId,
  dictionary: PronunciationDictionary,
): WordCheck {
  const aligned = decodingAlignment(lower, pronunciations, skillId);
  if (!aligned)
    return fail(word, 'sounds-not-taught', 'its real sounds use letter-sound pairs not taught yet');
  if (skillId < R_CONTROLLED_SKILL && hasVowelPlusR(lower, aligned.segments)) {
    return fail(
      word,
      'sounds-not-taught',
      'a vowel followed by r (r-controlled) is taught in skill 4',
    );
  }

  const shape = getSkill(skillId).shape;
  const syllables = countVowelSounds(aligned.pronunciation);
  if (shape.maxSyllables !== null && syllables > shape.maxSyllables) {
    return fail(
      word,
      'too-many-syllables',
      `${syllables} syllables; this skill allows ${shape.maxSyllables}`,
    );
  }

  const parts = findMorphParts(lower, aligned.pronunciation, dictionary);
  if (!shape.affixes) {
    const affix = parts.find((part) => part.affix?.taughtIn === 5);
    if (affix?.affix) {
      return fail(
        word,
        'affix-not-taught',
        `uses the ${affix.affix.kind} "${affix.affix.text}" (taught in skill 5)`,
      );
    }
  }
  if (
    !shape.blends &&
    hasBlend(
      aligned.segments,
      parts.some((p) => p.affix?.text === 's'),
    )
  ) {
    return fail(word, 'blend-not-taught', 'has two consonant sounds together (taught in skill 2)');
  }
  return { word, passes: true, reason: 'decodable' };
}

const R_CONTROLLED_SKILL = 4;

/**
 * A single vowel followed by an r that ends the word or comes before a consonant (for, car,
 * her) is an r-controlled vowel, even when the dictionary writes it as vowel + R.
 */
function hasVowelPlusR(word: string, segments: readonly GraphemeSegment[]): boolean {
  return segments.some((segment, k) => {
    const next = segments[k + 1];
    return (
      segment.pairing?.vowel?.shape === 'single' &&
      next?.text === 'r' &&
      !/[aeiouy]/.test(word.charAt(next.end))
    );
  });
}

/** Two consonant graphemes next to each other, except a plural -s ending (cats). */
function hasBlend(segments: readonly GraphemeSegment[], pluralS: boolean): boolean {
  const lastPair = segments.length - 2;
  for (let k = 0; k < segments.length - 1; k += 1) {
    if (
      !isConsonantSegment(segments[k] as GraphemeSegment) ||
      !isConsonantSegment(segments[k + 1] as GraphemeSegment)
    ) {
      continue;
    }
    if (pluralS && k === lastPair) continue;
    return true;
  }
  return false;
}

export interface PassageCheck {
  readonly skillId: SkillId;
  readonly decodable: boolean;
  /** Every word in order, with its result. */
  readonly words: readonly WordCheck[];
  /** Only the words (and symbols) that failed. */
  readonly failures: readonly WordCheck[];
}

/** Checks every word of a passage at a skill level. */
export function checkPassage(
  text: string,
  skillId: SkillId,
  options: CheckOptions = {},
): PassageCheck {
  const words: WordCheck[] = [];
  for (const token of tokenize(text)) {
    if (token.kind === 'word') {
      words.push(checkWord(token.text, skillId, options));
    } else if (/[\p{L}\p{N}]/u.test(token.text)) {
      words.push(
        fail(token.text.trim(), 'not-a-word', 'digits and non-English letters cannot be decoded'),
      );
    }
  }
  const failures = words.filter((w) => !w.passes);
  return { skillId, decodable: words.length > 0 && failures.length === 0, words, failures };
}
