/**
 * Builds the bundled word bank (content version 1) from tools/seed-source.ts.
 * Every value an item carries is computed by the engine itself:
 * graphemes and phonemes from the dictionary alignment (real and high-frequency words) or
 * the hand-written sounds (pseudo-words), syllables from the splitter, types from the
 * classifier. Every item is `pending` until the evaluator approves it.
 */
import { HIGH_FREQUENCY_WORDS } from '../src/data/high-frequency';
import { checkWord, checkWordWithPronunciation, decodingAlignment } from '../src/decodability';
import type { PronunciationDictionary, Pronunciations } from '../src/dictionary';
import { alignPronunciation, type GraphemeSegment } from '../src/graphemes';
import { countVowelSounds } from '../src/phonemes';
import { ALL_PAIRINGS, SKILL_IDS, type SkillId } from '../src/skills';
import { typesFromAnalysis } from '../src/syllable-types';
import { analyzeWord } from '../src/syllables';
import {
  itemKey,
  type WordBank,
  type WordBankItem,
  type WordGrapheme,
  type WordKind,
} from '../src/word-bank';
import type { SkillSeedSource } from './seed-source';

export interface Rejection {
  readonly skillId: SkillId;
  readonly word: string;
  readonly kind: WordKind;
  readonly reason: string;
}

export interface PseudoWordGuards {
  /** True when the spelling is a real word (checked against the full dictionary in the script). */
  readonly isRealWord: (word: string) => boolean;
  /** A real word with the same sounds, or null. */
  readonly soundsLike: (pronunciation: readonly string[]) => string | null;
  /** A blocked word the pseudo-word contains or sounds like, or null. */
  readonly offensive: (word: string, pronunciation: readonly string[]) => string | null;
}

export interface SeedBuild {
  readonly bank: WordBank;
  readonly rejected: readonly Rejection[];
}

export const SEED_CONTENT_VERSION = 1;

function toGraphemes(segments: readonly GraphemeSegment[]): WordGrapheme[] {
  return segments.map((s) => ({
    text: s.text,
    phonemes: [...s.phonemes],
    ...(s.split && s.pairing ? { split: s.pairing.grapheme } : {}),
  }));
}

function makeItem(
  skillId: SkillId,
  word: string,
  kind: WordKind,
  segments: readonly GraphemeSegment[],
  pronunciation: readonly string[] | undefined,
  dictionary: PronunciationDictionary,
): WordBankItem {
  const analysis = analyzeWord(
    word,
    pronunciation ? { pronunciation, dictionary } : { dictionary },
  );
  const types = typesFromAnalysis(analysis).map((s) => s.type);
  return {
    key: itemKey(skillId, word),
    skillId,
    word,
    kind,
    graphemes: toGraphemes(segments),
    syllables: [...analysis.syllables],
    syllableTypes: types.every((t) => t !== null) ? types : null,
    reviewStatus: 'pending',
    contentVersion: SEED_CONTENT_VERSION,
  };
}

function previousSkill(skillId: SkillId): SkillId | null {
  return skillId > 1 ? ((skillId - 1) as SkillId) : null;
}

function buildReal(
  skillId: SkillId,
  word: string,
  dictionary: PronunciationDictionary,
): WordBankItem | string {
  const here = checkWord(word, skillId, { dictionary });
  if (here.reason !== 'decodable') return `not decodable at skill ${skillId} (${here.reason})`;
  const before = previousSkill(skillId);
  if (before !== null && checkWord(word, before, { dictionary }).passes) {
    return `already decodable at skill ${before}`;
  }
  // checkWord passed, so the word is in the dictionary and one pronunciation lines up.
  const alignment = decodingAlignment(word, dictionary.lookup(word) as Pronunciations, skillId) as {
    segments: readonly GraphemeSegment[];
    pronunciation: readonly string[];
  };
  return makeItem(skillId, word, 'real', alignment.segments, alignment.pronunciation, dictionary);
}

