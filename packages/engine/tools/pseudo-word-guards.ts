/**
 * Guards for pseudo-words: not a real word, not sounding like a real word, not offensive.
 * Used by scripts/build-seed.ts with the FULL CMU dictionary and by the tests with the
 * bundled subset.
 *
 * The blocked list is deliberately small and kept out of the app (tools/ is not shipped).
 * It catches the obvious cases; the evaluator's review is the real safeguard.
 */
import { basePhoneme } from '../src/phonemes';
import type { PseudoWordGuards } from './seed-builder';

/** Lowercase blocked words: profanity and slurs a pseudo-word must not contain or sound like. */
export const BLOCKED_WORDS: readonly string[] = [
  'arse',
  'ass',
  'bitch',
  'butt',
  'cock',
  'crap',
  'cum',
  'cunt',
  'damn',
  'dick',
  'dyke',
  'fag',
  'fuck',
  'gay',
  'hell',
  'homo',
  'jap',
  'kike',
  'nazi',
  'nig',
  'nigga',
  'nigger',
  'piss',
  'poo',
  'poop',
  'porn',
  'pube',
  'rape',
  'sex',
  'shit',
  'slut',
  'spic',
  'suck',
  'tit',
  'turd',
  'twat',
  'wank',
  'whore',
];

/** Sounds without stress digits, joined: "T IH1 B" -> "T IH B". */
export function soundKey(pronunciation: readonly string[]): string {
  return pronunciation.map(basePhoneme).join(' ');
}

/**
 * Builds the guards from a source of real words: `entries` lists every real word with its
 * pronunciations. Blocked words are matched by spelling (substring) and by sound (the
 * pseudo-word's sounds contain the blocked word's sounds).
 */
export function createPseudoWordGuards(
  entries: Iterable<readonly [string, readonly (readonly string[])[]]>,
): PseudoWordGuards {
  const words = new Set<string>();
  const bySound = new Map<string, string>();
  const blocked = new Set(BLOCKED_WORDS);
  const blockedSounds: { word: string; sound: string }[] = [];
  for (const [word, pronunciations] of entries) {
    words.add(word);
    for (const pronunciation of pronunciations) {
      const key = soundKey(pronunciation);
      if (!bySound.has(key)) bySound.set(key, word);
      if (blocked.has(word)) blockedSounds.push({ word, sound: key });
    }
  }
  return {
    isRealWord: (word) => words.has(word),
    soundsLike: (pronunciation) => bySound.get(soundKey(pronunciation)) ?? null,
    offensive: (word, pronunciation) => {
      const spelled = BLOCKED_WORDS.find((b) => word.includes(b));
      if (spelled !== undefined) return spelled;
      const sound = ` ${soundKey(pronunciation)} `;
      const heard = blockedSounds.find((b) => sound.includes(` ${b.sound} `));
      return heard ? heard.word : null;
    },
  };
}
