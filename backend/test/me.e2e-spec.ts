import { randomUUID } from 'crypto';
import { createE2eApp, E2eContext, registerUser, TokenPairBody } from './support/e2e-app';

describe('/me (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  it('requires a login', async () => {
    expect((await ctx.client().get('/me')).status).toBe(401);
  });

  it('returns and updates only the signed-in account', async () => {
    const alice = await registerUser(ctx);
    const bob = await registerUser(ctx);
    const client = ctx.client();

    const me = await client.get('/me', alice.tokens.accessToken);
    expect(me.body).toMatchObject({ id: alice.user.id, email: alice.user.email });

    const updated = await client.patch(
      '/me',
      { displayName: 'Alice', consentGiven: true },
      alice.tokens.accessToken,
    );
    expect(updated.status).toBe(200);
    expect(updated.body).toMatchObject({
      id: alice.user.id,
      displayName: 'Alice',
      consentGiven: true,
    });

    const bobNow = await client.get('/me', bob.tokens.accessToken);
    expect(bobNow.body).toMatchObject({
      id: bob.user.id,
      displayName: 'Reader',
      consentGiven: false,
    });
  });

  it('cannot change role, active status or another id through /me', async () => {
    const alice = await registerUser(ctx);
    const client = ctx.client();
    for (const body of [{ role: 'admin' }, { isActive: false }, { id: randomUUID() }]) {
      expect((await client.patch('/me', body, alice.tokens.accessToken)).status).toBe(400);
    }
    const rows: { role: string }[] = await ctx.dataSource.query(
      'SELECT role FROM users WHERE id = ?',
      [alice.user.id],
    );
    expect(rows[0]?.role).toBe('user');
  });

  it('the old /users routes are gone', async () => {
    const alice = await registerUser(ctx);
    const client = ctx.client();
    expect((await client.get('/users', alice.tokens.accessToken)).status).toBe(404);
    expect((await client.get(`/users/${alice.user.id}`, alice.tokens.accessToken)).status).toBe(
      404,
    );
    expect(
      (await client.delete(`/users/${alice.user.id}`, {}, alice.tokens.accessToken)).status,
    ).toBe(404);
  });

  it('changing the email needs the current password', async () => {
    const alice = await registerUser(ctx);
    const client = ctx.client();
    const newEmail = `changed-${alice.user.email}`;
    expect((await client.patch('/me', { email: newEmail }, alice.tokens.accessToken)).status).toBe(
      400,
    );
    const ok = await client.patch(
      '/me',
      { email: newEmail, currentPassword: alice.password },
      alice.tokens.accessToken,
    );
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ email: newEmail });
  });

  it('changing the password ends other sessions and returns a new token pair', async () => {
    const alice = await registerUser(ctx);
    const client = ctx.client();
    const res = await client.put(
      '/me/password',
      { currentPassword: alice.password, newPassword: 'brand-new-password' },
      alice.tokens.accessToken,
    );
    expect(res.status).toBe(200);
    const fresh = res.body as TokenPairBody;
    expect((await client.get('/me', alice.tokens.accessToken)).status).toBe(401);
    expect(
      (await client.post('/auth/refresh', { refreshToken: alice.tokens.refreshToken })).status,
    ).toBe(401);
    expect((await client.get('/me', fresh.accessToken)).status).toBe(200);
  });

  it("deleting my account removes all of my data and leaves other users' data alone", async () => {
    const alice = await registerUser(ctx);
    const bob = await registerUser(ctx);
    const db = ctx.dataSource;

    const skillId = 900_000 + Math.floor(Math.random() * 90_000);
    await db.query(
      `INSERT INTO skills (id, level_no, name, order_index, p_init, p_learn, p_slip, p_guess)
       VALUES (?, 1, 'Test skill', ?, 0.1, 0.2, 0.1, 0.2)`,
      [skillId, skillId % 60_000],
    );
    const item: { insertId: number } = await db.query(
      `INSERT INTO word_bank_items (skill_id, word, graphemes, syllables) VALUES (?, 'cat', 'c-a-t', 'cat')`,
      [skillId],
    );
    for (const userId of [alice.user.id, bob.user.id]) {
      await db.query(
        `INSERT INTO reading_settings (id, user_id, font_family, font_size, line_spacing, letter_spacing, word_spacing, background_theme)
         VALUES (?, ?, 'OpenDyslexic', 18, 1.5, 0.1, 0.2, 'beige')`,
        [randomUUID(), userId],
      );
      await db.query(
        `INSERT INTO exercise_attempts (id, user_id, skill_id, word_item_id, exercise_type, is_correct, response_time_ms, replay_count)
         VALUES (?, ?, ?, ?, 'sound_blending', 1, 1200, 0)`,
        [randomUUID(), userId, skillId, item.insertId],
      );
      await db.query(
        `INSERT INTO skill_mastery (id, user_id, skill_id, p_known, status, attempt_count) VALUES (?, ?, ?, 0.4, 'practicing', 1)`,
        [randomUUID(), userId, skillId],
      );
      await db.query(
        `INSERT INTO review_items (id, user_id, word_item_id, due_at, interval_days, repetition_count) VALUES (?, ?, ?, NOW(3), 1, 0)`,
        [randomUUID(), userId, item.insertId],
      );
      await db.query(
        `INSERT INTO generated_passages (id, user_id, skill_id, passage_text, passed_word_check) VALUES (?, ?, ?, 'The cat sat.', 1)`,
        [randomUUID(), userId, skillId],
      );
      await db.query(
        `INSERT INTO feedback (id, user_id, category, message) VALUES (?, ?, 'idea', 'Nice app')`,
        [randomUUID(), userId],
      );
    }

    const client = ctx.client();
    expect(
      (await client.delete('/me', { password: 'wrong-password' }, alice.tokens.accessToken)).status,
    ).toBe(400);
    expect(
      (await client.delete('/me', { password: alice.password }, alice.tokens.accessToken)).status,
    ).toBe(204);

    const tables = [
      'reading_settings',
      'exercise_attempts',
      'skill_mastery',
      'review_items',
      'generated_passages',
      'feedback',
      'refresh_tokens',
    ];
    for (const table of tables) {
      const aliceRows: unknown[] = await db.query(`SELECT 1 FROM ${table} WHERE user_id = ?`, [
        alice.user.id,
      ]);
      const bobRows: unknown[] = await db.query(`SELECT 1 FROM ${table} WHERE user_id = ?`, [
        bob.user.id,
      ]);
      expect({ table, alice: aliceRows.length }).toEqual({ table, alice: 0 });
      expect({ table, bob: bobRows.length > 0 }).toEqual({ table, bob: true });
    }
    expect((await client.get('/me', alice.tokens.accessToken)).status).toBe(401);
    expect((await client.get('/me', bob.tokens.accessToken)).status).toBe(200);
  });
});
