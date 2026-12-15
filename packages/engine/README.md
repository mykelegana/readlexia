# @readlexia/engine

The phonics engine shared by the Android app and the backend. It is pure TypeScript:
no React, no Node APIs, no browser APIs. The compiler (`lib: ES2020`, no `types`) and the
lint rules both block such APIs in `src/`. Nothing calls an outside service.

[docs/engine-explained.md](../../docs/engine-explained.md) explains each algorithm in
plain language, with worked examples.

**Status.**

- **Built and tested:** everything listed below.
- **Not used yet:** the mobile app does not exist, and the backend does not import the engine.
- **Pending review:** every skill, letter pattern and word is a draft, pending the
  evaluator (Safeguard 4).

## What is in `src/`

| Module                                                                   | What it does                                                                                                               |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `skills.ts`                                                              | The five skills in order, the letter-sound pairs each one teaches, word-shape rules and starting BKT values                |
| `phonemes.ts`                                                            | ARPAbet phoneme inventory and IPA output                                                                                   |
| `dictionary.ts`, `data/cmudict-subset.ts`                                | Bundled CMU Pronouncing Dictionary subset (34,824 words, licence in the file)                                              |
| `graphemes.ts`                                                           | Grapheme parser (longest match first, taught graphemes only) and the aligner that lines spelling up with dictionary sounds |
| `morphology.ts`                                                          | Prefixes, suffixes and compound words, accepted only when the sounds add up                                                |
| `syllables.ts`                                                           | Syllable splitter (exceptions table, then rules), tokenizer that keeps capitals and punctuation                            |
| `syllable-types.ts`                                                      | One syllable type per syllable                                                                                             |
| `bkt.ts`, `mastery.ts`                                                   | Bayesian Knowledge Tracing and the mastery rule (P(L) ≥ 0.95 plus 4 of 5 pseudo-words)                                     |
| `review.ts`                                                              | Spaced repetition (1, 3, 7, 14, 30 days)                                                                                   |
| `next-step.ts`                                                           | Continue check, review, mastery check, move on, slow down or practise                                                      |
| `decodability.ts`                                                        | Passage checker for AI-made passages (spelling, sound and word-shape checks, high-frequency lists)                         |
| `word-bank.ts`, `data/word-bank-v1.ts`                                   | Word bank model, validation, version choice, the Safeguard 4 filter, and the bundled draft bank (704 items, all pending)   |
| `data/high-frequency.ts`, `data/names.ts`, `data/syllable-exceptions.ts` | Draft lists, pending review                                                                                                |

`tools/` holds pure build helpers (dictionary subset, seed bank, golden syllable list,
pseudo-word guards, review checklist). `scripts/` holds the Node entry points that read
and write files. Neither is shipped in the app.

## Commands (from the repo root, add `-w packages/engine`)

| Command                                                                                                               | What it does                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `npm test`                                                                                                            | All engine tests with coverage (fails below 100%)                                                            |
| `npm run type-check`                                                                                                  | Strict type check of `src/` (no DOM or Node types) and of tests and tools                                    |
| `npm run lint`                                                                                                        | ESLint                                                                                                       |
| `npm run build`                                                                                                       | Compiles to `dist/` (CommonJS and `.d.ts`)                                                                   |
| `npm run export-review`                                                                                               | Regenerates `docs/evaluator-review/`                                                                         |
| `npm run build-dictionary -- --cmu <cmudict.dict> --licence <LICENSE> --list <3esl.txt> --commit <sha> --date <date>` | Regenerates the dictionary subset                                                                            |
| `npm run build-seed -- --cmu <cmudict.dict>`                                                                          | Regenerates the word bank from `tools/seed-source.ts`, checking pseudo-words against the full CMU dictionary |

The last two need files that are not in the repo:

- `cmudict.dict` and `LICENSE` from <https://github.com/cmusphinx/cmudict>; the bundled
  subset uses commit `0f8072f814306c5ee4fbf992ed853601b12c01f9`.
- `American/3esl.txt` from 12dicts 6.0.2 (<http://wordlist.aspell.net/12dicts/>).

## Licences of bundled data

- **CMU Pronouncing Dictionary:** BSD-style licence. The full notice is at the top of
  `src/data/cmudict-subset.ts`, and the app must show it on its licences screen.
- **12dicts word list:** public domain, by Alan Beale. It was used only to choose which
  words to keep.
