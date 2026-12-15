import React, { type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '../theme/ThemeContext';
import { MIN_TOUCH_TARGET } from './AppButton';
import { ThemedText } from './ThemedText';

export function Card({ children }: { children: ReactNode }) {
  const palette = usePalette();
  return (
    <View style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}>
      {children}
    </View>
  );
}

interface RowProps {
  title: string;
  subtitle?: string;
  onPress?: () => void;
  /** Shown at the right, for example "Soon". Text, never colour alone. */
  note?: string;
  accessibilityLabel?: string;
  hint?: string;
}

/** A tappable (or, without onPress, informational) row inside a card. */
export function CardRow({ title, subtitle, onPress, note, accessibilityLabel, hint }: RowProps) {
  const palette = usePalette();
  const content = (
    <>
      <View style={styles.rowText}>
        <ThemedText variant="label">{title}</ThemedText>
        {subtitle ? (
          <ThemedText variant="caption" muted>
            {subtitle}
          </ThemedText>
        ) : null}
      </View>
      {note ? (
        <ThemedText variant="caption" muted>
          {note}
        </ThemedText>
      ) : null}
    </>
  );
  const label = accessibilityLabel ?? [title, subtitle, note].filter(Boolean).join('. ');
  if (onPress === undefined) {
    return (
      <View
        accessible
        accessibilityLabel={label}
        style={[styles.row, { borderColor: palette.border }]}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { borderColor: palette.border, opacity: pressed ? 0.8 : 1 },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: 16, borderWidth: 1.5, overflow: 'hidden' },
  row: {
    minHeight: MIN_TOUCH_TARGET,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  rowText: { flex: 1, gap: 2 },
});
