import { join } from 'path';
import { DataSourceOptions } from 'typeorm';
import { AppConfig } from '../config/app-config';
import { ENTITIES } from './entities';

/**
 * One source of TypeORM options for the app, the migration CLI and the tests.
 * Schema changes go through migrations only (synchronize is always off). Query
 * logging stays off so emails and hashes never reach the logs.
 */
export function buildTypeOrmOptions(config: AppConfig): DataSourceOptions {
  return {
    type: 'mysql',
    host: config.db.host,
    port: config.db.port,
    username: config.db.username,
    password: config.db.password,
    database: config.db.database,
    charset: 'utf8mb4_0900_ai_ci',
    timezone: 'Z',
    entities: ENTITIES,
    migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
    migrationsTableName: 'migrations',
    synchronize: false,
    migrationsRun: false,
    logging: ['migration'],
  };
}
