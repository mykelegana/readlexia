import type { FontFamilyKey } from './settings/model';

/**
 * Font files bundled in the APK (assets/android-assets/fonts). On Android, React Native
 * finds a font by its file name without the extension, so each weight is its own family.
 * The phone font uses no name, so the system default applies.
 */
interface FontFiles {
  readonly regular: string | undefined;
  readonly bold: string | undefined;
}

export const FONT_FILES: Readonly<Record<FontFamilyKey, FontFiles>> = {
  opendyslexic: { regular: 'OpenDyslexic-Regular', bold: 'OpenDyslexic-Bold' },
  lexend: { regular: 'Lexend-Regular', bold: 'Lexend-Bold' },
  atkinson: { regular: 'AtkinsonHyperlegible-Regular', bold: 'AtkinsonHyperlegible-Bold' },
  system: { regular: undefined, bold: undefined },
};

export interface FontStyle {
  fontFamily?: string;
  fontWeight?: 'normal' | 'bold';
}

export function fontStyle(family: FontFamilyKey, bold: boolean): FontStyle {
  const files = FONT_FILES[family];
  const name = bold ? files.bold : files.regular;
  if (name === undefined) return bold ? { fontWeight: 'bold' } : {};
  return { fontFamily: name };
}
