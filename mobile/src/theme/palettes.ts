import type { BackgroundTheme } from '../settings/model';

/**
 * Colours for the four backgrounds. They are applied to the whole app (every screen, the
 * tab bar, headers and the status bar), not only the reader. No colour pair is red-on-green
 * or relies on colour alone, and there is no red "wrong" colour: feedback uses a calm accent.
 */
export interface Palette {
  readonly name: BackgroundTheme;
  readonly isDark: boolean;
  readonly background: string;
  readonly surface: string;
  readonly text: string;
  readonly textMuted: string;
  readonly primary: string;
  readonly onPrimary: string;
  readonly border: string;
  /** Soft highlight used for gentle feedback and the selected state. */
  readonly accentSoft: string;
  /** The reading ruler band. */
  readonly ruler: string;
}

export const PALETTES: Readonly<Record<BackgroundTheme, Palette>> = {
  light: {
    name: 'light',
    isDark: false,
    background: '#FAFAF7',
    surface: '#FFFFFF',
    text: '#1F2933',
    textMuted: '#52606D',
    primary: '#2F5D8A',
    onPrimary: '#FFFFFF',
    border: '#6B7785',
    accentSoft: '#E3EEF8',
    ruler: 'rgba(47, 93, 138, 0.20)',
  },
  dark: {
    name: 'dark',
    isDark: true,
    background: '#14181C',
    surface: '#1E252B',
    text: '#E6EAEE',
    textMuted: '#AAB4BD',
    primary: '#8FB8E0',
    onPrimary: '#0F1A24',
    border: '#6B7885',
    accentSoft: '#2A3947',
    ruler: 'rgba(143, 184, 224, 0.25)',
  },
  beige: {
    name: 'beige',
    isDark: false,
    background: '#F4ECD8',
    surface: '#FBF6E9',
    text: '#3B3226',
    textMuted: '#5F5445',
    primary: '#6B4423',
    onPrimary: '#FFFFFF',
    border: '#7A6B50',
    accentSoft: '#EADFC2',
    ruler: 'rgba(107, 68, 35, 0.20)',
  },
  high_contrast: {
    name: 'high_contrast',
    isDark: true,
    background: '#000000',
    surface: '#000000',
    text: '#FFFFFF',
    textMuted: '#FFFFFF',
    primary: '#FFD400',
    onPrimary: '#000000',
    border: '#FFFFFF',
    accentSoft: '#26200A',
    ruler: 'rgba(255, 212, 0, 0.30)',
  },
};

export function paletteFor(theme: BackgroundTheme): Palette {
  return PALETTES[theme];
}
