import React from 'react';
import { Text, type TextProps, type TextStyle } from 'react-native';

import { fontStyle } from '../fonts';
import { useSettings } from '../state/SettingsContext';
import { usePalette } from '../theme/ThemeContext';

export type TextVariant = 'title' | 'heading' | 'body' | 'label' | 'caption';

const SIZES: Record<TextVariant, { fontSize: number; lineHeight: number; bold: boolean }> = {
  title: { fontSize: 28, lineHeight: 38, bold: true },
  heading: { fontSize: 22, lineHeight: 30, bold: true },
  body: { fontSize: 18, lineHeight: 28, bold: false },
  label: { fontSize: 18, lineHeight: 26, bold: true },
  caption: { fontSize: 15, lineHeight: 22, bold: false },
};

interface Props extends TextProps {
  variant?: TextVariant;
  muted?: boolean;
  color?: string;
}

/**
 * App text. It uses the reader's chosen font and the theme's colours, and it grows with the
 * phone's font size setting (up to twice the size, so layouts do not break).
 */
export function ThemedText({ variant = 'body', muted = false, color, style, ...rest }: Props) {
  const palette = usePalette();
  const { settings } = useSettings();
  const size = SIZES[variant];
  // A bold custom font is its own file, so only the phone font gets the generic bold weight.
  const font = fontStyle(settings.fontFamily, size.bold);
  const base: TextStyle = {
    fontSize: size.fontSize,
    lineHeight: size.lineHeight,
    ...font,
    color: color ?? (muted ? palette.textMuted : palette.text),
  };
  return <Text maxFontSizeMultiplier={2} {...rest} style={[base, style]} />;
}
