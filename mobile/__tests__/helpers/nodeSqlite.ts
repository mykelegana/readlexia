import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

import type { SqlDatabase, SqlExecutor, SqlRow, SqlValue } from '../../src/db/sql';

/**
 * Runs the app's SQL on Node's built-in SQLite so the migrations, repositories and bootstrap
 * are tested against a real SQLite engine, with no phone needed.
 */
export function openMemoryDatabase(): SqlDatabase & { close(): void } {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON');
  const executor: SqlExecutor = {
    // eslint-disable-next-line @typescript-eslint/require-await -- node:sqlite is synchronous; async turns thrown errors into rejections
    async all(sql: string, params: readonly SqlValue[] = []): Promise<SqlRow[]> {
      const rows = raw.prepare(sql).all(...(params as SQLInputValue[]));
      return rows.map((row) => ({ ...row }) as SqlRow);
    },
    // eslint-disable-next-line @typescript-eslint/require-await -- node:sqlite is synchronous; async turns thrown errors into rejections
    async run(sql: string, params: readonly SqlValue[] = []): Promise<void> {
      raw.prepare(sql).run(...(params as SQLInputValue[]));
    },
  };
  return {
    ...executor,
    async transaction<T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T> {
      raw.exec('BEGIN');
      try {
        const result = await work(executor);
        raw.exec('COMMIT');
        return result;
      } catch (error) {
        raw.exec('ROLLBACK');
        throw error;
      }
    },
    close(): void {
      raw.close();
    },
  };
}
