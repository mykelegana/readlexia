import * as bcrypt from 'bcrypt';
import { createOrPromoteStaff } from '../src/users/staff.service';
import { User } from '../src/users/user.entity';
import { AuthBody, createE2eApp, E2eContext, registerUser, uniqueEmail } from './support/e2e-app';

describe('Roles (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const promote = (email: string, role: 'evaluator' | 'admin') =>
    createOrPromoteStaff(ctx.dataSource.getRepository(User), (p) => bcrypt.hash(p, 4), email, role);

  it('RolesGuard blocks normal users from staff routes (403)', async () => {
    const { tokens } = await registerUser(ctx);
    const client = ctx.client();
    expect((await client.get('/test-probe/admin-only', tokens.accessToken)).status).toBe(403);
    expect((await client.get('/test-probe/staff', tokens.accessToken)).status).toBe(403);
  });

  it('a role change from the create-staff service applies on the next request', async () => {
    const { user, tokens } = await registerUser(ctx);
    const client = ctx.client();
    await promote(user.email, 'evaluator');
    expect((await client.get('/test-probe/staff', tokens.accessToken)).status).toBe(200);
    expect((await client.get('/test-probe/admin-only', tokens.accessToken)).status).toBe(403);

    await promote(user.email, 'admin');
    const res = await client.get('/test-probe/admin-only', tokens.accessToken);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ role: 'admin' });
  });

  it('a new staff account created by the CLI service can log in with its temporary password', async () => {
    const email = uniqueEmail('evaluator');
    const result = await promote(email, 'evaluator');
    expect(result.created).toBe(true);
    const login = await ctx
      .client()
      .post('/auth/login', { email, password: result.temporaryPassword });
    expect(login.status).toBe(200);
    expect((login.body as AuthBody).user.role).toBe('evaluator');
  });

  it('staff routes need a login at all', async () => {
    expect((await ctx.client().get('/test-probe/staff')).status).toBe(401);
  });
});
