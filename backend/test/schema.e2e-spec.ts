import { createE2eApp, E2eContext } from './support/e2e-app';

/** The schema built by the migrations matches the revised ERD (Figure 6) plus the logged auth tables. */
describe('Database schema (e2e, MySQL)', () => {
  let ctx: E2eContext;

  beforeAll(async () => {
    ctx = await createE2eApp();
  });

  afterAll(async () => {
    await ctx.app.close();
  });

  const columns = async (table: string): Promise<string[]> => {
    const rows: { COLUMN_NAME: string }[] = await ctx.dataSource.query(
      'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
      [table],
    );
    return rows.map((row) => row.COLUMN_NAME);
  };

  it('was built by the migration, not synchronize', async () => {
    const rows: { name: string }[] = await ctx.dataSource.query('SELECT name FROM migrations');
    expect(rows.map((r) => r.name)).toEqual([
      expect.stringMatching(/^InitialSchema\d+$/) as string,
    ]);
    expect(ctx.dataSource.options.synchronize).toBe(false);
  });

  it.each([
    [
      'users',
      [
        'id',
        'email',
        'password_hash',
        'display_name',
        'role',
        'is_active',
        'consent_given',
        'last_sync_at',
        'created_at',
      ],
    ],
    [
      'reading_settings',
      [
        'id',
        'user_id',
        'font_family',
        'font_size',
        'line_spacing',
        'letter_spacing',
        'word_spacing',
        'background_theme',
        'ruler_enabled',
        'updated_at',
      ],
    ],
    [
      'skills',
      [
        'id',
        'level_no',
        'name',
        'order_index',
        'p_init',
        'p_learn',
        'p_slip',
        'p_guess',
        'review_status',
        'reviewed_by',
        'reviewed_at',
        'content_version',
      ],
    ],
    [
      'word_bank_items',
      [
        'id',
        'skill_id',
        'word',
        'graphemes',
        'syllables',
        'is_pseudo_word',
        'is_high_frequency',
        'review_status',
        'reviewed_by',
        'reviewed_at',
        'content_version',
      ],
    ],
    [
      'exercise_attempts',
      [
        'id',
        'user_id',
        'skill_id',
        'word_item_id',
        'exercise_type',
        'is_correct',
        'response_time_ms',
        'replay_count',
        'created_at',
        'updated_at',
      ],
    ],
    [
      'skill_mastery',
      ['id', 'user_id', 'skill_id', 'p_known', 'status', 'attempt_count', 'updated_at'],
    ],
    [
      'review_items',
      [
        'id',
        'user_id',
        'word_item_id',
        'due_at',
        'interval_days',
        'repetition_count',
        'updated_at',
      ],
    ],
    [
      'generated_passages',
      [
        'id',
        'user_id',
        'skill_id',
        'passage_text',
        'passed_word_check',
        'created_at',
        'updated_at',
      ],
    ],
    [
      'feedback',
      [
        'id',
        'user_id',
        'category',
        'message',
        'reply_email',
        'status',
        'admin_note',
        'created_at',
        'updated_at',
      ],
    ],
  ])('%s has the Figure 6 columns', async (table, expected) => {
    expect(await columns(table)).toEqual(expect.arrayContaining(expected));
  });

  it('users has no isSuspended column and no plain-text password column', async () => {
    const cols = await columns('users');
    expect(cols).not.toContain('isSuspended');
    expect(cols).not.toContain('password');
  });
});
