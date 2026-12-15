# @readlexia/engine

**Status: not started.** This folder only holds the workspace entry so the repo layout is
in place. There is no source code yet.

Planned contents (see `CLAUDE.md`, "Core algorithms"): a shared, pure-TypeScript package
(no React, no Node APIs) used by both `mobile/` and `backend/`:

- phonics skills (five ordered levels) and the word bank
- grapheme parser and our own rule-based syllable splitter (with a golden word list)
- Bayesian Knowledge Tracing, spaced repetition and next-step rules
- decodability checker for AI-written passages

Everything here must be fully unit tested.
