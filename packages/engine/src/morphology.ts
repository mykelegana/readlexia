/**
 * Prefixes, suffixes and compound words. A word part only counts when the dictionary
 * sounds of the parts add up to the sounds of the whole word, so "father" is never
 * fat + her and "sing" is never s + ing.
 */
import type { PronunciationDictionary } from './dictionary';
import { basePhoneme, countVowelSounds, isVowelPhoneme, stressOf } from './phonemes';

export interface Affix {
  readonly text: string;
  readonly kind: 'prefix' | 'suffix';
  /** Possible pronunciations, ARPAbet without stress digits. */
  readonly sounds: readonly (readonly string[])[];
  /**
   * The skill that teaches it: 1 for plural -s, 5 for the skill-5 list, null for
   * affixes used only to place syllable breaks.
   */
  readonly taughtIn: 1 | 5 | null;
}

function affix(
  text: string,
  kind: Affix['kind'],
  taughtIn: Affix['taughtIn'],
  ...sounds: string[]
): Affix {
  return { text, kind, taughtIn, sounds: sounds.map((s) => s.split(' ')) };
}

export const PREFIXES: readonly Affix[] = [
  affix('under', 'prefix', null, 'AH N D ER'),
  affix('over', 'prefix', null, 'OW V ER'),
  affix('pre', 'prefix', 5, 'P R IY', 'P R IH', 'P R AH'),
  affix('dis', 'prefix', 5, 'D IH S'),
  affix('mis', 'prefix', 5, 'M IH S'),
  affix('non', 'prefix', 5, 'N AA N'),
  affix('sub', 'prefix', 5, 'S AH B'),
  affix('out', 'prefix', null, 'AW T'),
  affix('un', 'prefix', 5, 'AH N'),
  affix('re', 'prefix', 5, 'R IY', 'R IH', 'R AH'),
  affix('de', 'prefix', null, 'D IY', 'D IH', 'D AH'),
  affix('ex', 'prefix', null, 'IH K S', 'EH K S'),
  affix('in', 'prefix', null, 'IH N'),
  affix('im', 'prefix', null, 'IH M'),
  affix('a', 'prefix', null, 'AH'),
];

/**
 * -er and -y are left out on purpose: too many words only look like base + suffix
 * (butt-er, corn-er, part-y, sill-y). Those words follow the normal rules.
 */
export const SUFFIXES: readonly Affix[] = [
  affix('ness', 'suffix', 5, 'N AH S', 'N IH S'),
  affix('less', 'suffix', 5, 'L AH S', 'L IH S'),
  affix('ment', 'suffix', 5, 'M AH N T', 'M IH N T'),
  affix('able', 'suffix', 5, 'AH B AH L'),
  affix('ing', 'suffix', 5, 'IH NG'),
  affix('est', 'suffix', 5, 'AH S T', 'IH S T'),
  affix('ful', 'suffix', 5, 'F AH L', 'F UH L'),
  affix('es', 'suffix', 5, 'IH Z', 'AH Z'),
  affix('ed', 'suffix', 5, 'D', 'T', 'IH D', 'AH D'),
  affix('ly', 'suffix', 5, 'L IY'),
  affix('s', 'suffix', 1, 'S', 'Z'),
];

const REDUCIBLE_VOWELS = new Set(['AH', 'IH', 'EH', 'IY']);

/**
 * Two phonemes match when they are the same sound, ignoring stress, or when both are
 * weak vowels and at least one is unstressed (interest: AH0 vs EH0).
 */
export function phonemesEquivalent(a: string, b: string): boolean {
  const baseA = basePhoneme(a);
  const baseB = basePhoneme(b);
  if (baseA === baseB) return true;
  return (
    isVowelPhoneme(a) &&
    isVowelPhoneme(b) &&
    REDUCIBLE_VOWELS.has(baseA) &&
    REDUCIBLE_VOWELS.has(baseB) &&
    (stressOf(a) === 0 || stressOf(b) === 0)
  );
}

function sequenceMatches(
  actual: readonly string[],
  expected: readonly string[],
  from: number,
): boolean {
  if (from < 0 || from + expected.length > actual.length) return false;
  return expected.every((phoneme, k) => phonemesEquivalent(actual[from + k] as string, phoneme));
}

export interface MorphPart {
  /** Letter index where the part after the break starts. */
  readonly boundary: number;
  readonly kind: 'prefix' | 'suffix' | 'compound';
  /** The affix, when kind is prefix or suffix. */
  readonly affix?: Affix;
  /** Whether a syllable break belongs at the boundary (the added part has a vowel sound). */
  readonly makesSyllable: boolean;
  /**
   * True when the base word changed its spelling (run -> running, bake -> baking,
   * happy -> happiness). Such words still use the suffix, but the syllable break follows
   * the normal rules (run-ning, ba-king), not the suffix boundary.
   */
  readonly spellingChange?: boolean;
}

function hasVowelLetter(text: string): boolean {
  return /[aeiouy]/.test(text);
}

