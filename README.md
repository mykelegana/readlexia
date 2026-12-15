# Readlexia

Readlexia: An AI-Driven Personalized Reading and Structured Phonics Practice Platform
for Individuals with Dyslexia.

This is a BSIT capstone project at Cavite State University - Imus Campus, by
John Michael C. Nanos, Justin Mykel C. Egana and Stanly Andrei B. Amoyo.

Readlexia is being rebuilt as an **Android app** (React Native + TypeScript), with an
optional NestJS + MySQL backend for accounts, sync and the AI features. The planned
features come from the approved capstone paper. The team keeps its working notes (the
project rules, the audit of the old version and the log of differences from the paper)
as local files that are not committed.

## Current status

Phase 3 of the rebuild is done. Right now:

- **`mobile/`** has no app code. It only holds a placeholder `package.json`.
- **`packages/engine/`** has the shared phonics logic, with unit tests. Nothing uses it
  yet: no app screen calls it, and the backend does not import it. It contains the five
  skills, the grapheme parser, the syllable splitter, syllable types, Bayesian Knowledge
  Tracing, spaced repetition, next-step rules, the decodability checker and the draft
  word bank. See [packages/engine/README.md](packages/engine/README.md) and
  [docs/engine-explained.md](docs/engine-explained.md).
- **The word bank is a draft.** Every item is pending review by the evaluator. Her
  checklist is in [docs/evaluator-review/](docs/evaluator-review/README.md).
- **`backend/`** has accounts and security only:
  - sign-up, login, refresh tokens and password reset by emailed code;
  - `/me`, roles, and feedback;
  - the database tables of the ERD, created by a TypeORM migration.

  There are no sync, content or AI endpoints yet. The tables for them exist but are
  empty and unused.

- The old web version (React + Vite frontend and the backend as it was) is preserved
  in the git tag **`web-v1-final`**: `git checkout web-v1-final`.

## Folder layout

```
Readlexia/
├── backend/            NestJS + TypeORM + MySQL API
├── mobile/             React Native Android app (not created yet)
├── packages/
│   └── engine/         Shared pure-TypeScript phonics engine (see its README)
├── assets/
│   └── fonts/          Font files and their SIL OFL licences (see its README)
├── docs/               Engine explainer and the evaluator's review checklist
│                       (the paper and the team's working notes stay local)
├── eslint.config.mjs   ESLint config for all workspaces
├── tsconfig.base.json  Strict TypeScript settings for the new packages
└── package.json        npm workspaces root and shared scripts
```

## Prerequisites

- Node.js 20 or newer, and npm (the repo uses npm workspaces)
- MySQL 8.0, only for running the backend

## Install

From the repository root (this installs every workspace):

```bash
npm install
```

## Scripts (from the root)

| Command                | What it does                                     |
| ---------------------- | ------------------------------------------------ |
| `npm run lint`         | ESLint in every workspace that has a lint script |
| `npm run type-check`   | `tsc --noEmit` in every workspace                |
| `npm test`             | Unit tests (Jest) in every workspace             |
| `npm run format:check` | Prettier check over the repo                     |
| `npm run format`       | Prettier write over the repo                     |

`backend/` and `packages/engine/` have these scripts. `npm test` runs the backend unit
tests (no database needed) and the engine tests (with a 100% coverage requirement).

## Running the backend

1. Create a new, empty MySQL 8 database. Don't reuse a database made by the old web version.
2. Copy `backend/.env.example` to `backend/.env` and fill it in. The file explains
   each variable. The API refuses to start if a required value is missing.
3. Create the tables. Schema changes only ever go through migrations:

   ```bash
   npm run migration:run -w backend
   ```

4. Start the API in watch mode:

   ```bash
   npm run start:dev -w backend
   ```

### Backend commands

| Command (add `-w backend`)                                        | What it does                                           |
| ----------------------------------------------------------------- | ------------------------------------------------------ |
| `npm run test`                                                    | Unit tests, no database needed                         |
| `npm run test:e2e`                                                | End-to-end tests on a real MySQL database (see below)  |
| `npm run migration:run` / `migration:revert`                      | Apply or undo migrations (uses `backend/.env`)         |
| `npm run migration:generate -- src/database/migrations/Name`      | Generate a migration from entity changes               |
| `npm run migration:run:prod`                                      | Apply migrations from the compiled build (deployments) |
| `npm run create-staff -- --email <email> --role evaluator\|admin` | Create a staff account or give an account a staff role |

**Staff accounts.** `create-staff` is the only way to make evaluator or admin
accounts; sign-up always creates a normal user. For a new account it prints a
temporary password once.

**End-to-end tests.** They drop and recreate the database named by
`TEST_DB_DATABASE` (default `readlexia_test`, and it must end in `_test`), then run
the migrations. Set `TEST_DB_HOST`, `TEST_DB_PORT`, `TEST_DB_USERNAME` and
`TEST_DB_PASSWORD` if your MySQL is not `root@127.0.0.1:3306` with no password.

## Running the Android app

Not available yet. `mobile/` will be created in a later phase.

## Fonts

The font files in `assets/fonts/` are under the SIL Open Font License. Each licence
file sits next to its fonts. See [assets/fonts/README.md](assets/fonts/README.md) for
which files can be used on Android.
