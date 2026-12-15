import { randomBytes, randomUUID } from 'crypto';
import { Repository } from 'typeorm';
import { normalizeEmail } from '../auth/email';
import { StaffRole } from './role';
import { User } from './user.entity';

export interface StaffResult {
  created: boolean;
  email: string;
  role: StaffRole;
  /** Only set when a new account was created. Shown once by the CLI. */
  temporaryPassword: string | null;
}

export interface PasswordHashFn {
  (password: string): Promise<string>;
}

/**
 * The ONLY code that gives an account the evaluator or admin role. It is called
 * by the create-staff CLI, which needs direct access to the server; no HTTP route
 * uses it.
 */
export async function createOrPromoteStaff(
  users: Repository<User>,
  hashPassword: PasswordHashFn,
  rawEmail: string,
  role: StaffRole,
): Promise<StaffResult> {
  const email = normalizeEmail(rawEmail);
  const existing = await users.findOne({ where: { email } });
  if (existing) {
    await users.update({ id: existing.id }, { role, isActive: true });
    return { created: false, email, role, temporaryPassword: null };
  }

  const temporaryPassword = randomBytes(15).toString('base64url');
  await users.insert({
    id: randomUUID(),
    email,
    displayName: role === 'admin' ? 'Readlexia admin' : 'Readlexia evaluator',
    passwordHash: await hashPassword(temporaryPassword),
    role,
    isActive: true,
    consentGiven: false,
    lastSyncAt: null,
    tokenVersion: 0,
  });
  return { created: true, email, role, temporaryPassword };
}
