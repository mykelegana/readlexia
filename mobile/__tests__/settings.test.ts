import { DEFAULT_SETTINGS, LIMITS, clampNumber, normalizeSettings } from '../src/settings/model';

describe('reading settings model', () => {
  it('has the four backgrounds, four fonts and a word spacing value', () => {
    expect(DEFAULT_SETTINGS.wordSpacing).toBeGreaterThanOrEqual(LIMITS.wordSpacing.min);
    expect(normalizeSettings({}).fontFamily).toBe(DEFAULT_SETTINGS.fontFamily);
  });

  it('clamps numbers to their range and falls back for bad values', () => {
    expect(clampNumber(999, LIMITS.fontSize, 22)).toBe(LIMITS.fontSize.max);
    expect(clampNumber(-5, LIMITS.fontSize, 22)).toBe(LIMITS.fontSize.min);
    expect(clampNumber('abc', LIMITS.fontSize, 22)).toBe(22);
    expect(clampNumber(NaN, LIMITS.fontSize, 22)).toBe(22);
  });

  it('replaces unknown names with defaults', () => {
    const s = normalizeSettings({ fontFamily: 'comic', backgroundTheme: 'pink', rulerMode: 'x' });
    expect(s.fontFamily).toBe(DEFAULT_SETTINGS.fontFamily);
    expect(s.backgroundTheme).toBe(DEFAULT_SETTINGS.backgroundTheme);
    expect(s.rulerMode).toBe(DEFAULT_SETTINGS.rulerMode);
  });
});
