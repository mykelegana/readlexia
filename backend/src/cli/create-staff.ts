/**
 * Creates an evaluator or admin account, or gives an existing account that role.
 * This is the only way to create staff accounts; sign-up always creates "user".
 *
 *   npm run create-staff -w backend -- --email person@example.com --role evaluator
 */
import * as bcrypt from 'bcrypt';
import { config as loadDotenv } from 'dotenv';
import { DataSource } from 'typeorm';
import { loadConfig } from '../config/app-config';
import { buildTypeOrmOptions } from '../database/typeorm-options';
import { isStaffRole, StaffRole } from '../users/role';
import { createOrPromoteStaff } from '../users/staff.service';
import { User } from '../users/user.entity';

interface Args {
  email: string;
  role: StaffRole;
}

export function parseArgs(argv: readonly string[]): Args {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i] ?? '';
    const match = /^--(email|role)(?:=(.*))?$/.exec(arg);
    if (!match) {
      throw new Error(`Unknown argument: ${arg}`);
    }
    const key = match[1] ?? '';
    const inline = match[2];
    const value = inline ?? argv[i + 1];
    if (inline === undefined) i += 1;
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`Missing value for --${key}`);
    }
    values.set(key, value);
  }
  const email = values.get('email');
  const role = values.get('role');
  if (email === undefined || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Give a valid --email');
  }
  if (role === undefined || !isStaffRole(role)) {
    throw new Error('--role must be "evaluator" or "admin"');
  }
  return { email, role };
}

async function main(): Promise<void> {
  loadDotenv({ quiet: true });
  const args = parseArgs(process.argv.slice(2));
  const config = loadConfig(process.env);
  const dataSource = new DataSource(buildTypeOrmOptions(config));
  await dataSource.initialize();
  try {
    const result = await createOrPromoteStaff(
      dataSource.getRepository(User),
      (password) => bcrypt.hash(password, config.bcryptRounds),
      args.email,
      args.role,
    );
    if (result.created) {
      console.log(`Created ${result.role} account for ${result.email}.`);
      console.log(`Temporary password (shown once): ${result.temporaryPassword ?? ''}`);
      console.log('Log in and change it under Settings > Account, or use "Forgot password".');
    } else {
      console.log(`${result.email} now has the ${result.role} role and is active.`);
    }
  } finally {
    await dataSource.destroy();
  }
}

if (require.main === module) {
  main().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
}
