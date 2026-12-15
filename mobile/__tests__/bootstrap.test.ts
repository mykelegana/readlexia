import { WORD_BANK_V1, type WordBank } from '@readlexia/engine';

import { loadSkillPath } from '../src/db/repositories/content';
import { isOnboardingDone, markOnboardingDone } from '../src/db/repositories/meta';
import { loadSettings, saveSettings } from '../src/db/repositories/settings';
import { DEFAULT_SETTINGS } from '../src/settings/model';
import { bootstrap } from '../src/state/bootstrap';
import { openMemoryDatabase } from './helpers/nodeSqlite';

const NOW = (): Date => new Date('2026-01-01T00:00:00.000Z');

async function count(db: ReturnType<typeof openMemoryDatabase>, table: string): Promise<number> {
  const rows = await db.all(`SELECT COUNT(*) AS n FROM ${table}`);
  return Number(rows[0]?.n);
}

describe('bootstrap', () => {
  it('first launch: settings are the defaults and onboarding is not done', async () => {
    const db = openMemoryDatabase();
    const boot = await bootstrap(db, { includePending: true, now: NOW });
    expect(boot.settings).toEqual(DEFAULT_SETTINGS);
    expect(boot.onboardingDone).toBe(false);
  });

  it('remembers that onboarding is done', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    await markOnboardingDone(db, NOW);
    expect(await isOnboardingDone(db)).toBe(true);
    expect((await bootstrap(db, { includePending: true, now: NOW })).onboardingDone).toBe(true);
  });

  it('is safe to run twice: no duplicate settings, mastery or words', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    const words = await count(db, 'word_bank_items');
    await bootstrap(db, { includePending: true, now: NOW });
    expect(await count(db, 'reading_settings')).toBe(1);
    expect(await count(db, 'skill_mastery')).toBe(5);
    expect(await count(db, 'word_bank_items')).toBe(words);
  });

  it('Safeguard 4: a release build copies no pending words or skills', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: false, now: NOW });
    expect(await count(db, 'word_bank_items')).toBe(0);
    expect(await loadSkillPath(db, false)).toEqual([]);
  });

  it('a debug build copies pending words and shows the skill path in order', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    expect(await count(db, 'word_bank_items')).toBe(WORD_BANK_V1.items.length);
    const path = await loadSkillPath(db, true);
    expect(path.map((p) => p.skillId)).toEqual([1, 2, 3, 4, 5]);
    expect(path.map((p) => p.status)).toEqual([
      'practicing',
      'locked',
      'locked',
      'locked',
      'locked',
    ]);
  });

  it('approved words reach a release build', async () => {
    const approved: WordBank = {
      ...WORD_BANK_V1,
      items: WORD_BANK_V1.items
        .slice(0, 3)
        .map((i) => ({ ...i, reviewStatus: 'approved' as const })),
    };
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: false, bank: approved, now: NOW });
    expect(await count(db, 'word_bank_items')).toBe(3);
  });

  it('a newer content version updates stored words', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    const first = WORD_BANK_V1.items[0];
    if (first === undefined) throw new Error('no items');
    const newer: WordBank = {
      ...WORD_BANK_V1,
      contentVersion: 2,
      items: [{ ...first, contentVersion: 2, reviewStatus: 'approved' as const }],
    };
    await bootstrap(db, { includePending: true, bank: newer, now: NOW });
    const rows = await db.all(
      'SELECT review_status, content_version FROM word_bank_items WHERE item_key = ?',
      [first.key],
    );
    expect(rows[0]).toEqual({ review_status: 'approved', content_version: 2 });
  });
});

describe('settings storage', () => {
  it('saves and reloads every field, including word spacing', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    const changed = {
      ...DEFAULT_SETTINGS,
      fontFamily: 'opendyslexic' as const,
      fontSize: 30,
      wordSpacing: 0.6,
      backgroundTheme: 'beige' as const,
      rulerMode: 'line' as const,
      ttsRate: 0.8,
      showSyllables: false,
    };
    await saveSettings(db, changed, NOW);
    expect(await loadSettings(db, NOW)).toEqual(changed);
    expect(await count(db, 'reading_settings')).toBe(1);
  });

  it('a damaged row falls back to defaults instead of crashing', async () => {
    const db = openMemoryDatabase();
    await bootstrap(db, { includePending: true, now: NOW });
    await db.run("UPDATE reading_settings SET font_family = 'comic', font_size = 9999");
    const s = await loadSettings(db, NOW);
    expect(s.fontFamily).toBe(DEFAULT_SETTINGS.fontFamily);
    expect(s.fontSize).toBeLessThanOrEqual(40);
  });
});
