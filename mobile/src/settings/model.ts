/**
 * Reading settings (Feature 5), saved on the device in SQLite.
 *
 * Extends the settings of the old web version (font, size, line and letter spacing,
 * colour scheme, syllable help, ruler) with word spacing, ruler mode and TTS speed.
 * Column names match the server's READING_SETTINGS table where one exists.
 */

export const FONT_FAMILIES = ['opendyslexic', 'lexend', 'atkinson', 'system'] as const;
export type FontFamilyKey = (typeof FONT_FAMILIES)[number];

export const BACKGROUND_THEMES = ['light', 'dark', 'beige', 'high_contrast'] as const;
export type BackgroundTheme = (typeof BACKGROUND_THEMES)[number];

export const RULER_MODES = ['finger', 'line'] as const;
export type RulerMode = (typeof RULER_MODES)[number];

export interface ReadingSettings {
  fontFamily: FontFamilyKey;
  /** Text size in sp (scaled further by the phone's own font size). */
  fontSize: number;
  /** Line height as a multiple of the text size. */
  lineSpacing: number;
  /** Extra space between letters, in em. */
  letterSpacing: number;
  /** Extra space between words, in em. */
  wordSpacing: number;
  backgroundTheme: BackgroundTheme;
  rulerEnabled: boolean;
  /** "finger": the band follows the finger. "line": it moves line by line on tap. */
  rulerMode: RulerMode;
  /** Ruler band height in dp. */
  rulerHeight: number;
  /** Text-to-speech speed, 1 is normal. */
  ttsRate: number;
  /** Show syllable splits for tapped words (Feature 7/12). */
  showSyllables: boolean;
}

export interface NumberRange {
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export const LIMITS = {
  fontSize: { min: 16, max: 40, step: 2 },
  lineSpacing: { min: 1.2, max: 2.6, step: 0.1 },
  letterSpacing: { min: 0, max: 0.3, step: 0.02 },
  wordSpacing: { min: 0, max: 0.8, step: 0.05 },
  rulerHeight: { min: 30, max: 120, step: 10 },
  ttsRate: { min: 0.5, max: 1.5, step: 0.1 },
} as const satisfies Record<string, NumberRange>;

/** The old web defaults (size 22, Lexend, line 1.8, letter 0.12, light, ruler 60) plus the new fields. */
export const DEFAULT_SETTINGS: ReadingSettings = {
  fontFamily: 'lexend',
  fontSize: 22,
  lineSpacing: 1.8,
  letterSpacing: 0.12,
  wordSpacing: 0.2,
  backgroundTheme: 'light',
  rulerEnabled: true,
  rulerMode: 'finger',
  rulerHeight: 60,
  ttsRate: 1,
  showSyllables: true,
};

function roundTo(value: number, step: number): number {
  const decimals = Math.max(0, Math.ceil(-Math.log10(step)) + 1);
  return Number((Math.round(value / step) * step).toFixed(decimals));
}

/** Keeps a number inside its range and on its step; a non-number gives the fallback. */
export function clampNumber(value: unknown, range: NumberRange, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  const clamped = Math.min(range.max, Math.max(range.min, value));
  return Math.min(range.max, Math.max(range.min, roundTo(clamped, range.step)));
}

function oneOf<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((candidate) => candidate === value) ?? fallback;
}

/**
 * Turns anything read from storage into valid settings: unknown values and numbers out
 * of range fall back to the defaults, so a damaged row can never break the app.
 */
export function normalizeSettings(
  raw: Partial<Record<keyof ReadingSettings, unknown>>,
): ReadingSettings {
  const d = DEFAULT_SETTINGS;
  return {
    fontFamily: oneOf(raw.fontFamily, FONT_FAMILIES, d.fontFamily),
    fontSize: clampNumber(raw.fontSize, LIMITS.fontSize, d.fontSize),
    lineSpacing: clampNumber(raw.lineSpacing, LIMITS.lineSpacing, d.lineSpacing),
    letterSpacing: clampNumber(raw.letterSpacing, LIMITS.letterSpacing, d.letterSpacing),
    wordSpacing: clampNumber(raw.wordSpacing, LIMITS.wordSpacing, d.wordSpacing),
    backgroundTheme: oneOf(raw.backgroundTheme, BACKGROUND_THEMES, d.backgroundTheme),
    rulerEnabled: typeof raw.rulerEnabled === 'boolean' ? raw.rulerEnabled : d.rulerEnabled,
    rulerMode: oneOf(raw.rulerMode, RULER_MODES, d.rulerMode),
    rulerHeight: clampNumber(raw.rulerHeight, LIMITS.rulerHeight, d.rulerHeight),
    ttsRate: clampNumber(raw.ttsRate, LIMITS.ttsRate, d.ttsRate),
    showSyllables: typeof raw.showSyllables === 'boolean' ? raw.showSyllables : d.showSyllables,
  };
}

export const FONT_LABELS: Readonly<Record<FontFamilyKey, string>> = {
  opendyslexic: 'OpenDyslexic',
  lexend: 'Lexend',
  atkinson: 'Atkinson Hyperlegible',
  system: 'Phone font',
};

export const THEME_LABELS: Readonly<Record<BackgroundTheme, string>> = {
  light: 'Light',
  dark: 'Dark',
  beige: 'Beige',
  high_contrast: 'High contrast',
};

export const RULER_MODE_LABELS: Readonly<Record<RulerMode, string>> = {
  finger: 'Follows my finger',
  line: 'Moves line by line',
};
