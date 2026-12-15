import React from 'react';
import { Text, type StyleProp, type TextStyle } from 'react-native';

import { fontStyle } from '../fonts';
import type { ReadingSettings } from '../settings/model';

interface Props {
  text: string;
  settings: ReadingSettings;
  color: string;
  style?: StyleProp<TextStyle>;
}

/**
 * Reading text with the user's font, size, line, letter and word spacing.
 *
 * React Native has no word-spacing style, so each space gets extra letter spacing of its
 * own: a space written in a nested Text with `letterSpacing` is that much wider. Letter
 * spacing for the other characters is the normal style.
 */
export function SpacedText({ text, settings, color, style }: Props) {
  const size = settings.fontSize;
  const letter = settings.letterSpacing * size;
  const word = settings.wordSpacing * size;
  const pieces = text.split(/( )/);
  return (
    <Text
      maxFontSizeMultiplier={2}
      style={[
        fontStyle(settings.fontFamily, false),
        { color, fontSize: size, lineHeight: size * settings.lineSpacing, letterSpacing: letter },
        style,
      ]}
    >
      {pieces.map((piece, index) =>
        piece === ' ' ? (
          <Text key={index} style={{ letterSpacing: letter + word }}>
            {' '}
          </Text>
        ) : (
          piece
        ),
      )}
    </Text>
  );
}
