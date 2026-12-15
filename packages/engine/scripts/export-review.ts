/**
 * Writes the evaluator's review checklist to docs/evaluator-review/.
 *
 * Usage (from packages/engine): npm run export-review
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { WORD_BANK_V1 } from '../src/data/word-bank-v1';
import { renderReviewFiles } from '../tools/review-export';

const target = join(__dirname, '..', '..', '..', 'docs', 'evaluator-review');
mkdirSync(target, { recursive: true });
for (const file of renderReviewFiles(WORD_BANK_V1)) {
  writeFileSync(join(target, file.name), file.content, 'utf8');
  console.log(`Wrote ${join(target, file.name)}`);
}
