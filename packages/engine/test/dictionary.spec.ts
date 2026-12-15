import { CMUDICT_SUBSET_INFO } from '../src/data/cmudict-subset';
import { bundledDictionary } from '../src/data/default-dictionary';
import {
  createDictionary,
  decodePronunciation,
  encodePronunciation,
  serializeDictionary,
} from '../src/dictionary';
import { CONSONANT_PHONEMES, VOWEL_PHONEMES } from '../src/phonemes';

describe('compact pronunciation encoding', () => {
  it('round-trips every phoneme with every stress', () => {
    const all = [
      ...CONSONANT_PHONEMES,
      ...VOWEL_PHONEMES.flatMap((v) => [`${v}0`, `${v}1`, `${v}2`]),
    ];
    const encoded = encodePronunciation(all);
    expect(encoded).toHaveLength(all.length);
    expect(encoded).not.toMatch(/[ ,"'\\]/);
    expect(decodePronunciation(encoded)).toEqual(all);
  });

  it('refuses unknown phonemes and codes', () => {
    expect(() => encodePronunciation(['AY'])).toThrow(RangeError);
    expect(() => decodePronunciation('|')).toThrow(RangeError);
  });
});

describe('createDictionary', () => {
  const text = serializeDictionary(
    new Map([
      [
        'tomato',
        [
          ['T', 'AH0', 'M', 'EY1', 'T', 'OW2'],
          ['T', 'AH0', 'M', 'AA1', 'T', 'OW2'],
        ],
      ],
      ['cat', [['K', 'AE1', 'T']]],
    ]),
  );

  it('serialises sorted, one line per word, variants separated by commas', () => {
    const lines = text.split('\n');
    expect(lines).toHaveLength(2);
    expect(lines[0]?.startsWith('cat ')).toBe(true);
    expect(lines[1]).toContain(',');
  });

  it('looks words up, decodes lazily and caches', () => {
    const dictionary = createDictionary(`${text}\n`);
    expect(dictionary.size).toBe(2);
    expect(dictionary.has('cat')).toBe(true);
    expect(dictionary.has('dog')).toBe(false);
    expect(dictionary.lookup('dog')).toBeUndefined();
    const first = dictionary.lookup('tomato');
    expect(first).toEqual([
      ['T', 'AH0', 'M', 'EY1', 'T', 'OW2'],
      ['T', 'AH0', 'M', 'AA1', 'T', 'OW2'],
    ]);
    expect(dictionary.lookup('tomato')).toBe(first);
  });

  it('refuses a line without a word', () => {
    expect(() => createDictionary(' K')).toThrow(/Bad dictionary line/);
    expect(() => createDictionary('cat')).toThrow(/Bad dictionary line/);
  });
});

describe('bundled CMU subset', () => {
  it('is parsed once and has the expected size', () => {
    const dictionary = bundledDictionary();
    expect(bundledDictionary()).toBe(dictionary);
    expect(dictionary.size).toBe(CMUDICT_SUBSET_INFO.words);
    expect(dictionary.size).toBeGreaterThan(30000);
  });

  it('has real CMU pronunciations', () => {
    expect(bundledDictionary().lookup('night')).toEqual([['N', 'AY1', 'T']]);
    expect(bundledDictionary().lookup('street')).toEqual([['S', 'T', 'R', 'IY1', 'T']]);
  });

  it('records where the data came from', () => {
    expect(CMUDICT_SUBSET_INFO.cmudictCommit).toMatch(/^[0-9a-f]{40}$/);
    expect(CMUDICT_SUBSET_INFO.wordList).toBe('12dicts 3esl');
  });
});
