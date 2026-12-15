# Readlexia

Readlexia: An AI-Driven Personalized Reading and Structured Phonics Practice Platform
for Individuals with Dyslexia.

This is a BSIT capstone project at Cavite State University - Imus Campus, by
John Michael C. Nanos, Justin Mykel C. Egana and Stanly Andrei B. Amoyo.

Readlexia is being rebuilt as an **Android app** (React Native + TypeScript), with an
optional NestJS + MySQL backend for accounts, sync and the AI features. The planned
features are listed in [CLAUDE.md](CLAUDE.md) and come from the approved capstone paper.

## Current status

The rebuild has only just started. Right now:

- **`mobile/`** has no app code. It only holds a placeholder `package.json`.
- **`packages/engine/`** has no code. It is a placeholder for the shared phonics logic.
- **`backend/`** is still the old web version's API (users, documents, exercises,
  admin, notifications). It will be cleaned up and changed to match the paper's
  data model in a later phase. It still uses `synchronize: true` and has known
  security issues. Do not deploy it. See [docs/AUDIT_REPORT.md](docs/AUDIT_REPORT.md).
- The old web version (React + Vite frontend and the backend as it was) is preserved
  in the git tag **`web-v1-final`**: `git checkout web-v1-final`.

## Folder layout

```
Readlexia/
├── backend/            NestJS + TypeORM + MySQL API (old web API, pending cleanup)
├── mobile/             React Native Android app (not created yet)
├── packages/
│   └── engine/         Shared pure-TypeScript logic (not started yet)
├── assets/
│   └── fonts/          Font files and their SIL OFL licences (see its README)
├── docs/               Audit report; the capstone paper is kept locally, not committed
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

At the moment only `backend/` has these scripts. The backend does **not** pass yet:
the configs are strict, and the old code fails lint and type-check. Fixing that is
part of the backend-cleanup phase.

## Running the backend

1. Create an empty MySQL database.
2. Copy `backend/.env.example` to `backend/.env` and fill it in. The variables are
   `NODE_ENV`, `PORT`, `DB_HOST`, `DB_PORT`, `DB_USERNAME`, `DB_PASSWORD`,
   `DB_DATABASE`, `JWT_SECRET` and `FRONTEND_URL`.
3. Start it in watch mode:

   ```bash
   npm run start:dev -w backend
   ```

The old backend creates and alters tables on startup (`synchronize: true`). Point it
only at a throwaway database.

Other backend commands: `npm run build -w backend`, `npm run test:e2e -w backend`.
The e2e tests need a running MySQL database.

## Running the Android app

Not available yet. `mobile/` will be created in a later phase.

## Fonts

The font files in `assets/fonts/` are under the SIL Open Font License. Each licence
file sits next to its fonts. See [assets/fonts/README.md](assets/fonts/README.md) for
which files can be used on Android.
