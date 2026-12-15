import { textColumn, type SqlExecutor } from '../sql';

/** Small key/value facts about the app on this phone (for example "onboarding done"). */
export const META_KEYS = {
  onboardingDone: 'onboarding_done',
  seededContent: 'seeded_content',
} as const;

export async function getMeta(db: SqlExecutor, key: string): Promise<string | null> {
  const rows = await db.all('SELECT value FROM app_meta WHERE key = ?', [key]);
  const row = rows[0];
  return row === undefined ? null : textColumn(row, 'value');
}

export async function setMeta(
  db: SqlExecutor,
  key: string,
  value: string,
  now: () => Date = () => new Date(),
): Promise<void> {
  await db.run(
    'INSERT INTO app_meta (key, value, updated_at) VALUES (?, ?, ?) ' +
      'ON CONFLICT (key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at',
    [key, value, now().toISOString()],
  );
}

export async function isOnboardingDone(db: SqlExecutor): Promise<boolean> {
  return (await getMeta(db, META_KEYS.onboardingDone)) === 'true';
}

export async function markOnboardingDone(db: SqlExecutor, now?: () => Date): Promise<void> {
  await setMeta(db, META_KEYS.onboardingDone, 'true', now);
}
