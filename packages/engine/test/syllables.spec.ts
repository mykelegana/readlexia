import { bundledDictionary } from '../src/data/default-dictionary';
import { createDictionary, serializeDictionary } from '../src/dictionary';
import { countVowelSounds } from '../src/phonemes';
import { analyzeWord, splitText, splitWord, tokenize } from '../src/syllables';
import { GOLDEN_SYLLABLES } from '../tools/golden-syllables';

const split = (word: string): string => analyzeWord(word).syllables.join('-');

describe('golden syllable list (hand-checked)', () => {
  it('has at least 300 words and covers every rule', () => {
    expect(GOLDEN_SYLLABLES.length).toBeGreaterThanOrEqual(300);
    const rules = new Set(GOLDEN_SYLLABLES.map((e) => e.rule));
    expect([...rules].sort()).toEqual(
      [
        'audit-9.1',
        'blend-kept',
        'cluster-split',
        'compound',
        'consonant-le',
        'doubled',
        'exception',
        'multisyllable',
        'one-syllable',
        'prefix',
        'r-controlled',
        'silent-e',
        'suffix',
        'unit',
        'v-cv',
        'v-v',
        'vc-cv',
        'vc-v',
        'vowel-team',
        'y-as-vowel',
      ].sort(),
    );
    const words = GOLDEN_SYLLABLES.map((e) => e.split.toLowerCase());
    expect(new Set(words).size).toBe(words.length);
  });

  it('includes every word the old splitter got wrong (audit 9.1)', () => {
    const audit = GOLDEN_SYLLABLES.filter((e) => e.rule === 'audit-9.1').map((e) => e.split);
    for (const expected of [
      'beau-ti-ful',
      'to-geth-er',
      're-mem-ber',
      'el-e-phant',
      'ques-tion',
      'ta-ble',
      'lit-tle',
      'Wednes-day',
    ]) {
      expect(audit).toContain(expected);
    }
  });

  it.each(GOLDEN_SYLLABLES.map((e) => [e.split, e.rule]))('%s (%s)', (expected) => {
    expect(split(expected.replace(/-/g, ''))).toBe(expected);
  });

  it('every golden word in the dictionary has as many syllables as vowel sounds', () => {
    const dictionary = bundledDictionary();
    const absent: string[] = [];
    const mismatches = GOLDEN_SYLLABLES.filter((entry) => {
      // Exception words follow the teaching split, not the dictionary (veg-e-ta-ble has 3 sounds in CMU).
      if (entry.rule === 'exception') return false;
      const word = entry.split.replace(/-/g, '').toLowerCase();
      const pronunciations = dictionary.lookup(word);
      if (!pronunciations) {
        absent.push(entry.split);
        return false;
      }
      return !pronunciations.map(countVowelSounds).includes(entry.split.split('-').length);
    }).map((e) => e.split);
    expect(mismatches).toEqual([]);
    // preheat is not in the bundled subset; the spelling rules split it.
    expect(absent).toEqual(['pre-heat']);
  });
});

