/**
 * The word bank: words, pseudo-words and high-frequency words per skill, each with its
 * graphemes, phonemes, syllables and syllable types.
 *
 * Every item carries a review status (Safeguard 4). Release builds show users only
 * `approved` items; `pending` items may appear only in debug builds. When the evaluator
 * changes the bank, its content version goes up; the app keeps the bundled copy and
 * switches to a newer valid version it downloads on sync.
 */
import { isValidPhoneme } from './phonemes';
import { isSkillId, SYLLABLE_TYPES, type SkillId, type SyllableType } from './skills';

export type ReviewStatus = 'pending' | 'approved' | 'rejected';
export const REVIEW_STATUSES: readonly ReviewStatus[] = ['pending', 'approved', 'rejected'];

export type WordKind = 'real' | 'pseudo' | 'high-frequency';
export const WORD_KINDS: readonly WordKind[] = ['real', 'pseudo', 'high-frequency'];

export interface WordGrapheme {
  /** Letters of the grapheme in the word. */
  readonly text: string;
  /** ARPAbet phonemes with stress digits; empty for a silent letter. */
  readonly phonemes: readonly string[];
  /** The split-vowel pattern this letter belongs to, for example "a_e" in "make". */
  readonly split?: string;
}

export interface WordBankItem {
  /** Stable key, for example "s1-cat". */
  readonly key: string;
  readonly skillId: SkillId;
  /** Lowercase spelling. */
  readonly word: string;
  readonly kind: WordKind;
  readonly graphemes: readonly WordGrapheme[];
  readonly syllables: readonly string[];
  /** One type per syllable, or null for exception words whose syllables have no type. */
  readonly syllableTypes: readonly SyllableType[] | null;
  readonly reviewStatus: ReviewStatus;
  /** The content version in which the item was last changed. */
  readonly contentVersion: number;
}

export interface WordBank {
  readonly contentVersion: number;
  readonly items: readonly WordBankItem[];
}

export function itemKey(skillId: SkillId, word: string): string {
  return `s${skillId}-${word}`;
}

/** Every problem found in a bank; an empty list means the bank can be used. */
export function validateWordBank(bank: unknown): string[] {
  const errors: string[] = [];
  if (typeof bank !== 'object' || bank === null) return ['The word bank is not an object'];
  const { contentVersion, items } = bank as { contentVersion?: unknown; items?: unknown };
  if (!Number.isInteger(contentVersion) || (contentVersion as number) < 1) {
    errors.push('contentVersion must be a whole number of at least 1');
  }
  if (!Array.isArray(items)) return [...errors, 'items must be a list'];
  const keys = new Set<string>();
  items.forEach((raw: unknown, index) => {
    const where = `item ${index}`;
    if (typeof raw !== 'object' || raw === null) {
      errors.push(`${where} is not an object`);
      return;
    }
    const item = raw as Partial<Record<keyof WordBankItem, unknown>>;
    const word = item.word;
    if (typeof word !== 'string' || !/^[a-z]+$/.test(word)) {
      errors.push(`${where}: word must be lowercase letters`);
      return;
    }
    const label = `${where} (${word})`;
    if (!isSkillId(item.skillId)) errors.push(`${label}: unknown skill`);
    if (typeof item.key !== 'string' || keys.has(item.key))
      errors.push(`${label}: key is missing or repeated`);
    else keys.add(item.key);
    if (!WORD_KINDS.includes(item.kind as WordKind)) errors.push(`${label}: unknown kind`);
    if (!REVIEW_STATUSES.includes(item.reviewStatus as ReviewStatus))
      errors.push(`${label}: unknown review status`);
    if (
      !Number.isInteger(item.contentVersion) ||
      (item.contentVersion as number) < 1 ||
      (Number.isInteger(contentVersion) &&
        (item.contentVersion as number) > (contentVersion as number))
    ) {
      errors.push(`${label}: contentVersion must be between 1 and the bank's version`);
    }
    errors.push(...validateGraphemes(item.graphemes, word, label));
    errors.push(...validateSyllables(item.syllables, item.syllableTypes, word, label));
  });
  return errors;
}

