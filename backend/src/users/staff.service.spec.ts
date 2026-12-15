import { parseArgs } from '../cli/create-staff';
import { InMemoryRepository } from '../../test/support/in-memory-repository';
import { createOrPromoteStaff } from './staff.service';
import { User } from './user.entity';

const fakeHash = (password: string): Promise<string> => Promise.resolve(`hashed:${password}`);

describe('createOrPromoteStaff (used only by the create-staff CLI)', () => {
  it('creates a new staff account with a one-time temporary password', async () => {
    const users = new InMemoryRepository<User>('id', ['email']);
    const result = await createOrPromoteStaff(
      users.asRepository(),
      fakeHash,
      'Eval@Example.com',
      'evaluator',
    );
    expect(result).toMatchObject({ created: true, email: 'eval@example.com', role: 'evaluator' });
    expect(result.temporaryPassword).toHaveLength(20);
    expect(users.rows[0]).toMatchObject({ role: 'evaluator', isActive: true });
    expect(users.rows[0]?.passwordHash).toBe(`hashed:${result.temporaryPassword ?? ''}`);
  });

  it('promotes and reactivates an existing account without touching its password', async () => {
    const users = new InMemoryRepository<User>('id', ['email']);
    await users.insert({
      id: 'u1',
      email: 'a@example.com',
      role: 'user',
      isActive: false,
      passwordHash: 'keep',
    });
    const result = await createOrPromoteStaff(
      users.asRepository(),
      fakeHash,
      'a@example.com',
      'admin',
    );
    expect(result).toMatchObject({ created: false, temporaryPassword: null });
    expect(users.rows[0]).toMatchObject({ role: 'admin', isActive: true, passwordHash: 'keep' });
  });
});

describe('create-staff argument parsing', () => {
  it('accepts --email and --role in both forms', () => {
    expect(parseArgs(['--email', 'a@b.co', '--role', 'admin'])).toEqual({
      email: 'a@b.co',
      role: 'admin',
    });
    expect(parseArgs(['--email=a@b.co', '--role=evaluator'])).toEqual({
      email: 'a@b.co',
      role: 'evaluator',
    });
  });

  it('refuses any role other than evaluator or admin', () => {
    expect(() => parseArgs(['--email', 'a@b.co', '--role', 'user'])).toThrow(/evaluator.*admin/);
    expect(() => parseArgs(['--email', 'a@b.co', '--role', 'superuser'])).toThrow();
  });

  it('refuses a missing or invalid email and unknown flags', () => {
    expect(() => parseArgs(['--role', 'admin'])).toThrow(/email/);
    expect(() => parseArgs(['--email', 'nope', '--role', 'admin'])).toThrow(/email/);
    expect(() => parseArgs(['--email', 'a@b.co', '--role', 'admin', '--force'])).toThrow(/Unknown/);
  });
});
