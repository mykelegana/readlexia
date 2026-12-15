import { WORD_BANK_V1, type WordBank } from '@readlexia/engine';

import { newId } from '../db/ids';
import { MIGRATIONS } from '../db/migrations';
import { migrate } from '../db/migrator';
import { ensureMasteryRows, seedContent } from '../db/repositories/content';
import { isOnboardingDone } from '../db/repositories/meta';
import { loadSettings } from '../db/repositories/settings';
import type { SqlDatabase } from '../db/sql';
import type { ReadingSettings } from '../settings/model';

export interface BootResult {
  readonly settings: ReadingSettings;
  readonly onboardingDone: boolean;
}

export interface BootOptions {
  /** True only in debug builds: pending (not yet evaluator-approved) content may be used. */
  readonly includePending: boolean;
  readonly bank?: WordBank;
  readonly now?: () => Date;
}

/** Everything that must happen before the first screen: migrate, seed content, load settings. */
export async function bootstrap(db: SqlDatabase, options: BootOptions): Promise<BootResult> {
  const now = options.now ?? ((): Date => new Date());
  await migrate(db, MIGRATIONS, now);
  await seedContent(db, options.bank ?? WORD_BANK_V1, {
    includePending: options.includePending,
    now,
  });
  await ensureMasteryRows(db, () => newId(), now);
  const settings = await loadSettings(db, now);
  const onboardingDone = await isOnboardingDone(db);
  return { settings, onboardingDone };
}