describe('analyzeWord', () => {
  it('keeps the original capitals', () => {
    expect(analyzeWord('Wednesday').syllables).toEqual(['Wednes', 'day']);
    expect(analyzeWord('TABLE').syllables).toEqual(['TA', 'BLE']);
    expect(analyzeWord('BeAuTiFuL').syllables).toEqual(['BeAu', 'Ti', 'FuL']);
  });

  it('uses the exceptions table first, unless sounds are given', () => {
    expect(analyzeWord('people')).toMatchObject({ source: 'exception', breaks: [3] });
    expect(analyzeWord('people').segments).toBeUndefined();
    expect(analyzeWord('people', { pronunciation: ['P', 'IY1', 'P', 'AH0', 'L'] }).source).toBe(
      'pronunciation',
    );
  });

  it('reports the pronunciation it used', () => {
    expect(analyzeWord('night')).toMatchObject({
      source: 'pronunciation',
      pronunciation: ['N', 'AY1', 'T'],
    });
  });

  it('splits pseudo-words from their hand-written sounds', () => {
    expect(
      analyzeWord('blimton', { pronunciation: ['B', 'L', 'IH1', 'M', 'T', 'AH0', 'N'] }).syllables,
    ).toEqual(['blim', 'ton']);
    expect(
      analyzeWord('pobet', { pronunciation: ['P', 'OW1', 'B', 'AH0', 'T'] }).syllables,
    ).toEqual(['po', 'bet']);
    expect(
      analyzeWord('lemmot', { pronunciation: ['L', 'EH1', 'M', 'AH0', 'T'] }).syllables,
    ).toEqual(['lem', 'mot']);
  });

  it('falls back to spelling rules for words with no known sounds', () => {
    const empty = createDictionary('');
    const rules = (word: string) => analyzeWord(word, { dictionary: empty });
    expect(rules('bantip')).toMatchObject({ source: 'rules', syllables: ['ban', 'tip'] });
    expect(rules('robot').syllables).toEqual(['ro', 'bot']);
    expect(rules('cake').syllables).toEqual(['cake']);
    expect(rules('the').syllables).toEqual(['the']);
    expect(rules('happy').syllables).toEqual(['hap', 'py']);
    expect(rules('yes').syllables).toEqual(['yes']);
    expect(rules('jumped').syllables).toEqual(['jumped']);
    // Without sounds there is no suffix check, so the consonant rule decides: wan-ted.
    expect(rules('wanted').syllables).toEqual(['wan', 'ted']);
    expect(rules('benches').syllables).toEqual(['ben', 'ches']);
    expect(rules('cats').syllables).toEqual(['cats']);
    expect(rules('table').syllables).toEqual(['ta', 'ble']);
    expect(rules('lion').syllables).toEqual(['li', 'on']);
    expect(rules('iraqi').syllables).toEqual(['ir', 'a', 'qi']);
    expect(rules('qqq').syllables).toEqual(['qqq']);
    expect(rules('tsk').syllables).toEqual(['tsk']);
  });

  it('skips a dictionary pronunciation that does not line up and uses the next', () => {
    const dictionary = createDictionary(
      serializeDictionary(
        new Map([
          [
            'robot',
            [
              ['K', 'AE1', 'T', 'AH0', 'IY0'],
              ['R', 'OW1', 'B', 'AA2', 'T'],
            ],
          ],
        ]),
      ),
    );
    expect(analyzeWord('robot', { dictionary }).syllables).toEqual(['ro', 'bot']);
  });

  it('accepts letters only', () => {
    expect(() => analyzeWord("don't")).toThrow(RangeError);
    expect(() => analyzeWord('')).toThrow(RangeError);
  });
});

describe('tokenize and splitWord (punctuation is never glued to a word)', () => {
  it('keeps every character', () => {
    const text = '"Table," she said—it’s 3 o\'clock.';
    const tokens = tokenize(text);
    expect(tokens.map((t) => t.text).join('')).toBe(text);
    expect(tokens.filter((t) => t.kind === 'word').map((t) => t.text)).toEqual([
      'Table',
      'she',
      'said',
      'it’s',
      "o'clock",
    ]);
    expect(tokenize('')).toEqual([]);
    expect(tokenize('cat')).toEqual([{ kind: 'word', text: 'cat', start: 0, end: 3 }]);
  });

  it('separates leading and trailing punctuation', () => {
    expect(splitWord('"Wednesday,"')).toEqual({
      leading: '"',
      word: 'Wednesday',
      trailing: ',"',
      syllables: ['Wednes', 'day'],
      source: 'exception',
    });
    expect(splitWord('(table)')).toMatchObject({
      leading: '(',
      trailing: ')',
      syllables: ['ta', 'ble'],
    });
  });

  it('keeps an apostrophe ending on the last syllable', () => {
    expect(splitWord("children's").syllables).toEqual(['chil', "dren's"]);
    expect(splitWord('don’t').syllables).toEqual(['don’t']);
  });

  it('returns no syllables for input without letters', () => {
    expect(splitWord('42!')).toEqual({
      leading: '42!',
      word: '',
      trailing: '',
      syllables: [],
      source: null,
    });
  });

  it('splits a whole passage and passes other text through', () => {
    const parts = splitText('Little rabbit, go!');
    expect(parts.map((p) => ('syllables' in p ? p.syllables.join('-') : p.text))).toEqual([
      'Lit-tle',
      ' ',
      'rab-bit',
      ', ',
      'go',
      '!',
    ]);
  });
});
