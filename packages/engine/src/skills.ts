/**
 * The five ordered phonics skills and the sound pairings (grapheme -> sounds) each one
 * teaches. This is DRAFT content: the skill order and every pairing are reviewed by the
 * evaluator before they reach users (Safeguard 4). See docs/evaluator-review/.
 *
 * A grapheme is the letter or letter group that spells one sound ("sh", "igh", "a_e").
 * A blend such as "str" is three graphemes (s, t, r), never one.
 */

export type SkillId = 1 | 2 | 3 | 4 | 5;
export const SKILL_IDS: readonly SkillId[] = [1, 2, 3, 4, 5];

export function isSkillId(value: unknown): value is SkillId {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5;
}

export type SyllableType =
  'closed' | 'open' | 'silent-e' | 'vowel-team' | 'r-controlled' | 'consonant-le';

export const SYLLABLE_TYPES: readonly SyllableType[] = [
  'closed',
  'open',
  'silent-e',
  'vowel-team',
  'r-controlled',
  'consonant-le',
];

/** How the vowel of a grapheme is spelled. Decides the syllable type. */
export type VowelShape = 'single' | 'team' | 'r-controlled' | 'split' | 'consonant-le' | 'unit';
/** What the vowel sounds like. "short" vowels close a syllable in the VC/V rule. */
export type VowelQuality = 'short' | 'long' | 'schwa' | 'other';

export interface PairingContext {
  /** The letters right after the grapheme must start with one of these. */
  readonly before?: readonly string[];
  /** The letters right before the grapheme must end with one of these. */
  readonly after?: readonly string[];
  /** The letter right before the grapheme must be a consonant letter. */
  readonly afterConsonant?: boolean;
  /** The grapheme must end the word, optionally followed by "s" or "d". */
  readonly end?: 'word' | 'word-or-s' | 'word-s-or-d';
}

/**
 * Vowel information of a pairing. Whole-syllable units such as "tion" always carry their
 * fixed syllable type; other shapes never do (their type depends on the syllable).
 */
export type VowelInfo =
  | {
      readonly shape: Exclude<VowelShape, 'unit'>;
      readonly quality: VowelQuality;
      readonly syllableType?: undefined;
    }
  | { readonly shape: 'unit'; readonly quality: VowelQuality; readonly syllableType: SyllableType };

export interface SoundPairing {
  /** Stable id, for example "sh>SH", "a_e>EY" or "e>silent/after-cg". */
  readonly id: string;
  /** Spelling. Split vowels are written with an underscore: "a_e". */
  readonly grapheme: string;
  /** Sounds in ARPAbet without stress digits. Empty for a silent letter. */
  readonly phonemes: readonly string[];
  /** The skill that teaches it, or "irregular" for pairings that are never taught. */
  readonly skill: SkillId | 'irregular';
  /** Present when the pairing makes a vowel sound. */
  readonly vowel?: VowelInfo;
  /** Restricts a vowel pairing to unstressed or stressed syllables. */
  readonly stress?: 'unstressed' | 'stressed';
  readonly context?: PairingContext;
  /** A real word that shows the pairing, for the evaluator checklist. */
  readonly example: string;
}

interface Options {
  readonly stress?: 'unstressed' | 'stressed';
  readonly context?: PairingContext;
}

function pairing(
  grapheme: string,
  sounds: string,
  skill: SkillId | 'irregular',
  example: string,
  vowel: VowelInfo | undefined,
  options: Options,
): SoundPairing {
  const phonemes = sounds === '' ? [] : sounds.split(' ');
  return {
    id:
      `${grapheme}>${sounds === '' ? 'silent' : phonemes.join('-')}` +
      `${options.stress ? `:${options.stress}` : ''}` +
      `${options.context?.after ? `/after-${options.context.after.join('')}` : ''}` +
      `${skill === 'irregular' ? '~irregular' : ''}`,
    grapheme,
    phonemes,
    skill,
    ...(vowel ? { vowel } : {}),
    ...(options.stress ? { stress: options.stress } : {}),
    ...(options.context ? { context: options.context } : {}),
    example,
  };
}

