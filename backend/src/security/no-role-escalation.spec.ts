import { readdirSync, readFileSync, statSync } from 'fs';
import { join, relative, sep } from 'path';

const SRC = join(__dirname, '..');

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    // Migrations only contain the schema (the role enum), not code paths.
    if (path.includes(`${sep}migrations${sep}`)) return [];
    return path.endsWith('.ts') && !path.endsWith('.spec.ts') ? [path] : [];
  });
}

const files = sourceFiles(SRC).map((path) => ({
  path: relative(SRC, path).split(sep).join('/'),
  text: readFileSync(path, 'utf8'),
}));

/**
 * Guards the rule "the create-staff CLI is the only way to create evaluator or
 * admin accounts". If a later phase adds an admin endpoint that legitimately uses
 * a staff role (for example @Roles('admin')), update the allow-list on purpose.
 */
describe('role escalation paths', () => {
  it("only the role definitions, the staff service and the CLI mention 'admin' or 'evaluator' values", () => {
    const mentioning = files
      .filter(({ text }) => /['"](admin|evaluator)['"]/.test(text))
      .map(({ path }) => path)
      .sort();
    expect(mentioning).toEqual(['cli/create-staff.ts', 'users/role.ts', 'users/staff.service.ts']);
  });

  it('only the CLI uses the staff service', () => {
    const users = files
      .filter(
        ({ path, text }) => path !== 'users/staff.service.ts' && /createOrPromoteStaff/.test(text),
      )
      .map(({ path }) => path);
    expect(users).toEqual(['cli/create-staff.ts']);
  });

  it('sign-up hard-codes the "user" role', () => {
    const auth = files.find(({ path }) => path === 'auth/auth.service.ts');
    expect(auth?.text).toMatch(/role:\s*'user'/);
  });

  it('no request DTO declares a role, isActive or tokenVersion property', () => {
    const dtos = files.filter(({ path }) => path.includes('/dto/'));
    expect(dtos.length).toBeGreaterThan(0);
    const offenders = dtos
      .filter(({ text }) => /^\s+(role|isActive|tokenVersion)[!?]?\s*:/m.test(text))
      .map(({ path }) => path);
    expect(offenders).toEqual([]);
  });
});
