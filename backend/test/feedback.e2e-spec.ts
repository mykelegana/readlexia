import { randomUUID } from 'crypto';
import { createE2eApp, E2eContext, registerUser } from './support/e2e-app';

interface FeedbackRow {
  user_id: string | null;
  category: string;
  message: string;
  reply_email: string | null;
  status: string;
}

describe('Feedback (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const rowsFor = (id: string): Promise<FeedbackRow[]> =>
    ctx.dataSource.query(
      'SELECT user_id, category, message, reply_email, status FROM feedback WHERE id = ?',
      [id],
    );

  it('guests can send feedback; it is stored as new with no account', async () => {
    const id = randomUUID();
    const res = await ctx
      .client()
      .post('/feedback', { id, category: 'problem', message: '  The ruler jumps.  ' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id });
    expect(await rowsFor(id)).toEqual([
      {
        user_id: null,
        category: 'problem',
        message: 'The ruler jumps.',
        reply_email: null,
        status: 'new',
      },
    ]);
  });

  it('links feedback to the account when the user is signed in, with an optional reply email', async () => {
    const { user, tokens } = await registerUser(ctx);
    const id = randomUUID();
    const res = await ctx
      .client()
      .post(
        '/feedback',
        { id, category: 'idea', message: 'More words please', replyEmail: 'Me@Example.com' },
        tokens.accessToken,
      );
    expect(res.status).toBe(201);
    expect((await rowsFor(id))[0]).toMatchObject({
      user_id: user.id,
      reply_email: 'me@example.com',
    });
  });

  it('is idempotent: re-sending the same id stores one row', async () => {
    const id = randomUUID();
    const client = ctx.client();
    await client.post('/feedback', { id, category: 'other', message: 'Sent twice' });
    expect(
      (await client.post('/feedback', { id, category: 'other', message: 'Sent twice' })).status,
    ).toBe(201);
    expect(await rowsFor(id)).toHaveLength(1);
  });

  it('validates input and cannot set status or admin notes', async () => {
    const client = ctx.client();
    const id = randomUUID();
    expect((await client.post('/feedback', { id, category: 'spam', message: 'x' })).status).toBe(
      400,
    );
    expect((await client.post('/feedback', { id, category: 'idea', message: '' })).status).toBe(
      400,
    );
    expect(
      (await client.post('/feedback', { id, category: 'idea', message: 'x'.repeat(2001) })).status,
    ).toBe(400);
    expect(
      (
        await client.post('/feedback', {
          id,
          category: 'idea',
          message: 'hi',
          status: 'resolved',
          adminNote: 'x',
        })
      ).status,
    ).toBe(400);
  });

  it('rejects an invalid token instead of silently treating the sender as a guest', async () => {
    const res = await ctx
      .client()
      .post('/feedback', { id: randomUUID(), category: 'idea', message: 'x' }, 'bad-token');
    expect(res.status).toBe(401);
  });
});
