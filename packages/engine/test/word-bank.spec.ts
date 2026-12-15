import { WORD_BANK_V1 } from '../src/data/word-bank-v1';
import {
  chooseWordBank,
  itemKey,
  practiceItems,
  validateWordBank,
  type WordBank,
  type WordBankItem,
} from '../src/word-bank';

const cat: WordBankItem = {
  key: 's1-cat',
  skillId: 1,
  word: 'cat',
  kind: 'real',
  graphemes: [
    { text: 'c', phonemes: ['K'] },
    { text: 'a', phonemes: ['AE1'] },
    { text: 't', phonemes: ['T'] },
  ],
  syllables: ['cat'],
  syllableTypes: ['closed'],
  reviewStatus: 'approved',
  contentVersion: 1,
};
const bank = (items: readonly unknown[], contentVersion: unknown = 1): unknown => ({
  contentVersion,
  items,
});

describe('validateWordBank', () => {
  it('accepts a good bank and the bundled seed bank', () => {
    expect(validateWordBank(bank([cat]))).toEqual([]);
    expect(validateWordBank(WORD_BANK_V1)).toEqual([]);
  });

  it('rejects non-objects and missing lists', () => {
    expect(validateWordBank(null)).toEqual(['The word bank is not an object']);
    expect(validateWordBank('bank')).toEqual(['The word bank is not an object']);
    expect(validateWordBank({ contentVersion: 0 })).toEqual([
      'contentVersion must be a whole number of at least 1',
      'items must be a list',
    ]);
  });

  it.each<[string, unknown, RegExp]>([
    ['not an object', 5, /item 0 is not an object/],
    ['a bad word', { ...cat, word: 'Cat' }, /word must be lowercase/],
    ['an unknown skill', { ...cat, skillId: 6 }, /unknown skill/],
    ['an unknown kind', { ...cat, kind: 'other' }, /unknown kind/],
    ['an unknown status', { ...cat, reviewStatus: 'maybe' }, /unknown review status/],
    ['a missing key', { ...cat, key: 3 }, /key is missing/],
    ['a version above the bank', { ...cat, contentVersion: 2 }, /contentVersion must be between/],
    ['a version below 1', { ...cat, contentVersion: 0 }, /contentVersion must be between/],
    ['no graphemes', { ...cat, graphemes: [] }, /graphemes are missing/],
    ['graphemes not a list', { ...cat, graphemes: 'c-a-t' }, /graphemes are missing/],
    [
      'a malformed grapheme',
      { ...cat, graphemes: [null, { text: 'at', phonemes: [] }] },
      /malformed/,
    ],
    ['a grapheme without phonemes list', { ...cat, graphemes: [{ text: 'cat' }] }, /malformed/],
    [
      'an invalid phoneme',
      { ...cat, graphemes: [{ text: 'cat', phonemes: ['K', 'AE', 'T'] }] },
      /invalid phoneme/,
    ],
    [
      'a non-string phoneme',
      { ...cat, graphemes: [{ text: 'cat', phonemes: [7] }] },
      /invalid phoneme/,
    ],
    [
      'graphemes that spell another word',
      { ...cat, graphemes: [{ text: 'cot', phonemes: ['K'] }] },
      /graphemes spell "cot"/,
    ],
    [
      'graphemes with no sounds',
      { ...cat, graphemes: [{ text: 'cat', phonemes: [] }] },
      /no phonemes/,
    ],
    ['malformed syllables', { ...cat, syllables: ['ca', ''] }, /syllables are malformed/],
    ['syllables not a list', { ...cat, syllables: 'cat' }, /syllables are malformed/],
    ['syllables that spell another word', { ...cat, syllables: ['ca'] }, /syllables spell "ca"/],
    [
      'too many types',
      { ...cat, syllableTypes: ['closed', 'open'] },
      /one valid type per syllable/,
    ],
    ['an unknown type', { ...cat, syllableTypes: ['short'] }, /one valid type per syllable/],
    ['types not a list', { ...cat, syllableTypes: 'closed' }, /one valid type per syllable/],
  ])('reports %s', (_name, item, message) => {
    expect(validateWordBank(bank([item])).join('\n')).toMatch(message);
  });

  it('accepts null syllable types (exception words) and reports repeated keys', () => {
    expect(validateWordBank(bank([{ ...cat, syllableTypes: null }]))).toEqual([]);
    expect(validateWordBank(bank([cat, cat]))).toEqual([
      'item 1 (cat): key is missing or repeated',
    ]);
  });

  it('checks item versions only against a valid bank version', () => {
    expect(validateWordBank(bank([{ ...cat, contentVersion: 9 }], 'x'))).toEqual([
      'contentVersion must be a whole number of at least 1',
    ]);
  });
});

describe('chooseWordBank (loading a newer approved version)', () => {
  const v1: WordBank = { contentVersion: 1, items: [{ ...cat, reviewStatus: 'pending' }] };
  const v2: WordBank = { contentVersion: 2, items: [{ ...cat, contentVersion: 2 }] };

  it('uses the bundled bank when nothing was downloaded', () => {
    expect(chooseWordBank(v1)).toEqual({ bank: v1, source: 'bundled' });
  });

  it('switches to a valid newer download', () => {
    expect(chooseWordBank(v1, v2)).toEqual({ bank: v2, source: 'downloaded' });
  });

  it('keeps the bundled bank for an older, equal or invalid download, with the reason', () => {
    expect(chooseWordBank(v2, v1).rejectedDownload).toBe('version 1 is not newer than 2');
    expect(chooseWordBank(v1, v1).rejectedDownload).toBe('version 1 is not newer than 1');
    const invalid = chooseWordBank(v1, { contentVersion: 3, items: [{ ...cat, word: '' }] });
    expect(invalid.source).toBe('bundled');
    expect(invalid.rejectedDownload).toMatch(/^invalid: item 0: word must be lowercase/);
  });

  it('throws when the bundled bank itself is invalid (a build error)', () => {
    expect(() => chooseWordBank({ contentVersion: 0, items: [] })).toThrow(
      /bundled word bank is invalid/,
    );
  });
});

describe('practiceItems (Safeguard 4)', () => {
  const items: WordBankItem[] = [
    cat,
    { ...cat, key: 's1-dog', word: 'dog', reviewStatus: 'pending' },
    { ...cat, key: 's1-fip', word: 'fip', kind: 'pseudo' },
    { ...cat, key: 's1-zat', word: 'zat', reviewStatus: 'rejected' },
    { ...cat, key: 's2-ship', word: 'ship', skillId: 2 },
  ];
  const all: WordBank = { contentVersion: 1, items };

  it('release builds get approved items only', () => {
    expect(practiceItems(all, 1, { includePending: false }).map((i) => i.word)).toEqual([
      'cat',
      'fip',
    ]);
  });

  it('debug builds also get pending items, never rejected ones', () => {
    expect(practiceItems(all, 1, { includePending: true }).map((i) => i.word)).toEqual([
      'cat',
      'dog',
      'fip',
    ]);
  });

  it('filters by kind', () => {
    expect(
      practiceItems(all, 1, { includePending: true, kind: 'pseudo' }).map((i) => i.word),
    ).toEqual(['fip']);
  });

  it('the bundled seed bank gives a release build nothing until the evaluator approves', () => {
    expect(practiceItems(WORD_BANK_V1, 1, { includePending: false })).toEqual([]);
  });

  it('builds keys from skill and word', () => {
    expect(itemKey(4, 'rain')).toBe('s4-rain');
  });
});
