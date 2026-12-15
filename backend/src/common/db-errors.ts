import { QueryFailedError } from 'typeorm';

interface MysqlDriverError {
  code?: unknown;
}

/** MySQL error code of a failed query (for example ER_DUP_ENTRY), or null. */
export function mysqlErrorCode(error: unknown): string | null {
  if (!(error instanceof QueryFailedError)) return null;
  const driverError = error.driverError as MysqlDriverError | undefined;
  return typeof driverError?.code === 'string' ? driverError.code : null;
}

export function isDuplicateEntryError(error: unknown): boolean {
  return mysqlErrorCode(error) === 'ER_DUP_ENTRY';
}