function consonant(
  grapheme: string,
  sounds: string,
  skill: SkillId | 'irregular',
  example: string,
  context?: PairingContext,
): SoundPairing {
  return pairing(grapheme, sounds, skill, example, undefined, context ? { context } : {});
}

function vowel(
  grapheme: string,
  sounds: string,
  skill: SkillId | 'irregular',
  example: string,
  shape: Exclude<VowelShape, 'unit'>,
  quality: VowelQuality,
  options: Options = {},
): SoundPairing {
  return pairing(grapheme, sounds, skill, example, { shape, quality }, options);
}

/** A whole-syllable unit such as "tion": always unstressed (schwa) with a fixed syllable type. */
function unit(
  grapheme: string,
  sounds: string,
  skill: SkillId | 'irregular',
  example: string,
  syllableType: SyllableType,
  context?: PairingContext,
): SoundPairing {
  const info: VowelInfo = { shape: 'unit', quality: 'schwa', syllableType };
  return pairing(grapheme, sounds, skill, example, info, context ? { context } : {});
}

const FRONT_VOWEL_LETTERS = ['e', 'i', 'y'];
const VOWEL_LETTERS_LIST = ['a', 'e', 'i', 'o', 'u'];

/** Pairings taught in skills 1 to 5. */
export const TAUGHT_PAIRINGS: readonly SoundPairing[] = [
  // Skill 1: short vowels and simple words
  consonant('b', 'B', 1, 'bat'),
  consonant('c', 'K', 1, 'cat'),
  consonant('d', 'D', 1, 'dog'),
  consonant('f', 'F', 1, 'fan'),
  consonant('g', 'G', 1, 'gum'),
  consonant('h', 'HH', 1, 'hat'),
  consonant('j', 'JH', 1, 'jam'),
  consonant('k', 'K', 1, 'kit'),
  consonant('l', 'L', 1, 'leg'),
  consonant('m', 'M', 1, 'map'),
  consonant('n', 'N', 1, 'net'),
  consonant('p', 'P', 1, 'pig'),
  consonant('r', 'R', 1, 'red'),
  consonant('s', 'S', 1, 'sun'),
  consonant('s', 'Z', 1, 'has'),
  consonant('t', 'T', 1, 'top'),
  consonant('v', 'V', 1, 'van'),
  consonant('w', 'W', 1, 'wet'),
  consonant('x', 'K S', 1, 'box'),
  consonant('y', 'Y', 1, 'yes', { before: VOWEL_LETTERS_LIST }),
  consonant('z', 'Z', 1, 'zip'),
  consonant('qu', 'K W', 1, 'quit'),
  consonant('ff', 'F', 1, 'off'),
  consonant('ll', 'L', 1, 'bell'),
  consonant('ss', 'S', 1, 'miss'),
  consonant('zz', 'Z', 1, 'buzz'),
  vowel('a', 'AE', 1, 'cat', 'single', 'short'),
  vowel('e', 'EH', 1, 'bed', 'single', 'short'),
  vowel('i', 'IH', 1, 'sit', 'single', 'short'),
  vowel('o', 'AA', 1, 'hot', 'single', 'short'),
  vowel('o', 'AO', 1, 'dog', 'single', 'short'),
  vowel('u', 'AH', 1, 'cup', 'single', 'short'),

  // Skill 2: blends and digraphs
  consonant('sh', 'SH', 2, 'ship'),
  consonant('ch', 'CH', 2, 'chin'),
  consonant('tch', 'CH', 2, 'catch'),
  consonant('th', 'TH', 2, 'thin'),
  consonant('th', 'DH', 2, 'that'),
  consonant('wh', 'W', 2, 'when'),
  consonant('ck', 'K', 2, 'duck'),
  consonant('ng', 'NG', 2, 'sing'),
  consonant('n', 'NG', 2, 'pink', { before: ['k', 'g', 'c', 'x', 'q'] }),
  consonant('ph', 'F', 2, 'graph'),
  vowel('a', 'AO', 2, 'ball', 'single', 'other', { context: { before: ['l'] } }),

  // Skill 3: silent-e and syllable types
  vowel('a_e', 'EY', 3, 'make', 'split', 'long'),
  vowel('e_e', 'IY', 3, 'these', 'split', 'long'),
  vowel('i_e', 'AY', 3, 'bike', 'split', 'long'),
  vowel('o_e', 'OW', 3, 'home', 'split', 'long'),
  vowel('u_e', 'UW', 3, 'rule', 'split', 'long'),
  vowel('u_e', 'Y UW', 3, 'cute', 'split', 'long'),
  vowel('a', 'EY', 3, 'paper', 'single', 'long'),
  vowel('e', 'IY', 3, 'he', 'single', 'long'),
  vowel('i', 'AY', 3, 'tiger', 'single', 'long'),
  vowel('o', 'OW', 3, 'go', 'single', 'long'),
  vowel('u', 'UW', 3, 'tuna', 'single', 'long'),
  vowel('u', 'Y UW', 3, 'music', 'single', 'long'),
  vowel('i', 'IY', 3, 'radio', 'single', 'long', { context: { before: ['a', 'e', 'o', 'u'] } }),
  vowel('y', 'AY', 3, 'my', 'single', 'long'),
  vowel('y', 'IY', 3, 'happy', 'single', 'long'),
  vowel('y', 'IH', 3, 'gym', 'single', 'short'),
  vowel('a', 'AH', 3, 'about', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('a', 'IH', 3, 'village', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('e', 'AH', 3, 'taken', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('e', 'IH', 3, 'begin', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('i', 'AH', 3, 'pencil', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('o', 'AH', 3, 'lemon', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('le', 'AH L', 3, 'table', 'consonant-le', 'schwa', {
    context: { afterConsonant: true, end: 'word-s-or-d' },
  }),
  consonant('c', 'S', 3, 'city', { before: FRONT_VOWEL_LETTERS }),
  consonant('g', 'JH', 3, 'gem', { before: FRONT_VOWEL_LETTERS }),
  consonant('dge', 'JH', 3, 'badge'),
  consonant('e', '', 3, 'dance', { after: ['c', 'g'], end: 'word-or-s' }),
  consonant('bb', 'B', 3, 'rabbit'),
  consonant('dd', 'D', 3, 'puddle'),
  consonant('gg', 'G', 3, 'wiggle'),
  consonant('mm', 'M', 3, 'hammer'),
  consonant('nn', 'N', 3, 'dinner'),
  consonant('pp', 'P', 3, 'happy'),
  consonant('rr', 'R', 3, 'carrot'),
  consonant('tt', 'T', 3, 'kitten'),

  // Skill 4: vowel teams and r-controlled vowels
  vowel('ai', 'EY', 4, 'rain', 'team', 'long'),
  vowel('ay', 'EY', 4, 'day', 'team', 'long'),
  vowel('ee', 'IY', 4, 'tree', 'team', 'long'),
  vowel('ea', 'IY', 4, 'team', 'team', 'long'),
  vowel('oa', 'OW', 4, 'boat', 'team', 'long'),
  vowel('oe', 'OW', 4, 'toe', 'team', 'long'),
  vowel('ow', 'OW', 4, 'snow', 'team', 'long'),
  vowel('ow', 'AW', 4, 'cow', 'team', 'other'),
  vowel('igh', 'AY', 4, 'night', 'team', 'long'),
  vowel('ie', 'AY', 4, 'pie', 'team', 'long'),
  vowel('ie', 'IY', 4, 'field', 'team', 'long'),
  vowel('oo', 'UW', 4, 'moon', 'team', 'long'),
  vowel('oo', 'UH', 4, 'book', 'team', 'other'),
  vowel('ue', 'UW', 4, 'blue', 'team', 'long'),
  vowel('ue', 'Y UW', 4, 'rescue', 'team', 'long'),
  vowel('ew', 'UW', 4, 'new', 'team', 'long'),
  vowel('ew', 'Y UW', 4, 'few', 'team', 'long'),
  vowel('ou', 'AW', 4, 'out', 'team', 'other'),
  vowel('oi', 'OY', 4, 'coin', 'team', 'other'),
  vowel('oy', 'OY', 4, 'boy', 'team', 'other'),
  vowel('au', 'AO', 4, 'haul', 'team', 'other'),
  vowel('aw', 'AO', 4, 'saw', 'team', 'other'),
  vowel('ey', 'IY', 4, 'key', 'team', 'long'),
  vowel('ar', 'AA R', 4, 'car', 'r-controlled', 'other'),
  vowel('ar', 'ER', 4, 'dollar', 'r-controlled', 'schwa', { stress: 'unstressed' }),
  vowel('or', 'AO R', 4, 'fork', 'r-controlled', 'other'),
  vowel('or', 'ER', 4, 'doctor', 'r-controlled', 'schwa', { stress: 'unstressed' }),
  vowel('ore', 'AO R', 4, 'more', 'r-controlled', 'other'),
  vowel('er', 'ER', 4, 'her', 'r-controlled', 'other'),
  vowel('ir', 'ER', 4, 'bird', 'r-controlled', 'other'),
  vowel('ur', 'ER', 4, 'fur', 'r-controlled', 'other'),
  vowel('air', 'EH R', 4, 'hair', 'r-controlled', 'other'),
  vowel('are', 'EH R', 4, 'care', 'r-controlled', 'other'),
  vowel('ear', 'IY R', 4, 'hear', 'r-controlled', 'other'),
  vowel('ear', 'IH R', 4, 'near', 'r-controlled', 'other'),
  vowel('eer', 'IY R', 4, 'jeers', 'r-controlled', 'other'),
  vowel('eer', 'IH R', 4, 'cheer', 'r-controlled', 'other'),
  vowel('ire', 'AY ER', 4, 'fire', 'r-controlled', 'other'),
  consonant('e', '', 4, 'house', { after: ['s'], end: 'word-or-s' }),
  consonant('kn', 'N', 4, 'knee'),
  consonant('wr', 'R', 4, 'write'),

  // Skill 5: multisyllable words with prefixes and suffixes
  consonant('ed', 'D', 5, 'played', { end: 'word' }),
  consonant('ed', 'T', 5, 'jumped', { end: 'word' }),
  unit('ed', 'IH D', 5, 'wanted', 'closed', { end: 'word' }),
  unit('ed', 'AH D', 5, 'landed', 'closed', { end: 'word' }),
  unit('es', 'IH Z', 5, 'wishes', 'closed', { end: 'word' }),
  unit('es', 'AH Z', 5, 'boxes', 'closed', { end: 'word' }),
  unit('tion', 'SH AH N', 5, 'nation', 'closed'),
  unit('sion', 'ZH AH N', 5, 'vision', 'closed'),
  unit('sion', 'SH AH N', 5, 'mansion', 'closed'),
  unit('ture', 'CH ER', 5, 'picture', 'r-controlled'),
  unit('ous', 'AH S', 5, 'famous', 'closed', { end: 'word' }),
];

/**
 * Pairings that are never taught. The engine uses them only to line up the spelling of
 * irregular words with their dictionary sounds (so it can still split them into
 * syllables). A word that needs one of these is never counted as decodable.
 */
export const IRREGULAR_PAIRINGS: readonly SoundPairing[] = [
  vowel('a', 'AA', 'irregular', 'father', 'single', 'other'),
  vowel('a', 'EH', 'irregular', 'any', 'single', 'short'),
  vowel('a', 'AH', 'irregular', 'what', 'single', 'short', { stress: 'stressed' }),
  vowel('o', 'W AH', 'irregular', 'one', 'single', 'other'),
  vowel('o', 'IH', 'irregular', 'women', 'single', 'short'),
  vowel('u', 'Y UH', 'irregular', 'fury', 'single', 'other'),
  vowel('u', 'Y AH', 'irregular', 'granule', 'single', 'schwa', { stress: 'unstressed' }),
  consonant('u', 'W', 'irregular', 'suite'),
  vowel('ai', 'AH', 'irregular', 'captain', 'team', 'schwa', { stress: 'unstressed' }),
  vowel('ai', 'IH', 'irregular', 'mountain', 'team', 'schwa', { stress: 'unstressed' }),
  vowel('au', 'AA', 'irregular', 'audio', 'team', 'other'),
  vowel('oa', 'AO', 'irregular', 'broad', 'team', 'other'),
  vowel('oar', 'AO R', 'irregular', 'roar', 'r-controlled', 'other'),
  vowel('our', 'UH R', 'irregular', 'tour', 'r-controlled', 'other'),
  vowel('urr', 'ER', 'irregular', 'hurry', 'r-controlled', 'other'),
  vowel('irr', 'ER', 'irregular', 'squirrel', 'r-controlled', 'other'),
  vowel('err', 'ER', 'irregular', 'interrupt', 'r-controlled', 'schwa', { stress: 'unstressed' }),
  vowel('u', 'AH W', 'irregular', 'usually', 'single', 'schwa', { stress: 'unstressed' }),
  vowel('ia', 'AY', 'irregular', 'diamond', 'team', 'long'),
  vowel('ia', 'IH', 'irregular', 'carriage', 'team', 'schwa', { stress: 'unstressed' }),
  vowel('orr', 'ER', 'irregular', 'worry', 'r-controlled', 'other'),
  vowel('arr', 'ER', 'irregular', 'arrive', 'r-controlled', 'schwa', { stress: 'unstressed' }),
  vowel('eir', 'EH R', 'irregular', 'their', 'r-controlled', 'other'),
  vowel('re', 'ER', 'irregular', 'acre', 'r-controlled', 'schwa', {
    context: { afterConsonant: true },
  }),
  vowel('le', 'AH L', 'irregular', 'tablecloth', 'consonant-le', 'schwa', {
    context: { afterConsonant: true },
  }),
  vowel('a', 'AO', 'irregular', 'water', 'single', 'other'),
  vowel('al', 'AO', 'irregular', 'walk', 'team', 'other', { context: { before: ['k'] } }),
  vowel('e', 'IH', 'irregular', 'pretty', 'single', 'short', { stress: 'stressed' }),
  consonant('e', '', 'irregular', 'some'),
  vowel('i', 'IY', 'irregular', 'pizza', 'single', 'long'),
  consonant('i', 'Y', 'irregular', 'onion'),
  vowel('o', 'AH', 'irregular', 'son', 'single', 'short', { stress: 'stressed' }),
  vowel('o', 'UW', 'irregular', 'do', 'single', 'long'),
  vowel('o', 'UH', 'irregular', 'woman', 'single', 'other'),
  vowel('u', 'UH', 'irregular', 'put', 'single', 'other'),
  vowel('u', 'IH', 'irregular', 'busy', 'single', 'short'),
  vowel('u', 'EH', 'irregular', 'bury', 'single', 'short'),
  vowel('oo', 'AH', 'irregular', 'blood', 'team', 'other'),
  vowel('ou', 'AH', 'irregular', 'touch', 'team', 'other'),
  vowel('ou', 'UW', 'irregular', 'soup', 'team', 'long'),
  vowel('ou', 'OW', 'irregular', 'soul', 'team', 'long'),
  vowel('oul', 'UH', 'irregular', 'could', 'team', 'other'),
  vowel('ough', 'AO', 'irregular', 'bought', 'team', 'other'),
  vowel('ough', 'OW', 'irregular', 'though', 'team', 'long'),
  vowel('ough', 'UW', 'irregular', 'through', 'team', 'long'),
  vowel('ough', 'AW', 'irregular', 'bough', 'team', 'other'),
  vowel('ough', 'AH F', 'irregular', 'rough', 'team', 'other'),
  vowel('ough', 'AO F', 'irregular', 'cough', 'team', 'other'),
  vowel('augh', 'AO', 'irregular', 'caught', 'team', 'other'),
  vowel('augh', 'AE F', 'irregular', 'laugh', 'team', 'other'),
  vowel('ea', 'EH', 'irregular', 'bread', 'team', 'short'),
  vowel('ea', 'EY', 'irregular', 'great', 'team', 'long'),
  vowel('ear', 'ER', 'irregular', 'earth', 'r-controlled', 'other'),
  vowel('ear', 'EH R', 'irregular', 'bear', 'r-controlled', 'other'),
  vowel('ei', 'EY', 'irregular', 'vein', 'team', 'long'),
  vowel('eo', 'IY', 'irregular', 'people', 'team', 'long'),
  vowel('ei', 'IY', 'irregular', 'receive', 'team', 'long'),
  vowel('eigh', 'EY', 'irregular', 'eight', 'team', 'long'),
  vowel('ey', 'EY', 'irregular', 'they', 'team', 'long'),
  vowel('ie', 'EH', 'irregular', 'friend', 'team', 'short'),
  vowel('ui', 'UW', 'irregular', 'fruit', 'team', 'long'),
  vowel('ui', 'IH', 'irregular', 'build', 'team', 'short'),
  vowel('oe', 'UW', 'irregular', 'shoe', 'team', 'long'),
  vowel('ai', 'EH', 'irregular', 'said', 'team', 'short'),
  vowel('ay', 'EH', 'irregular', 'says', 'team', 'short'),
  vowel('ay', 'IY', 'irregular', 'Saturday', 'team', 'schwa', { stress: 'unstressed' }),
  vowel('or', 'ER', 'irregular', 'word', 'r-controlled', 'other', { stress: 'stressed' }),
  vowel('ar', 'AO R', 'irregular', 'warm', 'r-controlled', 'other'),
  vowel('our', 'AO R', 'irregular', 'four', 'r-controlled', 'other'),
  vowel('our', 'AW ER', 'irregular', 'our', 'r-controlled', 'other'),
  vowel('our', 'AW R', 'irregular', 'hour', 'r-controlled', 'other'),
  vowel('our', 'ER', 'irregular', 'journey', 'r-controlled', 'other'),
  vowel('oor', 'AO R', 'irregular', 'door', 'r-controlled', 'other'),
  vowel('oor', 'UH R', 'irregular', 'poor', 'r-controlled', 'other'),
  vowel('are', 'AA R', 'irregular', 'are', 'r-controlled', 'other'),
  vowel('ere', 'IH R', 'irregular', 'here', 'r-controlled', 'other'),
  vowel('ere', 'IY R', 'irregular', 'mere', 'r-controlled', 'other'),
  vowel('ere', 'EH R', 'irregular', 'where', 'r-controlled', 'other'),
  vowel('ere', 'ER', 'irregular', 'were', 'r-controlled', 'other'),
  vowel('ure', 'ER', 'irregular', 'measure', 'r-controlled', 'schwa'),
  vowel('ure', 'Y UH R', 'irregular', 'pure', 'r-controlled', 'other'),
  vowel('ure', 'Y ER', 'irregular', 'failure', 'r-controlled', 'schwa'),
  vowel('eye', 'AY', 'irregular', 'eye', 'team', 'long'),
  vowel('uy', 'AY', 'irregular', 'buy', 'team', 'long'),
  vowel('eau', 'Y UW', 'irregular', 'beautiful', 'team', 'long'),
  vowel('eau', 'OW', 'irregular', 'plateau', 'team', 'long'),
  unit('tion', 'CH AH N', 'irregular', 'question', 'closed'),
  unit('ssion', 'SH AH N', 'irregular', 'mission', 'closed'),
  unit('cian', 'SH AH N', 'irregular', 'musician', 'closed'),
  consonant('ch', 'K', 'irregular', 'school'),
  consonant('c', 'SH', 'irregular', 'ocean'),
  consonant('xc', 'K S', 'irregular', 'except'),
  consonant('zz', 'T S', 'irregular', 'pizza'),
  consonant('tz', 'T S', 'irregular', 'waltz'),
  consonant('mn', 'M', 'irregular', 'autumn'),
  consonant('g', 'ZH', 'irregular', 'beige'),
  consonant('f', 'V', 'irregular', 'of'),
  consonant('ss', 'Z', 'irregular', 'dessert'),
  consonant('gi', 'JH', 'irregular', 'region'),
  consonant('di', 'JH', 'irregular', 'soldier'),
  consonant('shi', 'SH', 'irregular', 'fashion'),
  consonant('s', '', 'irregular', 'island'),
  consonant('p', '', 'irregular', 'receipt'),
  consonant('qu', 'K', 'irregular', 'conquer'),
  consonant('ch', 'SH', 'irregular', 'chef'),
  consonant('sc', 'S', 'irregular', 'science'),
  consonant('gh', 'F', 'irregular', 'enough'),
  consonant('gh', '', 'irregular', 'ghost'),
  consonant('s', 'ZH', 'irregular', 'measure'),
  consonant('s', 'SH', 'irregular', 'sugar'),
  consonant('ss', 'SH', 'irregular', 'pressure'),
  consonant('ci', 'SH', 'irregular', 'special'),
  consonant('ti', 'SH', 'irregular', 'patient'),
  consonant('wh', 'HH', 'irregular', 'who'),
  consonant('mb', 'M', 'irregular', 'lamb'),
  consonant('gn', 'N', 'irregular', 'sign'),
  consonant('gu', 'G', 'irregular', 'guess'),
  consonant('gu', 'G W', 'irregular', 'language'),
  consonant('h', '', 'irregular', 'hour'),
  consonant('w', '', 'irregular', 'two'),
  consonant('t', '', 'irregular', 'listen'),
  consonant('b', '', 'irregular', 'doubt'),
  consonant('l', '', 'irregular', 'half'),
  consonant('d', '', 'irregular', 'handsome'),
  consonant('x', 'G Z', 'irregular', 'exact'),
  consonant('x', 'K SH', 'irregular', 'anxious'),
  consonant('d', 'JH', 'irregular', 'education'),
  consonant('t', 'CH', 'irregular', 'actual'),
  consonant('que', 'K', 'irregular', 'unique'),
  consonant('c', 'CH', 'irregular', 'cello'),
  consonant('cc', 'K', 'irregular', 'soccer'),
  consonant('cc', 'K S', 'irregular', 'accept'),
  consonant('ll', 'Y', 'irregular', 'tortilla'),
];

/** Every pairing, taught and irregular, used to line up dictionary pronunciations. */
export const ALL_PAIRINGS: readonly SoundPairing[] = [...TAUGHT_PAIRINGS, ...IRREGULAR_PAIRINGS];

const upToCache = new Map<SkillId, readonly SoundPairing[]>();

/** Pairings taught in this skill and all earlier skills (the same array each call). */
export function pairingsUpTo(skill: SkillId): readonly SoundPairing[] {
  let list = upToCache.get(skill);
  if (!list) {
    list = TAUGHT_PAIRINGS.filter((p) => p.skill !== 'irregular' && p.skill <= skill);
    upToCache.set(skill, list);
  }
  return list;
}

/** Pairings first taught in exactly this skill. */
export function pairingsIntroducedIn(skill: SkillId): readonly SoundPairing[] {
  return TAUGHT_PAIRINGS.filter((p) => p.skill === skill);
}

/** Grapheme spellings taught up to this skill (split vowels written "a_e"). */
export function graphemesUpTo(skill: SkillId): ReadonlySet<string> {
  return new Set(pairingsUpTo(skill).map((p) => p.grapheme));
}

/**
 * Consonant groups that can start a syllable. These are the blends taught in skill 2
 * (plus digraph-led ones). The syllable splitter keeps them together on the right
 * (hun-dred, se-cret); groups not on the list are split (sand-wich, pump-kin).
 */
export const TAUGHT_BLENDS: readonly string[] = [
  'bl',
  'cl',
  'fl',
  'gl',
  'pl',
  'sl',
  'br',
  'cr',
  'dr',
  'fr',
  'gr',
  'pr',
  'tr',
  'sc',
  'sk',
  'sm',
  'sn',
  'sp',
  'st',
  'sw',
  'tw',
  'scr',
  'spl',
  'spr',
  'str',
  'squ',
  'thr',
  'shr',
];

export interface WordShapeRules {
  /** Most syllables a decodable word may have, or null for no limit. */
  readonly maxSyllables: number | null;
  /** Whether consonant blends (two or more consonant sounds together) are allowed. */
  readonly blends: boolean;
  /** Whether prefixes and suffixes (other than plural -s) are allowed. */
  readonly affixes: boolean;
}

export interface BktParams {
  /** P(L0): chance the skill is already known before practice. */
  readonly pInit: number;
  /** T: chance of learning the skill after each practice opportunity. */
  readonly pLearn: number;
  /** S: chance of a wrong answer although the skill is known. */
  readonly pSlip: number;
  /** G: chance of a right answer although the skill is not known. */
  readonly pGuess: number;
}

/**
 * Starting BKT values. The paper says these are starting settings tuned during testing.
 * They were chosen with the simulation in test/mastery-simulation.spec.ts.
 */
export const DEFAULT_BKT_PARAMS: BktParams = {
  pInit: 0.1,
  pLearn: 0.05,
  pSlip: 0.1,
  pGuess: 0.3,
};

export interface SkillDefinition {
  readonly id: SkillId;
  readonly levelNo: number;
  readonly orderIndex: number;
  readonly name: string;
  readonly description: string;
  readonly shape: WordShapeRules;
  readonly bkt: BktParams;
}

export const SKILLS: readonly SkillDefinition[] = [
  {
    id: 1,
    levelNo: 1,
    orderIndex: 1,
    name: 'Short vowels and simple words',
    description:
      'Single consonants and the five short vowels in one-syllable words such as cat, bed and fox.',
    shape: { maxSyllables: 1, blends: false, affixes: false },
    bkt: DEFAULT_BKT_PARAMS,
  },
  {
    id: 2,
    levelNo: 2,
    orderIndex: 2,
    name: 'Blends and digraphs',
    description:
      'Consonant blends (st, bl, str) and digraphs (sh, ch, th, ck, ng) in one-syllable words.',
    shape: { maxSyllables: 1, blends: true, affixes: false },
    bkt: DEFAULT_BKT_PARAMS,
  },
  {
    id: 3,
    levelNo: 3,
    orderIndex: 3,
    name: 'Silent-e and syllable types',
    description:
      'Silent-e words (make, bike), open syllables (go, ti-ger), y as a vowel, consonant-le and two-syllable words.',
    shape: { maxSyllables: 2, blends: true, affixes: false },
    bkt: DEFAULT_BKT_PARAMS,
  },
  {
    id: 4,
    levelNo: 4,
    orderIndex: 4,
    name: 'Vowel teams and r-controlled vowels',
    description:
      'Vowel teams (ai, ee, oa, igh, ou, oi) and r-controlled vowels (ar, or, er, ir, ur).',
    shape: { maxSyllables: 2, blends: true, affixes: false },
    bkt: DEFAULT_BKT_PARAMS,
  },
  {
    id: 5,
    levelNo: 5,
    orderIndex: 5,
    name: 'Multisyllable words with prefixes and suffixes',
    description:
      'Longer words built with prefixes (un-, re-, dis-) and suffixes (-ing, -ed, -ful, -tion).',
    shape: { maxSyllables: null, blends: true, affixes: true },
    bkt: DEFAULT_BKT_PARAMS,
  },
];

export function getSkill(id: SkillId): SkillDefinition {
  return SKILLS[id - 1] as SkillDefinition;
}
