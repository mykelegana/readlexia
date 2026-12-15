// Data source for the TypeORM CLI (migration:generate / run / revert).
import { config as loadDotenv } from 'dotenv';
import { DataSource } from 'typeorm';
import { loadConfig } from '../config/app-config';
import { buildTypeOrmOptions } from './typeorm-options';

loadDotenv({ quiet: true });

export default new DataSource(buildTypeOrmOptions(loadConfig(process.env)));
