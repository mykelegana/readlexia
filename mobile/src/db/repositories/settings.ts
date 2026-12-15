import { DEFAULT_SETTINGS, normalizeSettings, type ReadingSettings } from '../../settings/model';
import { newId } from '../ids';
import { numberColumn, type SqlExecutor, type SqlRow } from '../sql';

/**
 * Reading settings live in one row per owner. A guest's row has user_id NULL (there is no
 * login in the main flow). Values read from the row go through normalizeSettings, so a
 * damaged row falls back to defaults instead of breaking the app.
 */
function rowToSettings(row: SqlRow): ReadingSettings {
  return normalizeSettings({
    fontFamily: row.font_family,
    fontSize: row.font_size,
    lineSpacing: row.line_spacing,
    letterSpacing: row.letter_spacing,
    wordSpacing: row.word_spacing,
    backgroundTheme: row.background_theme,
    rulerEnabled: row.ruler_enabled === 1,
    rulerMode: row.ruler_mode,
    rulerHeight: row.ruler_height,
    ttsRate: row.tts_rate,
    showSyllables: row.show_syllables === 1,
  });
}

function settingsParams(settings: ReadingSettings): (string | number)[] {
  return [
    settings.fontFamily,
    settings.fontSize,
    settings.lineSpacing,
    settings.letterSpacing,
    settings.wordSpacing,
    settings.backgroundTheme,
    settings.rulerEnabled ? 1 : 0,
    settings.rulerMode,
    settings.rulerHeight,
    settings.ttsRate,
    settings.showSyllables ? 1 : 0,
  ];
}

/** Loads the guest's settings, creating the row with the defaults on first use. */
export async function loadSettings(
  db: SqlExecutor,
  now: () => Date = () => new Date(),
  random: () => number = Math.random,
): Promise<ReadingSettings> {
  const rows = await db.all('SELECT * FROM reading_settings WHERE user_id IS NULL');
  const row = rows[0];
  if (row !== undefined) return rowToSettings(row);
  const stamp = now().toISOString();
  await db.run(
    'INSERT INTO reading_settings (id, user_id, font_family, font_size, line_spacing, letter_spacing, ' +
      'word_spacing, background_theme, ruler_enabled, ruler_mode, ruler_height, tts_rate, show_syllables, ' +
      'created_at, updated_at) VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [newId(random), ...settingsParams(DEFAULT_SETTINGS), stamp, stamp],
  );
  return DEFAULT_SETTINGS;
}

/** Saves the guest's settings and marks the row as not yet synced. */
export async function saveSettings(
  db: SqlExecutor,
  settings: ReadingSettings,
  now: () => Date = () => new Date(),
): Promise<void> {
  const valid = normalizeSettings(settings);
  await db.run(
    'UPDATE reading_settings SET font_family = ?, font_size = ?, line_spacing = ?, letter_spacing = ?, ' +
      'word_spacing = ?, background_theme = ?, ruler_enabled = ?, ruler_mode = ?, ruler_height = ?, ' +
      'tts_rate = ?, show_syllables = ?, updated_at = ?, synced_at = NULL WHERE user_id IS NULL',
    [...settingsParams(valid), now().toISOString()],
  );
}

export async function countSettingsRows(db: SqlExecutor): Promise<number> {
  const rows = await db.all('SELECT COUNT(*) AS n FROM reading_settings');
  return numberColumn(rows[0] as SqlRow, 'n');
}
