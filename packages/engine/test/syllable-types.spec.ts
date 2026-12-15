import { createDictionary } from '../src/dictionary';
import type { AnalyzedSegment } from '../src/syllables';
import { classifySyllable, syllableTypes } from '../src/syllable-types';

const types = (word: string): string =>
  syllableTypes(word)
    .map((s) => `${s.text}:${s.type ?? 'none'}`)
    .join(' ');

describe('syllable type for each syllable (not one label per word)', () => {
  it.each([
    ['cat', 'cat:closed'],
    ['gym', 'gym:closed'],
    ['the', 'the:open'],
    ['go', 'go:open'],
    ['fly', 'fly:open'],
    ['free', 'free:vowel-team'],
    ['knee', 'knee:vowel-team'],
    ['night', 'night:vowel-team'],
    ['make', 'make:silent-e'],
    ['these', 'these:silent-e'],
    ['car', 'car:r-controlled'],
    ['bird', 'bird:r-controlled'],
    ['table', 'ta:open ble:consonant-le'],
    ['happy', 'hap:closed py:open'],
    ['tiger', 'ti:open ger:r-controlled'],
    ['idea', 'i:open de:open a:open'],
    ['radio', 'ra:open di:open o:open'],
    ['cupcake', 'cup:closed cake:silent-e'],
    ['rainbow', 'rain:vowel-team bow:vowel-team'],
    ['nation', 'na:open tion:closed'],
    ['picture', 'pic:closed ture:r-controlled'],
    ['baked', 'baked:silent-e'],
    ['little', 'lit:closed tle:consonant-le'],
  ])('%s -> %s', (word, expected) => {
    expect(types(word)).toBe(expected);
  });

  it('exception words get syllables without types', () => {
    expect(types('Wednesday')).toBe('Wednes:none day:none');
  });

  it('works on spelling alone when no sounds are known', () => {
    const empty = createDictionary('');
    const spelled = (word: string) =>
      syllableTypes(word, { dictionary: empty })
        .map((s) => s.type)
        .join(' ');
    expect(spelled('bantip')).toBe('closed closed');
    expect(spelled('table')).toBe('open consonant-le');
    expect(spelled('fope')).toBe('silent-e');
    expect(spelled('zarp')).toBe('r-controlled');
    expect(spelled('roin')).toBe('vowel-team');
    expect(spelled('mo')).toBe('open');
  });

  it('falls back to the spelling when a vowel sound has no vowel information', () => {
    const pairing = {
      id: 'oo>UW',
      grapheme: 'oo',
      phonemes: ['UW'],
      skill: 'irregular' as const,
      example: 'moon',
    };
    const core: AnalyzedSegment = {
      text: 'oo',
      start: 1,
      end: 3,
      pairing,
      phonemes: ['UW1'],
      nucleus: true,
    };
    expect(classifySyllable([core])).toBe('vowel-team');
  });

  it('needs a vowel core', () => {
    const consonant: AnalyzedSegment = {
      text: 't',
      start: 0,
      end: 1,
      pairing: null,
      phonemes: [],
      nucleus: false,
    };
    expect(() => classifySyllable([consonant])).toThrow(RangeError);
  });
});
