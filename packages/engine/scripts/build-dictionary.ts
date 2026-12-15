/**
 * Regenerates src/data/cmudict-subset.ts.
 *
 * Usage (from packages/engine):
 *   npm run build-dictionary -- --cmu <cmudict.dict> --licence <LICENSE> --list <3esl.txt>
 *     --commit <cmudict commit sha> --date <commit date> [--report <report.json>]
 *
 * cmudict.dict and LICENSE: https://github.com/cmusphinx/cmudict
 * 3esl.txt: 12dicts 6.0.2 (American/3esl.txt), http://wordlist.aspell.net/12dicts/
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import {
  parseCmuText,
  readWordList,
  renderSubsetModule,
  selectSubset,
} from '../tools/dictionary-builder';
import { extraDictionaryWords } from '../tools/extra-words';

function argument(name: string): string {
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  if (value === undefined) throw new Error(`Missing --${name}`);
  return value;
}

const cmu = parseCmuText(readFileSync(argument('cmu'), 'utf8'));
const commonWords = readWordList(readFileSync(argument('list'), 'latin1'));
const result = selectSubset(cmu, commonWords, extraDictionaryWords());
const output = renderSubsetModule(result.entries, {
  cmudictCommit: argument('commit'),
  cmudictDate: argument('date'),
  cmudictLicence: readFileSync(argument('licence'), 'utf8'),
  wordListName: '3esl',
});
const target = join(__dirname, '..', 'src', 'data', 'cmudict-subset.ts');
writeFileSync(target, output, 'utf8');

const reportIndex = process.argv.indexOf('--report');
if (reportIndex >= 0) {
  writeFileSync(
    argument('report'),
    JSON.stringify({ unaligned: result.unaligned, missingExtras: result.missingExtras }, null, 2),
  );
}
console.log(
  `Wrote ${target}: ${result.entries.size} words, ${output.length} characters; ` +
    `${result.unaligned.length} candidates could not be lined up; ` +
    `${result.missingExtras.length} extra words are not in CMU.`,
);
