/**
 * First names that are decodable at each level, so AI passages can use characters.
 * The checker treats them as ordinary words (they are in the bundled dictionary).
 * DRAFT, pending evaluator review.
 */
import type { SkillId } from '../skills';

export const DECODABLE_NAMES: Readonly<Record<SkillId, readonly string[]>> = {
  1: [
    'ben',
    'bob',
    'dan',
    'jan',
    'jen',
    'jim',
    'ken',
    'kim',
    'max',
    'meg',
    'nat',
    'pam',
    'pat',
    'sam',
    'ted',
    'tim',
    'tom',
  ],
  2: ['beth', 'chad', 'chip', 'glen', 'josh', 'nick', 'seth', 'trish'],
  3: ['dave', 'gabe', 'jake', 'jane', 'kate', 'luke', 'mike', 'pete', 'rose', 'tony'],
  4: ['bart', 'dean', 'joan', 'mark', 'ray', 'troy'],
  5: ['amanda', 'jackson', 'samantha'],
};
