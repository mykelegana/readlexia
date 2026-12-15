import { bundledDictionary } from '../src/data/default-dictionary';
import { alignPronunciation } from '../src/graphemes';
import { isValidPhoneme } from '../src/phonemes';
import {
  ALL_PAIRINGS,
  getSkill,
  graphemesUpTo,
  IRREGULAR_PAIRINGS,
  isSkillId,
  pairingsIntroducedIn,
  pairingsUpTo,
  SKILL_IDS,
  SKILLS,
  TAUGHT_BLENDS,
  TAUGHT_PAIRINGS,
} from '../src/skills';

describe('the five skills, in the paper’s order', () => {
  it('has the names from the paper', () => {
    expect(SKILLS.map((s) => s.name)).toEqual([
      'Short vowels and simple words',
      'Blends and digraphs',
      'Silent-e and syllable types',
      'Vowel teams and r-controlled vowels',
      'Multisyllable words with prefixes and suffixes',
    ]);
    expect(SKILLS.map((s) => [s.id, s.levelNo, s.orderIndex])).toEqual(
      SKILL_IDS.map((id) => [id, id, id]),
    );
    expect(getSkill(3).name).toBe('Silent-e and syllable types');
  });

  it('opens word shapes step by step', () => {
    expect(SKILLS.map((s) => s.shape)).toEqual([
      { maxSyllables: 1, blends: false, affixes: false },
      { maxSyllables: 1, blends: true, affixes: false },
      { maxSyllables: 2, blends: true, affixes: false },
      { maxSyllables: 2, blends: true, affixes: false },
      { maxSyllables: null, blends: true, affixes: true },
    ]);
  });

  it('recognises skill ids', () => {
    expect(SKILL_IDS.every(isSkillId)).toBe(true);
    expect([0, 6, '1', null, 1.5].some(isSkillId)).toBe(false);
  });
});

describe('sound pairings', () => {
  it('has unique ids and valid phonemes', () => {
    const ids = ALL_PAIRINGS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const pairing of ALL_PAIRINGS) {
      for (const phoneme of pairing.phonemes) {
        expect(isValidPhoneme(phoneme) || isValidPhoneme(`${phoneme}1`)).toBe(true);
      }
    }
  });

  it('keeps irregular pairings out of the taught list', () => {
    expect(TAUGHT_PAIRINGS.every((p) => p.skill !== 'irregular')).toBe(true);
    expect(
      IRREGULAR_PAIRINGS.every((p) => p.skill === 'irregular' && p.id.endsWith('~irregular')),
    ).toBe(true);
  });

  it('every skill introduces new graphemes, and later skills include earlier ones', () => {
    for (const id of SKILL_IDS) {
      expect(pairingsIntroducedIn(id).length).toBeGreaterThan(0);
      if (id > 1) {
        const before = graphemesUpTo((id - 1) as 1 | 2 | 3 | 4);
        const now = graphemesUpTo(id);
        expect([...before].every((g) => now.has(g))).toBe(true);
        expect(now.size).toBeGreaterThanOrEqual(before.size);
      }
    }
    expect(pairingsUpTo(2)).toBe(pairingsUpTo(2));
    expect(pairingsUpTo(5)).toHaveLength(TAUGHT_PAIRINGS.length);
  });

  it('places the patterns where the paper puts them', () => {
    expect(graphemesUpTo(1).has('sh')).toBe(false);
    expect(graphemesUpTo(2).has('sh')).toBe(true);
    expect(graphemesUpTo(2).has('a_e')).toBe(false);
    expect(graphemesUpTo(3).has('a_e')).toBe(true);
    expect(graphemesUpTo(3).has('ai')).toBe(false);
    expect(graphemesUpTo(4).has('ai')).toBe(true);
    expect(graphemesUpTo(4).has('ar')).toBe(true);
    expect(graphemesUpTo(4).has('tion')).toBe(false);
    expect(graphemesUpTo(5).has('tion')).toBe(true);
  });

  it('each taught pairing’s example word is in the dictionary and uses that pairing', () => {
    const dictionary = bundledDictionary();
    const problems: string[] = [];
    for (const pairing of TAUGHT_PAIRINGS) {
      const pronunciations = dictionary.lookup(pairing.example) ?? [];
      const used = pronunciations.some((pron) =>
        alignPronunciation(pairing.example, pron, ALL_PAIRINGS)?.segments.some(
          (s) => s.pairing === pairing,
        ),
      );
      if (!used) problems.push(`${pairing.id} (${pairing.example})`);
    }
    expect(problems).toEqual([]);
  });

  it('lists blends as consonant groups only', () => {
    expect(TAUGHT_BLENDS.every((b) => /^[^aeio]+$/.test(b))).toBe(true);
    expect(TAUGHT_BLENDS).toContain('str');
  });
});
