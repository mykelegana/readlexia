/**
 * @readlexia/engine: the phonics engine shared by the Android app and the backend.
 * Pure TypeScript: no React, no Node or browser APIs.
 */
export * from './phonemes';
export * from './skills';
export * from './graphemes';
export * from './dictionary';
export * from './morphology';
export * from './syllables';
export * from './syllable-types';
export * from './bkt';
export * from './mastery';
export * from './review';
export * from './next-step';
export * from './decodability';
export * from './word-bank';
export { bundledDictionary } from './data/default-dictionary';
export { CMUDICT_SUBSET_INFO } from './data/cmudict-subset';
export { HIGH_FREQUENCY_WORDS, highFrequencyUpTo } from './data/high-frequency';
export { DECODABLE_NAMES } from './data/names';
export { WORD_BANK_V1 } from './data/word-bank-v1';
export { SYLLABLE_EXCEPTIONS } from './data/syllable-exceptions';
