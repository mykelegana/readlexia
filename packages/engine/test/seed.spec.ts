import { CMUDICT_SUBSET } from '../src/data/cmudict-subset';
import { bundledDictionary } from '../src/data/default-dictionary';
import { WORD_BANK_V1 } from '../src/data/word-bank-v1';
import { checkWord, checkWordWithPronunciation } from '../src/decodability';
import { createDictionary, decodePronunciation, serializeDictionary } from '../src/dictionary';
import { countVowelSounds } from '../src/phonemes';
import { SKILL_IDS } from '../src/skills';
import { validateWordBank } from '../src/word-bank';
import { createPseudoWordGuards } from '../tools/pseudo-word-guards';
import { buildSeedBank, renderWordBankModule, SEED_CONTENT_VERSION } from '../tools/seed-builder';
import { SEED_SOURCE, type SkillSeedSource } from '../tools/seed-source';

function subsetEntries(): [string, string[][]][] {
  return CMUDICT_SUBSET.split('\n').map((line) => {
    const [word, codes] = line.split(' ') as [string, string];
    return [word, codes.split(',').map(decodePronunciation)];
  });
}

const guards = createPseudoWordGuards(subsetEntries());

describe('bundled seed word bank (content version 1)', () => {
  it('is exactly what the builder produces from tools/seed-source.ts', () => {
    const { bank, rejected } = buildSeedBank(SEED_SOURCE, bundledDictionary(), guards);
    expect(rejected).toEqual([]);
    expect(bank).toEqual(WORD_BANK_V1);
  });

  it('is valid, all pending, all version 1', () => {
    expect(validateWordBank(WORD_BANK_V1)).toEqual([]);
    expect(WORD_BANK_V1.contentVersion).toBe(SEED_CONTENT_VERSION);
    expect(
      WORD_BANK_V1.items.every((i) => i.reviewStatus === 'pending' && i.contentVersion === 1),
    ).toBe(true);
  });

  it.each(SKILL_IDS)('skill %i has at least 40 real words and 20 pseudo-words', (skill) => {
    const items = WORD_BANK_V1.items.filter((i) => i.skillId === skill);
    expect(items.filter((i) => i.kind === 'real').length).toBeGreaterThanOrEqual(40);
    expect(items.filter((i) => i.kind === 'pseudo').length).toBeGreaterThanOrEqual(20);
    expect(items.filter((i) => i.kind === 'high-frequency').length).toBeGreaterThan(0);
  });

  it('every real word is decodable at its skill and not at the skill before', () => {
    const problems = WORD_BANK_V1.items
      .filter((i) => i.kind === 'real')
      .filter(
        (i) =>
          checkWord(i.word, i.skillId, { highFrequency: new Set() }).reason !== 'decodable' ||
          (i.skillId > 1 && checkWord(i.word, (i.skillId - 1) as 1 | 2 | 3 | 4).passes),
      )
      .map((i) => i.key);
    expect(problems).toEqual([]);
  });

  it('every pseudo-word decodes at its skill from its own sounds, and is not a real word or homophone', () => {
    const dictionary = bundledDictionary();
    const problems = WORD_BANK_V1.items
      .filter((i) => i.kind === 'pseudo')
      .filter((i) => {
        const sounds = i.graphemes.flatMap((g) => g.phonemes);
        return (
          dictionary.has(i.word) ||
          guards.soundsLike(sounds) !== null ||
          guards.offensive(i.word, sounds) !== null ||
          !checkWordWithPronunciation(i.word, sounds, i.skillId).passes
        );
      })
      .map((i) => i.key);
    expect(problems).toEqual([]);
  });

  it('every item has one syllable per vowel sound', () => {
    const problems = WORD_BANK_V1.items
      .filter(
        (i) => i.syllables.length !== countVowelSounds(i.graphemes.flatMap((g) => g.phonemes)),
      )
      .map((i) => i.key);
    expect(problems).toEqual([]);
  });

  it('renders one item per line', () => {
    const text = renderWordBankModule({ contentVersion: 1, items: WORD_BANK_V1.items.slice(0, 2) });
    expect(text).toContain('export const WORD_BANK_V1: WordBank = {');
    expect(text.split('\n').filter((l) => l.startsWith('    {"key"'))).toHaveLength(2);
  });
});

describe('seed builder rejections', () => {
  const empty: SkillSeedSource = { real: [], pseudo: [] };
  const only = (skill: 1 | 2, source: SkillSeedSource) => ({
    ...{ 1: empty, 2: empty, 3: empty, 4: empty, 5: empty },
    [skill]: source,
  });

  it('explains every rejected entry', () => {
    const source = only(2, {
      real: ['cat', 'catnip', 'ship'],
      pseudo: [
        { word: 'ship', sounds: 'SH IH1 P' },
        { word: 'shup', sounds: 'SH AH1 P' },
        { word: 'fip', sounds: 'F IH1 P' },
        { word: 'shimbap', sounds: 'SH IH1 M B AE2 P' },
        { word: 'shiv', sounds: 'SH IH1 V' },
        { word: 'shib', sounds: 'SH IH1 B' },
      ],
    });
    const testGuards = {
      isRealWord: (word: string) => word === 'shiv',
      soundsLike: (sounds: readonly string[]) =>
        sounds.join(' ') === 'SH AH1 P' ? 'shup-alike' : null,
      offensive: (word: string) => (word === 'fip' ? 'blocked' : null),
    };
    const { bank, rejected } = buildSeedBank(source, bundledDictionary(), testGuards);
    const reasons = rejected
      .filter((r) => r.kind !== 'high-frequency')
      .map((r) => `${r.word}: ${r.reason}`);
    expect(reasons).toEqual([
      'cat: already decodable at skill 1',
      'catnip: not decodable at skill 2 (too-many-syllables)',
      'ship: is a real word',
      'shup: sounds like the real word "shup-alike"',
      'fip: contains or sounds like a blocked word',
      'shimbap: not decodable at skill 2 (too-many-syllables)',
      'shiv: is a real word',
    ]);
    expect(bank.items.filter((i) => i.kind !== 'high-frequency').map((i) => i.word)).toEqual([
      'ship',
      'shib',
    ]);
  });

  it('rejects a pseudo-word that already decodes at the skill before', () => {
    const { rejected } = buildSeedBank(
      only(2, { real: [], pseudo: [{ word: 'fip', sounds: 'F IH1 P' }] }),
      bundledDictionary(),
      {
        isRealWord: () => false,
        soundsLike: () => null,
        offensive: () => null,
      },
    );
    expect(rejected.filter((r) => r.kind === 'pseudo')).toEqual([
      { skillId: 2, word: 'fip', kind: 'pseudo', reason: 'already decodable at skill 1' },
    ]);
  });

  it('rejects high-frequency words without a usable pronunciation', () => {
    const dictionary = createDictionary(
      serializeDictionary(new Map([['the', [['K', 'AE1', 'T']]]])),
    );
    const { rejected } = buildSeedBank(only(1, empty), dictionary, guards);
    expect(rejected.find((r) => r.word === 'the')?.reason).toBe(
      'no dictionary pronunciation lines up with its spelling',
    );
  });

  it('keeps exception words with null syllable types', () => {
    const { bank } = buildSeedBank(only(1, empty), bundledDictionary(), guards);
    const people = bank.items.find((i) => i.word === 'people');
    expect(people?.syllables).toEqual(['peo', 'ple']);
    expect(people?.syllableTypes).toBeNull();
  });
});