function matchSuffix(
  word: string,
  pronunciation: readonly string[],
  dictionary: PronunciationDictionary,
): { part: MorphPart; stemSounds: readonly string[] } | null {
  for (const suffix of SUFFIXES) {
    const written = word.slice(0, word.length - suffix.text.length);
    if (!word.endsWith(suffix.text) || written.length < 2 || !hasVowelLetter(written)) continue;
    for (const { stem, changed } of possibleStems(written, suffix.text)) {
      for (const sounds of suffix.sounds) {
        const stemLength = pronunciation.length - sounds.length;
        if (!sequenceMatches(pronunciation, sounds, stemLength)) continue;
        const stemSounds = pronunciation.slice(0, stemLength);
        const known = dictionary.lookup(stem) ?? [];
        if (
          known.some(
            (variant) => variant.length === stemLength && sequenceMatches(stemSounds, variant, 0),
          )
        ) {
          return {
            part: {
              boundary: written.length,
              kind: 'suffix',
              affix: suffix,
              makesSyllable: sounds.some(isVowelPhoneme),
              ...(changed ? { spellingChange: true } : {}),
            },
            stemSounds,
          };
        }
      }
    }
  }
  return null;
}

/**
 * The base word as written, then the bases that a spelling rule may have changed:
 * a doubled last consonant (runn-ing -> run), a dropped e (bak-ing -> bake) and y changed
 * to i (happi-ness -> happy).
 */
function possibleStems(written: string, suffix: string): { stem: string; changed: boolean }[] {
  const stems = [{ stem: written, changed: false }];
  const last = written.charAt(written.length - 1);
  if (/^[aeiouy]/.test(suffix)) {
    if (
      written.length >= 3 &&
      last === written.charAt(written.length - 2) &&
      !/[aeiouy]/.test(last)
    ) {
      stems.push({ stem: written.slice(0, -1), changed: true });
    }
    if (last !== 'e') stems.push({ stem: `${written}e`, changed: true });
  }
  if (last === 'i') stems.push({ stem: `${written.slice(0, -1)}y`, changed: true });
  return stems;
}

function matchPrefix(
  word: string,
  pronunciation: readonly string[],
  dictionary: PronunciationDictionary,
): { part: MorphPart; stemSounds: readonly string[] } | null {
  for (const prefix of PREFIXES) {
    const stem = word.slice(prefix.text.length);
    if (!word.startsWith(prefix.text) || stem.length < 3) continue;
    for (const sounds of prefix.sounds) {
      if (!sequenceMatches(pronunciation, sounds, 0)) continue;
      const stemSounds = pronunciation.slice(sounds.length);
      const known = dictionary.lookup(stem) ?? [];
      if (
        known.some(
          (variant) =>
            variant.length === stemSounds.length && sequenceMatches(stemSounds, variant, 0),
        )
      ) {
        return {
          part: {
            boundary: prefix.text.length,
            kind: 'prefix',
            affix: prefix,
            makesSyllable: true,
          },
          stemSounds,
        };
      }
    }
  }
  return null;
}

function matchCompound(
  word: string,
  pronunciation: readonly string[],
  dictionary: PronunciationDictionary,
): { boundary: number; firstSounds: readonly string[]; secondSounds: readonly string[] } | null {
  for (let cut = 3; cut <= word.length - 3; cut += 1) {
    const first = dictionary.lookup(word.slice(0, cut));
    const second = dictionary.lookup(word.slice(cut));
    if (!first || !second) continue;
    for (const a of first) {
      if (!sequenceMatches(pronunciation, a, 0)) continue;
      const rest = pronunciation.slice(a.length);
      if (second.some((b) => b.length === rest.length && sequenceMatches(rest, b, 0))) {
        return { boundary: cut, firstSounds: pronunciation.slice(0, a.length), secondSounds: rest };
      }
    }
  }
  return null;
}

/**
 * Finds prefixes, suffixes and compound parts in a lowercase word, checked against its
 * pronunciation. Boundaries are letter indices in the word. Suffixes are peeled from the
 * end first (help-ful-ness), then prefixes (un-), then compounds (some-thing).
 */
export function findMorphParts(
  word: string,
  pronunciation: readonly string[],
  dictionary: PronunciationDictionary,
): MorphPart[] {
  const suffix = matchSuffix(word, pronunciation, dictionary);
  if (suffix?.part.spellingChange) return [suffix.part];
  if (suffix) {
    const stem = word.slice(0, suffix.part.boundary);
    return [...findMorphParts(stem, suffix.stemSounds, dictionary), suffix.part];
  }
  const prefix = matchPrefix(word, pronunciation, dictionary);
  if (prefix) {
    const offset = prefix.part.boundary;
    const inner = findMorphParts(word.slice(offset), prefix.stemSounds, dictionary);
    return [prefix.part, ...inner.map((part) => ({ ...part, boundary: part.boundary + offset }))];
  }
  const compound = matchCompound(word, pronunciation, dictionary);
  if (compound) {
    const cut = compound.boundary;
    const left = findMorphParts(word.slice(0, cut), compound.firstSounds, dictionary);
    const right = findMorphParts(word.slice(cut), compound.secondSounds, dictionary);
    return [
      ...left,
      {
        boundary: cut,
        kind: 'compound',
        makesSyllable: countVowelSounds(compound.secondSounds) > 0,
      },
      ...right.map((part) => ({ ...part, boundary: part.boundary + cut })),
    ];
  }
  return [];
}
