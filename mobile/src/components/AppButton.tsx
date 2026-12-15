import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { usePalette } from '../theme/ThemeContext';
import { ThemedText } from './ThemedText';

interface Props {
  label: string;
  onPress: () => void;
  /** "primary" is the big main action; "quiet" is an outlined, calmer button. */
  kind?: 'primary' | 'quiet';
  disabled?: boolean;
  /** Longer description for TalkBack when the visible label is short. */
  accessibilityLabel?: string;
  hint?: string;
}

export const MIN_TOUCH_TARGET = 56;

export function AppButton({
  label,
  onPress,
  kind = 'primary',
  disabled = false,
  accessibilityLabel,
  hint,
}: Props) {
  const palette = usePalette();
  const primary = kind === 'primary';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityHint={hint}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: primary ? palette.primary : palette.surface,
          borderColor: primary ? palette.primary : palette.border,
          opacity: disabled ? 0.55 : pressed ? 0.85 : 1,
        },
      ]}
    >
      <ThemedText
        variant="label"
        color={primary ? palette.onPrimary : palette.text}
        style={styles.label}
      >
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 14,
    borderWidth: 2,
    paddingHorizontal: 20,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: { textAlign: 'center' },
});
