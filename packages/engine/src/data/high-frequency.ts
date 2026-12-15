/**
 * High-frequency words per level: common words a learner at that level needs but cannot
 * decode yet with the taught patterns (the, said, was). A word on the list of the
 * current level or an earlier level passes the decodability check.
 * DRAFT, pending evaluator review (Safeguard 4).
 */
import type { SkillId } from '../skills';

export const HIGH_FREQUENCY_WORDS: Readonly<Record<SkillId, readonly string[]>> = {
  1: [
    'a',
    'and',
    'be',
    'by',
    'do',
    'for',
    'from',
    'go',
    'he',
    'i',
    'look',
    'me',
    'my',
    'no',
    'of',
    'one',
    'put',
    'said',
    'she',
    'so',
    'the',
    'they',
    'to',
    'two',
    'was',
    'we',
    'what',
    'who',
    'you',
  ],
  2: [
    'again',
    'any',
    'are',
    'come',
    'could',
    'does',
    'done',
    'give',
    'have',
    'here',
    'live',
    'love',
    'many',
    'once',
    'only',
    'other',
    'some',
    'there',
    'want',
    'were',
    'where',
    'would',
    'should',
    'your',
  ],
  3: [
    'because',
    'busy',
    'early',
    'enough',
    'eye',
    'friend',
    'laugh',
    'learn',
    'mother',
    'people',
    'pretty',
    'school',
    'sure',
    'water',
    'work',
    'world',
  ],
  4: [
    'already',
    'bread',
    'break',
    'country',
    'door',
    'eight',
    'four',
    'great',
    'head',
    'heart',
    'ready',
    'thought',
    'through',
    'touch',
    'young',
  ],
  5: [
    'answer',
    'beautiful',
    'favorite',
    'island',
    'machine',
    'measure',
    'ocean',
    'special',
    'treasure',
    'wednesday',
  ],
};

/** Every high-frequency word allowed at this level (this level and all earlier ones). */
export function highFrequencyUpTo(skill: SkillId): ReadonlySet<string> {
  const words = new Set<string>();
  for (let level = 1; level <= skill; level += 1) {
    for (const word of HIGH_FREQUENCY_WORDS[level as SkillId]) words.add(word);
  }
  return words;
}
