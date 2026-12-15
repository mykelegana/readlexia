import { DECODABLE_NAMES } from '../src/data/names';
import { HIGH_FREQUENCY_WORDS, highFrequencyUpTo } from '../src/data/high-frequency';
import {
  checkPassage,
  checkWord,
  checkWordWithPronunciation,
  decodingAlignment,
  isWeakForm,
} from '../src/decodability';
import { createDictionary } from '../src/dictionary';
import { SKILL_IDS, type SkillId } from '../src/skills';

const NO_HF: ReadonlySet<string> = new Set();
const reason = (word: string, skill: SkillId): string =>
  checkWord(word, skill, { highFrequency: NO_HF }).reason;

describe('worked examples (docs/engine-explained.md)', () => {
  it('accepts "Sam had a red hat. The cat sat on it." at skill 1', () => {
    const result = checkPassage('Sam had a red hat. The cat sat on it.', 1);
    expect(result.decodable).toBe(true);
    expect(result.failures).toEqual([]);
    expect(result.words.map((w) => w.reason)).toEqual([
      'decodable',
      'decodable',
      'high-frequency',
      'decodable',
      'decodable',
      'high-frequency',
      'decodable',
      'decodable',
      'decodable',
      'decodable',
    ]);
  });

  it('rejects "The green bird sat in a tree." at skill 1 and says why', () => {
    const result = checkPassage('The green bird sat in a tree.', 1);
    expect(result.decodable).toBe(false);
    expect(result.failures.map((f) => [f.word, f.reason])).toEqual([
      ['green', 'sounds-not-taught'],
      ['bird', 'sounds-not-taught'],
      ['tree', 'sounds-not-taught'],
    ]);
    expect(result.failures.every((f) => typeof f.detail === 'string' && f.detail.length > 0)).toBe(
      true,
    );
  });

  it('accepts the same kind of words once their skill is learned', () => {
    expect(checkPassage('The green bird sat in a tree.', 4).decodable).toBe(true);
  });
});

describe('each step of the word check', () => {
  it('step 1: graphemes must be taught (spelling, longest match first)', () => {
    expect(reason('iraq', 5)).toBe('graphemes-not-taught');
    expect(checkWord('iraq', 5).detail).toMatch(/from letter 4/);
  });

  it('step 2: the word must be in the dictionary', () => {
    expect(reason('blorp', 1)).toBe('not-in-dictionary');
  });

  it('step 2: real sounds must match taught pairings, so irregular words fail', () => {
    expect(reason('ship', 1)).toBe('sounds-not-taught');
    expect(reason('ship', 2)).toBe('decodable');
    expect(reason('bread', 4)).toBe('sounds-not-taught');
    expect(reason('bead', 4)).toBe('decodable');
    expect(reason('was', 5)).toBe('sounds-not-taught');
    expect(reason('come', 5)).toBe('sounds-not-taught');
  });

  it('step 2: a vowel followed by r waits for skill 4 (for, car, her)', () => {
    expect(reason('for', 3)).toBe('sounds-not-taught');
    expect(checkWord('for', 3, { highFrequency: NO_HF }).detail).toMatch(/skill 4/);
    expect(reason('her', 3)).toBe('sounds-not-taught');
    expect(reason('car', 4)).toBe('decodable');
    expect(reason('very', 3)).toBe('decodable');
  });

  it('step 3: syllable limits per skill', () => {
    expect(reason('catnip', 2)).toBe('too-many-syllables');
    expect(reason('catnip', 3)).toBe('decodable');
    expect(reason('fantastic', 4)).toBe('too-many-syllables');
    expect(reason('fantastic', 5)).toBe('decodable');
  });

  it('step 3: blends from skill 2, plural -s from skill 1', () => {
    expect(reason('stop', 1)).toBe('blend-not-taught');
    expect(reason('and', 1)).toBe('blend-not-taught');
    expect(reason('cats', 1)).toBe('decodable');
    expect(reason('stop', 2)).toBe('decodable');
  });

  it('step 3: prefixes and suffixes from skill 5', () => {
    expect(reason('running', 4)).toBe('affix-not-taught');
    expect(checkWord('running', 4, { highFrequency: NO_HF }).detail).toMatch(/suffix "ing"/);
    expect(reason('running', 5)).toBe('decodable');
    expect(reason('unlock', 4)).toBe('affix-not-taught');
    expect(reason('unlock', 5)).toBe('decodable');
  });

  it('only plain letters can be checked', () => {
    expect(reason("don't", 5)).toBe('not-a-word');
    expect(reason('café', 5)).toBe('not-a-word');
  });

  it('is case-insensitive and keeps the word as written', () => {
    expect(checkWord('Cat', 1)).toEqual({ word: 'Cat', passes: true, reason: 'decodable' });
    expect(checkWord('THE', 1)).toEqual({ word: 'THE', passes: true, reason: 'high-frequency' });
  });
});

