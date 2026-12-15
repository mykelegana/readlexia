import { createDictionary, type PronunciationDictionary } from '../dictionary';
import { CMUDICT_SUBSET } from './cmudict-subset';

let bundled: PronunciationDictionary | undefined;

/** The bundled CMU subset, parsed on first use. */
export function bundledDictionary(): PronunciationDictionary {
  bundled ??= createDictionary(CMUDICT_SUBSET);
  return bundled;
}
