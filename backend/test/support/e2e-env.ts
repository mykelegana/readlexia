// Runs before every e2e test file. Points the app at the throwaway test database.
// Override with TEST_DB_HOST, TEST_DB_PORT, TEST_DB_USERNAME, TEST_DB_PASSWORD, TEST_DB_DATABASE.
import { testEnv } from './test-config';

export const E2E_DATABASE = process.env.TEST_DB_DATABASE ?? 'readlexia_test';
export const E2E_PORT = Number(process.env.TEST_DB_PORT ?? '3306');

Object.assign(process.env, testEnv(E2E_DATABASE, E2E_PORT));
