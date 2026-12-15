/**
 * Words the bundled dictionary must contain even when they are not on the common-word
 * list: golden-list words, high-frequency words, seed words and decodable first names.
 */
import { DECODABLE_NAMES } from '../src/data/names';
import { HIGH_FREQUENCY_WORDS } from '../src/data/high-frequency';
import { SKILL_IDS } from '../src/skills';
import { GOLDEN_SYLLABLES } from './golden-syllables';
import { SEED_SOURCE } from './seed-source';

export function extraDictionaryWords(): string[] {
  const words = new Set<string>();
  for (const entry of GOLDEN_SYLLABLES) words.add(entry.split.replace(/-/g, '').toLowerCase());
  for (const skill of SKILL_IDS) {
    for (const word of HIGH_FREQUENCY_WORDS[skill]) words.add(word);
    for (const word of SEED_SOURCE[skill].real) words.add(word);
    for (const name of DECODABLE_NAMES[skill]) words.add(name);
  }
  return [...words].sort();
}
