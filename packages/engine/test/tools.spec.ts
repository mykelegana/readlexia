import { DECODABLE_NAMES } from '../src/data/names';
import { createDictionary } from '../src/dictionary';
import {
  inflectionsOf,
  MAX_SYLLABLES,
  parseCmuText,
  readWordList,
  renderSubsetModule,
  selectSubset,
} from '../tools/dictionary-builder';
import { extraDictionaryWords } from '../tools/extra-words';
import { BLOCKED_WORDS, createPseudoWordGuards, soundKey } from '../tools/pseudo-word-guards';

describe('dictionary builder', () => {
  const cmuText = [
    ';;; # comment line',
    'cat K AE1 T',
    'cats K AE1 T S',
    'read R IY1 D',
    'read(2) R EH1 D',
    'jumping JH AH1 M P IH0 NG',
    'jump JH AH1 M P',
    'unaligned K AE1 T',
    'televisionary T EH1 L AH0 V IH2 ZH AH0 N EH2 R IY0',
    "o'clock AH0 K L AA1 K",
    'ruby R UW1 B IY0  # a comment',
    '',
  ].join('\r\n');
  const cmu = parseCmuText(cmuText);

  it('parses CMU lines, variants and comments', () => {
    expect(cmu.get('read')).toEqual([
      ['R', 'IY1', 'D'],
      ['R', 'EH1', 'D'],
    ]);
    expect(cmu.get('ruby')).toEqual([['R', 'UW1', 'B', 'IY0']]);
    expect(cmu.has(';;;')).toBe(true);
  });

  it('reads a word list, keeping capitalised single words in lowercase', () => {
    expect(readWordList('cat\r\nMonday\nU.S.\nice cream\nMcDonald\n')).toEqual(['cat', 'monday']);
  });

  it('lists inflected forms', () => {
    expect(inflectionsOf('hop')).toEqual(
      expect.arrayContaining(['hops', 'hopped', 'hopping', 'hopper']),
    );
    expect(inflectionsOf('bake')).toEqual(expect.arrayContaining(['baking', 'baker']));
    expect(inflectionsOf('happy')).toEqual(
      expect.arrayContaining(['happiness', 'happier', 'happily']),
    );
    expect(inflectionsOf('go')).not.toContain('gooing');
  });

  it('selects common words, their inflections and extras that line up', () => {
    const result = selectSubset(
      cmu,
      ['cat', 'jump', 'unaligned', 'televisionary', 'ruby', 'zebra', "o'clock"],
      ['read', 'missing'],
    );
    expect([...result.entries.keys()]).toEqual(['cat', 'cats', 'jump', 'jumping', 'read', 'ruby']);
    expect(result.entries.get('read')).toHaveLength(2);
    expect(result.unaligned).toEqual(['televisionary', 'unaligned']);
    expect(result.missingExtras).toEqual(['missing']);
    expect(MAX_SYLLABLES).toBe(4);
  });

  it('skips extra words that are not plain lowercase letters', () => {
    const result = selectSubset(cmu, [], ["o'clock"]);
    expect(result.entries.size).toBe(0);
    expect(result.unaligned).toEqual([]);
  });

  it('renders the module with the full licence and source details', () => {
    const { entries } = selectSubset(cmu, ['cat'], []);
    const text = renderSubsetModule(entries, {
      cmudictCommit: 'abc123',
      cmudictDate: '2024-12-17',
      cmudictLicence:
        'Copyright (C) 1993-2015 Carnegie Mellon University.\r\n\r\nTHIS SOFTWARE IS PROVIDED "AS IS"\n',
      wordListName: '3esl',
    });
    expect(text).toContain(
      ' * Copyright (C) 1993-2015 Carnegie Mellon University.\n *\n * THIS SOFTWARE IS PROVIDED "AS IS"\n */',
    );
    expect(text).toContain('commit abc123');
    expect(text).toContain('"words":2');
    const match = /export const CMUDICT_SUBSET = (".*");/.exec(text);
    const dictionary = createDictionary(JSON.parse(match?.[1] ?? '""') as string);
    expect(dictionary.lookup('cats')).toEqual([['K', 'AE1', 'T', 'S']]);
  });
});

describe('extra dictionary words', () => {
  it('includes golden words, high-frequency words, seed words and names, sorted and unique', () => {
    const words = extraDictionaryWords();
    expect(words).toEqual([...new Set(words)].sort());
    for (const word of ['wednesday', 'beautiful', 'said', 'cat', DECODABLE_NAMES[1][0]])
      expect(words).toContain(word);
  });
});

describe('pseudo-word guards', () => {
  const guards = createPseudoWordGuards([
    ['phone', [['F', 'OW1', 'N']]],
    ['cat', [['K', 'AE1', 'T']]],
    ['damn', [['D', 'AE1', 'M']]],
  ]);

  it('finds real words and homophones', () => {
    expect(guards.isRealWord('cat')).toBe(true);
    expect(guards.isRealWord('fone')).toBe(false);
    expect(guards.soundsLike(['F', 'OW1', 'N'])).toBe('phone');
    expect(guards.soundsLike(['F', 'OW0', 'N'])).toBe('phone');
    expect(guards.soundsLike(['F', 'IH1', 'P'])).toBeNull();
  });

  it('finds blocked words by spelling and by sound', () => {
    expect(guards.offensive('crapit', ['K', 'R', 'AE1', 'P', 'IH0', 'T'])).toBe('crap');
    expect(guards.offensive('blodam', ['B', 'L', 'AA1', 'D', 'AE2', 'M'])).toBe('damn');
    expect(guards.offensive('dam', ['D', 'AE1', 'M'])).toBe('damn');
    expect(guards.offensive('fip', ['F', 'IH1', 'P'])).toBeNull();
    expect(guards.offensive('adamp', ['AH0', 'D', 'AE1', 'M', 'P'])).toBe('damn');
    expect(guards.offensive('dampo', ['D', 'AE1', 'M', 'P', 'OW0'])).toBe('damn');
  });

  it('keeps the blocked list lowercase and the sound key without stress', () => {
    expect(BLOCKED_WORDS.every((w) => /^[a-z]+$/.test(w))).toBe(true);
    expect(soundKey(['T', 'IH1', 'B'])).toBe('T IH B');
  });
});
