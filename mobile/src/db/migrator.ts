import type { Migration } from './migrations';
import { numberColumn, textColumn, type SqlDatabase } from './sql';

export interface MigrationResult {
  /** Versions applied in this run, in order. */
  readonly applied: readonly number[];
  /** The schema version after the run. */
  readonly version: number;
}

const CREATE_TABLE =
  'CREATE TABLE IF NOT EXISTS schema_migrations (' +
  'version INTEGER PRIMARY KEY NOT NULL, name TEXT NOT NULL, applied_at TEXT NOT NULL)';

/** Checks that versions start at 1 and rise by 1, so a migration can never be skipped. */
export function validateMigrations(migrations: readonly Migration[]): void {
  migrations.forEach((migration, index) => {
    if (migration.version !== index + 1) {
      throw new RangeError(
        `Migration "${migration.name}" has version ${migration.version}, expected ${index + 1}`,
      );
    }
    if (migration.statements.length === 0) {
      throw new RangeError(`Migration ${migration.version} has no statements`);
    }
  });
}

/**
 * Brings the database up to date. Each pending migration runs in its own transaction
 * together with its bookkeeping row, so a failure leaves the schema at the last good
 * version. A database that is ahead of this app (a newer app version wrote it) or whose
 * history does not match is refused rather than guessed at.
 */
export async function migrate(
  db: SqlDatabase,
  migrations: readonly Migration[],
  now: () => Date = () => new Date(),
): Promise<MigrationResult> {
  validateMigrations(migrations);
  await db.run(CREATE_TABLE);
  const rows = await db.all('SELECT version, name FROM schema_migrations ORDER BY version');
  const applied = rows.map((row) => ({
    version: numberColumn(row, 'version'),
    name: textColumn(row, 'name'),
  }));

  applied.forEach((done, index) => {
    const known = migrations[index];
    if (known === undefined) {
      throw new Error(
        `The database is at version ${done.version} but this app only knows up to ${migrations.length}. ` +
          'It was written by a newer version of the app.',
      );
    }
    if (known.version !== done.version || known.name !== done.name) {
      throw new Error(
        `Migration history does not match: database has ${done.version} "${done.name}", ` +
          `app has ${known.version} "${known.name}"`,
      );
    }
  });

  const pending = migrations.slice(applied.length);
  for (const migration of pending) {
    await db.transaction(async (tx) => {
      for (const statement of migration.statements) {
        await tx.run(statement);
      }
      await tx.run('INSERT INTO schema_migrations (version, name, applied_at) VALUES (?, ?, ?)', [
        migration.version,
        migration.name,
        now().toISOString(),
      ]);
    });
  }
  return { applied: pending.map((m) => m.version), version: migrations.length };
}
