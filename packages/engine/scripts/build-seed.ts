/**
 * Regenerates src/data/word-bank-v1.ts from tools/seed-source.ts.
 *
 * Usage (from packages/engine):
 *   npm run build-seed -- --cmu <full cmudict.dict>
 *
 * The full CMU dictionary (not only the bundled subset) is used to make sure no
 * pseudo-word is a real word or sounds like one. Rejected entries are printed; remove or
 * replace them in tools/seed-source.ts and run again until nothing is rejected.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { bundledDictionary } from '../src/data/default-dictionary';
import { parseCmuText } from '../tools/dictionary-builder';
import { createPseudoWordGuards } from '../tools/pseudo-word-guards';
import { buildSeedBank, renderWordBankModule } from '../tools/seed-builder';
import { SEED_SOURCE } from '../tools/seed-source';

const index = process.argv.indexOf('--cmu');
const cmuPath = index >= 0 ? process.argv[index + 1] : undefined;
if (cmuPath === undefined) throw new Error('Missing --cmu <path to cmudict.dict>');

const fullCmu = parseCmuText(readFileSync(cmuPath, 'utf8'));
const guards = createPseudoWordGuards(fullCmu.entries());
const { bank, rejected } = buildSeedBank(SEED_SOURCE, bundledDictionary(), guards);

for (const r of rejected)
  console.log(`REJECTED skill ${r.skillId} ${r.kind} "${r.word}": ${r.reason}`);
const target = join(__dirname, '..', 'src', 'data', 'word-bank-v1.ts');
writeFileSync(target, renderWordBankModule(bank), 'utf8');
const counts = [1, 2, 3, 4, 5].map((skill) => {
  const ofSkill = bank.items.filter((item) => item.skillId === skill);
  const count = (kind: string): number => ofSkill.filter((item) => item.kind === kind).length;
  return `skill ${skill}: ${count('real')} real, ${count('pseudo')} pseudo, ${count('high-frequency')} high-frequency`;
});
console.log(
  `Wrote ${target}: ${bank.items.length} items, ${rejected.length} rejected.\n${counts.join('\n')}`,
);
