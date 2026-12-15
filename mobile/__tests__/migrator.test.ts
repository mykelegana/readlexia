import { MIGRATIONS } from '../src/db/migrations';
import { migrate, validateMigrations } from '../src/db/migrator';
import { openMemoryDatabase } from './helpers/nodeSqlite';

const TABLES = [
  'app_meta',
  'skills',
  'word_bank_items',
  'reading_settings',
  'exercise_attempts',
  'skill_mastery',
  'review_items',
  'generated_passages',
  'feedback',
];

describe('migrations', () => {
  it('create every ERD table', async () => {
    const db = openMemoryDatabase();
    const result = await migrate(db, MIGRATIONS);
    expect(result.version).toBe(MIGRATIONS.length);
    const rows = await db.all("SELECT name FROM sqlite_master WHERE type = 'table'");
    const names = rows.map((r) => r.name);
    for (const table of TABLES) expect(names).toContain(table);
  });

  it('are idempotent: a second run applies nothing', async () => {
    const db = openMemoryDatabase();
    await migrate(db, MIGRATIONS);
    expect((await migrate(db, MIGRATIONS)).applied).toEqual([]);
  });

  it('refuse a database written by a newer app', async () => {
    const db = openMemoryDatabase();
    await migrate(db, MIGRATIONS);
    await db.run(
      "INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, 'future', 'x')",
      [MIGRATIONS.length + 1],
    );
    await expect(migrate(db, MIGRATIONS)).rejects.toThrow('newer version');
  });

  it('refuse a history that does not match', async () => {
    const db = openMemoryDatabase();
    await migrate(db, MIGRATIONS);
    await db.run("UPDATE schema_migrations SET name = 'other'");
    await expect(migrate(db, MIGRATIONS)).rejects.toThrow('does not match');
  });

  it('roll back a failing migration and keep the last good version', async () => {
    const db = openMemoryDatabase();
    const broken = [
      ...MIGRATIONS,
      {
        version: MIGRATIONS.length + 1,
        name: 'broken',
        statements: ['CREATE TABLE t (id INTEGER)', 'NOT SQL'],
      },
    ];
    await expect(migrate(db, broken)).rejects.toThrow();
    const rows = await db.all("SELECT name FROM sqlite_master WHERE name = 't'");
    expect(rows).toHaveLength(0);
    expect((await db.all('SELECT version FROM schema_migrations')).length).toBe(MIGRATIONS.length);
  });

  it('must be numbered 1, 2, 3 and have statements', () => {
    expect(() => validateMigrations([{ version: 2, name: 'x', statements: ['SELECT 1'] }])).toThrow(
      'expected 1',
    );
    expect(() => validateMigrations([{ version: 1, name: 'x', statements: [] }])).toThrow(
      'no statements',
    );
  });
});
