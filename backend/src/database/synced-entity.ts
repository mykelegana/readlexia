import { CreateDateColumn, PrimaryColumn, UpdateDateColumn } from 'typeorm';
import { CREATED_AT, UPDATED_AT } from './timestamps';

/**
 * Base for tables that sync from the phone. The id is a UUID generated on the
 * device, so re-sending the same record is idempotent. Timestamps are UTC with
 * millisecond precision; updated_at drives last-write-wins merges.
 */
export abstract class SyncedEntity {
  @PrimaryColumn({ type: 'char', length: 36 })
  id!: string;

  @CreateDateColumn(CREATED_AT)
  createdAt!: Date;

  @UpdateDateColumn(UPDATED_AT)
  updatedAt!: Date;
}
