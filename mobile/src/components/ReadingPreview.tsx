import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { ReadingSettings } from '../settings/model';
import { usePalette } from '../theme/ThemeContext';
import { SpacedText } from './SpacedText';
import { ThemedText } from './ThemedText';

export const PREVIEW_TEXT =
  'Sam sat on the big red mat. The cat ran to the shed, and Meg ran after it.';

/** Live preview of the reading settings, with the ruler band over the second line when it is on. */
export function ReadingPreview({ settings }: { settings: ReadingSettings }) {
  const palette = usePalette();
  const lineHeight = settings.fontSize * settings.lineSpacing;
  const bandHeight = Math.max(settings.rulerHeight, 0);
  return (
    <View
      accessible
      accessibilityLabel={`Preview of your reading settings. ${PREVIEW_TEXT}`}
      style={[styles.box, { backgroundColor: palette.surface, borderColor: palette.border }]}
    >
      <ThemedText variant="caption" muted>
        Preview
      </ThemedText>
      <View>
        {settings.rulerEnabled ? (
          <View
            pointerEvents="none"
            style={[
              styles.ruler,
              {
                backgroundColor: palette.ruler,
                top: lineHeight * 0.5 - bandHeight / 2 + lineHeight,
                height: bandHeight,
              },
            ]}
          />
        ) : null}
        <SpacedText text={PREVIEW_TEXT} settings={settings} color={palette.text} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 2, borderRadius: 16, padding: 16, gap: 8, overflow: 'hidden' },
  ruler: { position: 'absolute', left: -16, right: -16 },
});
