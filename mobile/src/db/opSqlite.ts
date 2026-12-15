import { open, type DB, type QueryResult, type Scalar } from '@op-engineering/op-sqlite';

import type { SqlDatabase, SqlExecutor, SqlRow, SqlValue } from './sql';

function toRows(result: QueryResult): SqlRow[] {
  return result.rows.map((row) => {
    const out: SqlRow = {};
    for (const [key, value] of Object.entries(row)) {
      if (typeof value === 'boolean') out[key] = value ? 1 : 0;
      else if (typeof value === 'string' || typeof value === 'number' || value === null)
        out[key] = value;
      else throw new TypeError(`Column "${key}" holds a value the app does not use (binary data)`);
    }
    return out;
  });
}

function scalars(params: readonly SqlValue[] | undefined): Scalar[] {
  return params === undefined ? [] : [...params];
}

/** Wraps an open op-sqlite connection in the app's SqlDatabase interface. */
export function wrapOpSqlite(db: DB): SqlDatabase {
  const executor: SqlExecutor = {
    all: async (sql, params) => toRows(await db.execute(sql, scalars(params))),
    run: async (sql, params) => {
      await db.execute(sql, scalars(params));
    },
  };
  return {
    ...executor,
    transaction: async <T>(work: (tx: SqlExecutor) => Promise<T>): Promise<T> => {
      let result: { value: T } | undefined;
      await db.transaction(async (tx) => {
        result = {
          value: await work({
            all: async (sql, params) => toRows(await tx.execute(sql, scalars(params))),
            run: async (sql, params) => {
              await tx.execute(sql, scalars(params));
            },
          }),
        };
      });
      if (result === undefined) throw new Error('The transaction finished without a result');
      return result.value;
    },
  };
}

export const DATABASE_NAME = 'readlexia.sqlite';

/** Opens the app database on the phone and turns on foreign keys. */
export async function openAppDatabase(): Promise<SqlDatabase> {
  const db = wrapOpSqlite(open({ name: DATABASE_NAME }));
  await db.run('PRAGMA foreign_keys = ON');
  return db;
}
