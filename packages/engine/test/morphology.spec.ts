import { bundledDictionary } from '../src/data/default-dictionary';
import { findMorphParts, phonemesEquivalent, PREFIXES, SUFFIXES } from '../src/morphology';

const dictionary = bundledDictionary();
const parts = (word: string): string[] => {
  const pron = dictionary.lookup(word)?.[0];
  if (!pron) throw new Error(`${word} is not in the bundled dictionary`);
  return findMorphParts(word, pron, dictionary).map(
    (p) =>
      `${p.kind}:${p.affix?.text ?? ''}@${p.boundary}${p.makesSyllable ? '' : ' (no syllable)'}${p.spellingChange ? ' (changed)' : ''}`,
  );
};

describe('word parts, checked against the sounds', () => {
  it('finds suffixes, peeling from the end', () => {
    expect(parts('carelessly')).toEqual(['suffix:less@4', 'suffix:ly@8']);
    expect(parts('usefulness')).toEqual(['suffix:ful@3', 'suffix:ness@6']);
    expect(parts('jumped')).toEqual(['suffix:ed@4 (no syllable)']);
    expect(parts('cats')).toEqual(['suffix:s@3 (no syllable)']);
  });

  it('finds prefixes and what is inside them', () => {
    expect(parts('unhappy')).toEqual(['prefix:un@2']);
    expect(parts('rewrite')).toEqual(['prefix:re@2']);
    expect(parts('unlocked')).toEqual(['prefix:un@2', 'suffix:ed@6 (no syllable)']);
    expect(parts('misunderstand')).toEqual(['prefix:mis@3', 'prefix:under@8']);
  });

  it('finds compound words and parts inside them', () => {
    expect(parts('something')).toEqual(['compound:@4']);
    expect(parts('footballs')).toEqual(['compound:@4', 'suffix:s@8 (no syllable)']);
    expect(parts('runaway')).toEqual(['compound:@3', 'prefix:a@4']);
  });

  it('marks spelling changes and does not look inside the changed base', () => {
    expect(parts('running')).toEqual(['suffix:ing@4 (changed)']);
    expect(parts('baking')).toEqual(['suffix:ing@3 (changed)']);
    expect(parts('happiness')).toEqual(['suffix:ness@5 (changed)']);
  });

  it('never splits words that only look like parts (father, sing, butter, party, under)', () => {
    for (const word of ['father', 'sing', 'butter', 'party', 'cat', 'is'])
      expect(parts(word)).toEqual([]);
  });

  it('copes with pronunciations shorter than an affix', () => {
    expect(findMorphParts('unity', ['Y'], dictionary)).toEqual([]);
    expect(findMorphParts('kindness', ['S'], dictionary)).toEqual([]);
  });

  it('lists prefix and suffix sounds without stress digits', () => {
    for (const affix of [...PREFIXES, ...SUFFIXES]) {
      for (const sounds of affix.sounds) expect(sounds.every((p) => !/\d/.test(p))).toBe(true);
    }
    expect(SUFFIXES.find((s) => s.text === 's')?.taughtIn).toBe(1);
    expect(SUFFIXES.some((s) => s.text === 'er' || s.text === 'y')).toBe(false);
  });
});

describe('phonemesEquivalent', () => {
  it('ignores stress and lets weak vowels stand in for each other', () => {
    expect(phonemesEquivalent('T', 'T')).toBe(true);
    expect(phonemesEquivalent('AH0', 'AH1')).toBe(true);
    expect(phonemesEquivalent('AH0', 'EH1')).toBe(true);
    expect(phonemesEquivalent('IH', 'EH0')).toBe(true);
    expect(phonemesEquivalent('AH1', 'EH1')).toBe(false);
    expect(phonemesEquivalent('AH0', 'OW0')).toBe(false);
    expect(phonemesEquivalent('AH0', 'T')).toBe(false);
    expect(phonemesEquivalent('T', 'AH0')).toBe(false);
  });
});
