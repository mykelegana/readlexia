import { ColumnOptions } from 'typeorm';

/**
 * datetime(3) columns need a CURRENT_TIMESTAMP(3) default: MySQL rejects a
 * default whose precision differs from the column (TypeORM would emit (6)).
 */
export const CREATED_AT: ColumnOptions = {
  name: 'created_at',
  type: 'datetime',
  precision: 3,
  default: () => 'CURRENT_TIMESTAMP(3)',
};

export const UPDATED_AT: ColumnOptions = {
  name: 'updated_at',
  type: 'datetime',
  precision: 3,
  default: () => 'CURRENT_TIMESTAMP(3)',
  onUpdate: 'CURRENT_TIMESTAMP(3)',
};