describe('passages', () => {
  it('rejects digits and non-English letters', () => {
    const result = checkPassage('I have 3 cats.', 1);
    expect(result.failures.map((f) => [f.word, f.reason])).toEqual([
      ['have', 'sounds-not-taught'],
      ['3', 'not-a-word'],
    ]);
    expect(checkPassage('Él sat.', 1).failures.map((f) => f.word)).toEqual(['É', 'l']);
  });

  it('an empty passage is not decodable', () => {
    expect(checkPassage('', 1).decodable).toBe(false);
    expect(checkPassage(' ... ', 1).decodable).toBe(false);
  });

  it('uses a given dictionary and high-frequency list', () => {
    const empty = createDictionary('');
    expect(checkPassage('cat', 1, { dictionary: empty }).failures[0]?.reason).toBe(
      'not-in-dictionary',
    );
    expect(checkPassage('zzyzx', 1, { highFrequency: new Set(['zzyzx']) }).decodable).toBe(true);
  });
});

describe('pseudo-words (sounds given)', () => {
  it('checks spelling, sounds and shape like a real word', () => {
    expect(checkWordWithPronunciation('fip', ['F', 'IH1', 'P'], 1).passes).toBe(true);
    expect(checkWordWithPronunciation('Fip', ['F', 'IH1', 'P'], 1).passes).toBe(true);
    expect(checkWordWithPronunciation('shib', ['SH', 'IH1', 'B'], 1).reason).toBe(
      'sounds-not-taught',
    );
    expect(checkWordWithPronunciation('shib', ['SH', 'IH1', 'B'], 2).passes).toBe(true);
    expect(checkWordWithPronunciation('qip', ['K', 'IH1', 'P'], 5).reason).toBe(
      'graphemes-not-taught',
    );
    expect(checkWordWithPronunciation('f1p', ['F', 'IH1', 'P'], 1).reason).toBe('not-a-word');
    expect(
      checkWordWithPronunciation('fip', ['F', 'IH1', 'P'], 1, { dictionary: createDictionary('') })
        .passes,
    ).toBe(true);
  });

  it('never decodes from a weak form (was = W AH0 Z)', () => {
    expect(isWeakForm(['W', 'AH0', 'Z'])).toBe(true);
    expect(isWeakForm(['W', 'AA1', 'Z'])).toBe(false);
    expect(isWeakForm(['S', 'OW1', 'F', 'AH0'])).toBe(false);
    expect(decodingAlignment('was', [['W', 'AH0', 'Z']], 5)).toBeNull();
  });

  it('finds the first pronunciation that lines up with taught pairings', () => {
    expect(
      decodingAlignment(
        'cat',
        [
          ['K', 'AA1', 'T'],
          ['K', 'AE1', 'T'],
        ],
        1,
      )?.pronunciation,
    ).toEqual(['K', 'AE1', 'T']);
    expect(decodingAlignment('cat', [['D', 'AO1', 'G']], 1)).toBeNull();
  });
});

describe('high-frequency lists and names', () => {
  it('each HF word is needed: it is not decodable at its own level without the list', () => {
    const notNeeded = SKILL_IDS.flatMap((skill) =>
      HIGH_FREQUENCY_WORDS[skill].filter(
        (word) => checkWord(word, skill, { highFrequency: NO_HF }).passes,
      ),
    );
    expect(notNeeded).toEqual([]);
  });

  it('lists are cumulative, lowercase and without repeats', () => {
    const all = SKILL_IDS.flatMap((skill) => HIGH_FREQUENCY_WORDS[skill]);
    expect(new Set(all).size).toBe(all.length);
    expect(all.every((w) => /^[a-z]+$/.test(w))).toBe(true);
    expect(highFrequencyUpTo(1).has('said')).toBe(true);
    expect(highFrequencyUpTo(1).has('come')).toBe(false);
    expect(highFrequencyUpTo(5).size).toBe(all.length);
  });

  it('every decodable name is decodable at its level', () => {
    const failing = SKILL_IDS.flatMap((skill) =>
      DECODABLE_NAMES[skill]
        .filter((name) => !checkWord(name, skill).passes)
        .map((name) => `${skill}:${name}`),
    );
    expect(failing).toEqual([]);
  });
});