function buildPseudo(
  skillId: SkillId,
  word: string,
  sounds: string,
  dictionary: PronunciationDictionary,
  guards: PseudoWordGuards,
): WordBankItem | string {
  const pronunciation = sounds.split(' ');
  if (dictionary.has(word) || guards.isRealWord(word)) return 'is a real word';
  const homophone = guards.soundsLike(pronunciation);
  if (homophone !== null) return `sounds like the real word "${homophone}"`;
  const blocked = guards.offensive(word, pronunciation);
  if (blocked !== null) return `contains or sounds like a blocked word`;
  const here = checkWordWithPronunciation(word, pronunciation, skillId, { dictionary });
  if (!here.passes) return `not decodable at skill ${skillId} (${here.reason})`;
  const before = previousSkill(skillId);
  if (
    before !== null &&
    checkWordWithPronunciation(word, pronunciation, before, { dictionary }).passes
  ) {
    return `already decodable at skill ${before}`;
  }
  const alignment = decodingAlignment(word, [pronunciation], skillId) as {
    segments: readonly GraphemeSegment[];
  };
  return makeItem(skillId, word, 'pseudo', alignment.segments, pronunciation, dictionary);
}

function buildHighFrequency(
  skillId: SkillId,
  word: string,
  dictionary: PronunciationDictionary,
): WordBankItem | string {
  const pronunciations = [...(dictionary.lookup(word) ?? [])].sort(
    (a, b) => countVowelSounds(b) - countVowelSounds(a),
  );
  for (const pronunciation of pronunciations) {
    const alignment = alignPronunciation(word, pronunciation, ALL_PAIRINGS);
    if (alignment)
      return makeItem(skillId, word, 'high-frequency', alignment.segments, undefined, dictionary);
  }
  return 'no dictionary pronunciation lines up with its spelling';
}

export function buildSeedBank(
  source: Readonly<Record<SkillId, SkillSeedSource>>,
  dictionary: PronunciationDictionary,
  guards: PseudoWordGuards,
): SeedBuild {
  const items: WordBankItem[] = [];
  const rejected: Rejection[] = [];
  const add = (
    skillId: SkillId,
    word: string,
    kind: WordKind,
    result: WordBankItem | string,
  ): void => {
    if (typeof result === 'string') rejected.push({ skillId, word, kind, reason: result });
    else items.push(result);
  };
  for (const skillId of SKILL_IDS) {
    for (const word of source[skillId].real)
      add(skillId, word, 'real', buildReal(skillId, word, dictionary));
    for (const entry of source[skillId].pseudo) {
      add(
        skillId,
        entry.word,
        'pseudo',
        buildPseudo(skillId, entry.word, entry.sounds, dictionary, guards),
      );
    }
    for (const word of HIGH_FREQUENCY_WORDS[skillId]) {
      add(skillId, word, 'high-frequency', buildHighFrequency(skillId, word, dictionary));
    }
  }
  return { bank: { contentVersion: SEED_CONTENT_VERSION, items }, rejected };
}

/** Renders src/data/word-bank-v1.ts, one item per line so reviews and diffs stay readable. */
export function renderWordBankModule(bank: WordBank): string {
  return [
    '/*',
    ' * Bundled word bank, content version 1. Generated by packages/engine/scripts/build-seed.ts',
    ' * from tools/seed-source.ts. Do not edit by hand; edit the source lists and rebuild.',
    ' * Every item is pending evaluator review (Safeguard 4).',
    ' */',
    "import type { WordBank } from '../word-bank';",
    '',
    'export const WORD_BANK_V1: WordBank = {',
    `  contentVersion: ${bank.contentVersion},`,
    '  items: [',
    ...bank.items.map((item) => `    ${JSON.stringify(item)},`),
    '  ],',
    '};',
    '',
  ].join('\n');
}
