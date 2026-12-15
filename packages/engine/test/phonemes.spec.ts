import {
  basePhoneme,
  CONSONANT_PHONEMES,
  countVowelSounds,
  isValidPhoneme,
  isVowelPhoneme,
  phonemeToIpa,
  stressOf,
  toIpa,
  VOWEL_PHONEMES,
} from '../src/phonemes';

describe('phoneme inventory', () => {
  it('has the 15 vowels and 24 consonants of ARPAbet as used by CMU', () => {
    expect(VOWEL_PHONEMES).toHaveLength(15);
    expect(CONSONANT_PHONEMES).toHaveLength(24);
  });

  it('strips and reads stress digits', () => {
    expect(basePhoneme('AY1')).toBe('AY');
    expect(basePhoneme('T')).toBe('T');
    expect(stressOf('AY0')).toBe(0);
    expect(stressOf('AY1')).toBe(1);
    expect(stressOf('AY2')).toBe(2);
    expect(stressOf('AY')).toBeNull();
    expect(stressOf('T')).toBeNull();
  });

  it('tells vowels from consonants', () => {
    expect(isVowelPhoneme('IY1')).toBe(true);
    expect(isVowelPhoneme('IY')).toBe(true);
    expect(isVowelPhoneme('NG')).toBe(false);
  });

  it('accepts only consonants without digits and vowels with one digit', () => {
    expect(isValidPhoneme('SH')).toBe(true);
    expect(isValidPhoneme('EH2')).toBe(true);
    expect(isValidPhoneme('EH')).toBe(false);
    expect(isValidPhoneme('SH1')).toBe(false);
    expect(isValidPhoneme('QQ1')).toBe(false);
    expect(isValidPhoneme('')).toBe(false);
  });

  it('counts vowel sounds (spoken syllables)', () => {
    expect(countVowelSounds(['T', 'EY1', 'B', 'AH0', 'L'])).toBe(2);
    expect(countVowelSounds([])).toBe(0);
  });
});

describe('IPA', () => {
  it('writes a word between slashes', () => {
    expect(toIpa(['N', 'AY1', 'T'])).toBe('/naɪt/');
    expect(toIpa(['SH', 'IH1', 'P'])).toBe('/ʃɪp/');
  });

  it('uses schwa forms for unstressed AH and ER only', () => {
    expect(phonemeToIpa('AH0')).toBe('ə');
    expect(phonemeToIpa('AH1')).toBe('ʌ');
    expect(phonemeToIpa('ER0')).toBe('ɚ');
    expect(phonemeToIpa('ER1')).toBe('ɝ');
    expect(phonemeToIpa('IH0')).toBe('ɪ');
  });

  it('has an IPA symbol for every phoneme', () => {
    for (const vowel of VOWEL_PHONEMES) expect(phonemeToIpa(`${vowel}1`)).not.toBe('');
    for (const consonant of CONSONANT_PHONEMES) expect(phonemeToIpa(consonant)).not.toBe('');
  });

  it('refuses symbols that are not ARPAbet', () => {
    expect(() => phonemeToIpa('XX')).toThrow(RangeError);
    expect(() => phonemeToIpa('AY')).toThrow(RangeError);
  });
});
