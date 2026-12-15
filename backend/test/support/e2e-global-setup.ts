import { createConnection } from 'mysql2/promise';
import { DataSource } from 'typeorm';
import { loadConfig } from '../../src/config/app-config';
import { buildTypeOrmOptions } from '../../src/database/typeorm-options';
import { testEnv } from './test-config';

/**
 * Recreates the test database and builds the schema with the real migrations
 * (never synchronize), so every e2e run also proves the migrations work.
 * Refuses to touch any database whose name does not end in "_test".
 */
export default async function globalSetup(): Promise<void> {
  const database = process.env.TEST_DB_DATABASE ?? 'readlexia_test';
  const port = Number(process.env.TEST_DB_PORT ?? '3306');
  if (!/^[a-z0-9_]+_test$/.test(database)) {
    throw new Error(`Refusing to reset "${database}": the e2e database name must end in "_test".`);
  }
  const env = testEnv(database, port);

  const connection = await createConnection({
    host: env.DB_HOST,
    port,
    user: env.DB_USERNAME,
    password: env.DB_PASSWORD,
  });
  try {
    await connection.query(`DROP DATABASE IF EXISTS \`${database}\``);
    await connection.query(
      `CREATE DATABASE \`${database}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`,
    );
  } finally {
    await connection.end();
  }

  const dataSource = new DataSource(buildTypeOrmOptions(loadConfig(env)));
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}
