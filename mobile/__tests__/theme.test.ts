import { BACKGROUND_THEMES } from '../src/settings/model';
import { contrastRatio } from '../src/theme/contrast';
import { PALETTES } from '../src/theme/palettes';

describe('themes', () => {
  it('has exactly the four backgrounds', () => {
    expect([...BACKGROUND_THEMES].sort()).toEqual(['beige', 'dark', 'high_contrast', 'light']);
    expect(Object.keys(PALETTES).sort()).toEqual(['beige', 'dark', 'high_contrast', 'light']);
  });

  it.each(BACKGROUND_THEMES)('%s: text and buttons meet WCAG AA (4.5:1)', (name) => {
    const p = PALETTES[name];
    expect(contrastRatio(p.text, p.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.text, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.textMuted, p.background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.textMuted, p.surface)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.onPrimary, p.primary)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(p.primary, p.background)).toBeGreaterThanOrEqual(3);
    expect(contrastRatio(p.border, p.background)).toBeGreaterThanOrEqual(3);
  });

  it('high contrast is black and white with at least 15:1', () => {
    const p = PALETTES.high_contrast;
    expect(contrastRatio(p.text, p.background)).toBeGreaterThanOrEqual(15);
  });
});