function validateGraphemes(graphemes: unknown, word: string, label: string): string[] {
  if (!Array.isArray(graphemes) || graphemes.length === 0)
    return [`${label}: graphemes are missing`];
  const errors: string[] = [];
  let spelled = '';
  let soundCount = 0;
  for (const raw of graphemes as unknown[]) {
    const g = raw as Partial<WordGrapheme> | null;
    if (
      typeof g !== 'object' ||
      g === null ||
      typeof g.text !== 'string' ||
      !Array.isArray(g.phonemes)
    ) {
      errors.push(`${label}: a grapheme is malformed`);
      continue;
    }
    spelled += g.text;
    soundCount += g.phonemes.length;
    if (!g.phonemes.every((p) => typeof p === 'string' && isValidPhoneme(p))) {
      errors.push(`${label}: grapheme "${g.text}" has an invalid phoneme`);
    }
  }
  if (errors.length === 0 && spelled !== word)
    errors.push(`${label}: graphemes spell "${spelled}"`);
  if (errors.length === 0 && soundCount === 0) errors.push(`${label}: no phonemes`);
  return errors;
}

function validateSyllables(
  syllables: unknown,
  types: unknown,
  word: string,
  label: string,
): string[] {
  if (!Array.isArray(syllables) || !syllables.every((s) => typeof s === 'string' && s !== '')) {
    return [`${label}: syllables are malformed`];
  }
  const errors: string[] = [];
  if (syllables.join('') !== word) errors.push(`${label}: syllables spell "${syllables.join('')}"`);
  if (types !== null) {
    if (
      !Array.isArray(types) ||
      types.length !== syllables.length ||
      !types.every((t) => SYLLABLE_TYPES.includes(t as SyllableType))
    ) {
      errors.push(`${label}: syllable types must be one valid type per syllable, or null`);
    }
  }
  return errors;
}

export type WordBankSource = 'bundled' | 'downloaded';

export interface WordBankChoice {
  readonly bank: WordBank;
  readonly source: WordBankSource;
  /** Why the downloaded bank was not used, when one was given and not used. */
  readonly rejectedDownload?: string;
}

/**
 * Chooses the bank to use: the downloaded one when it is valid and newer than the bundled
 * one, otherwise the bundled one (with the reason). Throws if the bundled bank is invalid,
 * because that is a build error.
 */
export function chooseWordBank(bundled: WordBank, downloaded?: unknown): WordBankChoice {
  const bundledErrors = validateWordBank(bundled);
  if (bundledErrors.length > 0) {
    throw new Error(`The bundled word bank is invalid: ${bundledErrors.join('; ')}`);
  }
  if (downloaded === undefined) return { bank: bundled, source: 'bundled' };
  const errors = validateWordBank(downloaded);
  if (errors.length > 0) {
    return {
      bank: bundled,
      source: 'bundled',
      rejectedDownload: `invalid: ${errors.slice(0, 5).join('; ')}`,
    };
  }
  const candidate = downloaded as WordBank;
  if (candidate.contentVersion <= bundled.contentVersion) {
    return {
      bank: bundled,
      source: 'bundled',
      rejectedDownload: `version ${candidate.contentVersion} is not newer than ${bundled.contentVersion}`,
    };
  }
  return { bank: candidate, source: 'downloaded' };
}

export interface PracticeFilter {
  /** True only in debug builds (Safeguard 4). */
  readonly includePending: boolean;
  readonly kind?: WordKind;
}

/** Items a learner may see for a skill: approved ones, plus pending ones in debug builds. */
export function practiceItems(
  bank: WordBank,
  skillId: SkillId,
  filter: PracticeFilter,
): WordBankItem[] {
  return bank.items.filter(
    (item) =>
      item.skillId === skillId &&
      (item.reviewStatus === 'approved' ||
        (filter.includePending && item.reviewStatus === 'pending')) &&
      (filter.kind === undefined || item.kind === filter.kind),
  );
}
