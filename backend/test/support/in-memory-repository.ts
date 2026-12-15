import {
  DataSource,
  EntityManager,
  EntityTarget,
  FindOperator,
  ObjectLiteral,
  QueryFailedError,
  Repository,
} from 'typeorm';

type Row = Record<string, unknown>;
type Where = Record<string, unknown>;

function duplicateEntryError(): QueryFailedError {
  return new QueryFailedError(
    'query',
    [],
    Object.assign(new Error('Duplicate entry'), { code: 'ER_DUP_ENTRY' }),
  );
}

function matches(row: Row, where: Where): boolean {
  return Object.entries(where).every(([key, condition]) => {
    const value = row[key];
    if (condition instanceof FindOperator) {
      const operand: unknown = condition.value;
      switch (condition.type) {
        case 'isNull':
          return value === null || value === undefined;
        case 'lessThan':
          return typeof value === 'number' && typeof operand === 'number' && value < operand;
        default:
          throw new Error(`InMemoryRepository: unsupported operator ${condition.type}`);
      }
    }
    return value === condition;
  });
}

function applyChanges(row: Row, changes: Row): void {
  for (const [key, change] of Object.entries(changes)) {
    if (typeof change === 'function') {
      // Supports the SQL increment expressions used by the services, e.g. "attempts + 1".
      const expression: unknown = (change as () => unknown)();
      const match = typeof expression === 'string' ? /^(\w+) \+ (\d+)$/.exec(expression) : null;
      if (!match || match[1] !== key) {
        throw new Error(`InMemoryRepository: unsupported expression for ${key}`);
      }
      row[key] = Number(row[key]) + Number(match[2]);
    } else {
      row[key] = change;
    }
  }
}

/**
 * A small typed stand-in for a TypeORM Repository, covering only the methods the
 * services use. Rows are stored as copies; unique keys raise ER_DUP_ENTRY like MySQL.
 */
export class InMemoryRepository<T extends object> {
  readonly rows: T[] = [];

  constructor(
    private readonly primaryKey: keyof T & string,
    private readonly uniqueKeys: (keyof T & string)[] = [],
  ) {}

  create(values: Partial<T>): T {
    return { ...values } as T;
  }

  findOne(options: { where: Where }): Promise<T | null> {
    const found = this.rows.find((row) => matches(row as Row, options.where));
    return Promise.resolve(found ? { ...found } : null);
  }

  async findOneOrFail(options: { where: Where }): Promise<T> {
    const found = await this.findOne(options);
    if (!found) throw new Error('InMemoryRepository: entity not found');
    return found;
  }

  findOneBy(where: Where): Promise<T | null> {
    return this.findOne({ where });
  }

  findOneByOrFail(where: Where): Promise<T> {
    return this.findOneOrFail({ where });
  }

  exists(options: { where: Where }): Promise<boolean> {
    return Promise.resolve(this.rows.some((row) => matches(row as Row, options.where)));
  }

  insert(values: Partial<T>): Promise<{ identifiers: Row[] }> {
    const row = { ...values } as Row;
    const now = new Date();
    // Mimics the CURRENT_TIMESTAMP(3) column defaults.
    if (row.createdAt === undefined) row.createdAt = now;
    if (row.updatedAt === undefined) row.updatedAt = now;
    for (const key of [this.primaryKey, ...this.uniqueKeys]) {
      if (this.rows.some((existing) => (existing as Row)[key] === row[key])) {
        throw duplicateEntryError();
      }
    }
    this.rows.push(row as T);
    return Promise.resolve({ identifiers: [{ [this.primaryKey]: row[this.primaryKey] }] });
  }

  async save(values: T): Promise<T> {
    const key = (values as Row)[this.primaryKey];
    const index = this.rows.findIndex((row) => (row as Row)[this.primaryKey] === key);
    if (index >= 0) {
      this.rows[index] = { ...this.rows[index], ...values };
    } else {
      await this.insert(values);
    }
    return values;
  }

  update(where: Where, changes: Row): Promise<{ affected: number }> {
    let affected = 0;
    for (const row of this.rows) {
      if (!matches(row as Row, where)) continue;
      const updated = { ...(row as Row) };
      applyChanges(updated, changes);
      for (const key of this.uniqueKeys) {
        const clash = this.rows.some(
          (other) => other !== row && (other as Row)[key] === updated[key],
        );
        if (clash) return Promise.reject(duplicateEntryError());
      }
      Object.assign(row, updated);
      affected += 1;
    }
    return Promise.resolve({ affected });
  }

  delete(where: Where): Promise<{ affected: number }> {
    let affected = 0;
    for (let i = this.rows.length - 1; i >= 0; i -= 1) {
      if (matches(this.rows[i] as Row, where)) {
        this.rows.splice(i, 1);
        affected += 1;
      }
    }
    return Promise.resolve({ affected });
  }

  /** Typed as a TypeORM Repository for injection into the services under test. */
  asRepository(): Repository<T> {
    return this as unknown as Repository<T>;
  }
}

/** A DataSource whose transaction() runs the callback with the given repositories. */
export interface RepositorySource {
  asRepository(): unknown;
}

export function fakeDataSource(
  repositories: Map<EntityTarget<object>, RepositorySource>,
): DataSource {
  const manager = {
    getRepository: (target: EntityTarget<object>) => {
      const repo = repositories.get(target);
      if (!repo) throw new Error('fakeDataSource: no repository for entity');
      return repo.asRepository() as Repository<ObjectLiteral>;
    },
  } as unknown as EntityManager;
  const dataSource = {
    transaction: <R>(work: (m: EntityManager) => Promise<R>): Promise<R> => work(manager),
  };
  return dataSource as unknown as DataSource;
}
