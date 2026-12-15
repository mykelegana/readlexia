import {
  SKILLS,
  WORD_BANK_V1,
  bktUpdate,
  checkPassage,
  splitWord,
  syllableTypes,
  type SkillId,
} from '@readlexia/engine';

/**
 * A small, honest proof that the shared engine runs inside the app (on Hermes, on the phone).
 * It is shown only in debug builds, in Settings, under "Engine check".
 */
export interface EngineCheckResult {
  readonly skillCount: number;
  readonly bankVersion: number;
  readonly bankItems: number;
  readonly split: {
    readonly word: string;
    readonly syllables: readonly string[];
    readonly types: readonly string[];
  };
  readonly bkt: { readonly before: number; readonly after: number };
  readonly passages: readonly {
    readonly text: string;
    readonly skillId: SkillId;
    readonly decodable: boolean;
    readonly failed: readonly string[];
  }[];
}

const SAMPLE_WORD = 'Wednesday';
const GOOD_PASSAGE = 'Sam had a red hat. The cat sat on it.';
const BAD_PASSAGE = 'The green bird sat in a tree.';

export function runEngineCheck(): EngineCheckResult {
  const skill = SKILLS[0];
  if (skill === undefined) throw new Error('The engine has no skills');
  const split = splitWord(SAMPLE_WORD);
  // Words from the exceptions list are not analysed, so they have no syllable types.
  const types = syllableTypes(SAMPLE_WORD).flatMap((s) => (s.type === null ? [] : [s.type]));
  const first = skill.bkt.pInit;
  const after = bktUpdate(first, true, skill.bkt);
  const passages = [GOOD_PASSAGE, BAD_PASSAGE].map((text) => {
    const check = checkPassage(text, 1);
    return {
      text,
      skillId: check.skillId,
      decodable: check.decodable,
      failed: check.failures.map((f) => f.word),
    };
  });
  return {
    skillCount: SKILLS.length,
    bankVersion: WORD_BANK_V1.contentVersion,
    bankItems: WORD_BANK_V1.items.length,
    split: { word: split.word, syllables: split.syllables, types },
    bkt: { before: first, after },
    passages,
  };
}
