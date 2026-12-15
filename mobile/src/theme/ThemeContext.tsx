import React, { createContext, useContext, useMemo, type ReactNode } from 'react';

import type { BackgroundTheme } from '../settings/model';
import { paletteFor, type Palette } from './palettes';

const ThemeContext = createContext<Palette | null>(null);

export function ThemeProvider({
  theme,
  children,
}: {
  theme: BackgroundTheme;
  children: ReactNode;
}) {
  const palette = useMemo(() => paletteFor(theme), [theme]);
  return <ThemeContext.Provider value={palette}>{children}</ThemeContext.Provider>;
}

/** The colours of the chosen background. Every screen and component reads its colours here. */
export function usePalette(): Palette {
  const palette = useContext(ThemeContext);
  if (palette === null) throw new Error('usePalette must be used inside ThemeProvider');
  return palette;
}
