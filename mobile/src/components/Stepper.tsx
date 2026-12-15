import React, { useCallback } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityActionEvent } from 'react-native';

import { clampNumber, type NumberRange } from '../settings/model';
import { usePalette } from '../theme/ThemeContext';
import { MIN_TOUCH_TARGET } from './AppButton';
import { ThemedText } from './ThemedText';

interface Props {
  label: string;
  value: number;
  range: NumberRange;
  onChange: (value: number) => void;
  /** Turns the value into the text shown and read out, for example "1.8 times". */
  format: (value: number) => string;
}

/**
 * A "minus value plus" control. It is easier than a slider for people with motor or tracking
 * difficulty, and TalkBack users can also swipe up and down to change it.
 */
export function Stepper({ label, value, range, onChange, format }: Props) {
  const palette = usePalette();
  const change = useCallback(
    (direction: 1 | -1) => {
      const next = clampNumber(value + direction * range.step, range, value);
      // At the limit nothing changes, so nothing is saved.
      if (next !== value) onChange(next);
    },
    [onChange, range, value],
  );
  const text = format(value);
  const atMin = value <= range.min;
  const atMax = value >= range.max;
  const onAction = (event: AccessibilityActionEvent): void => {
    if (event.nativeEvent.actionName === 'increment') change(1);
    if (event.nativeEvent.actionName === 'decrement') change(-1);
  };

  const button = (symbol: string, spoken: string, direction: 1 | -1, disabled: boolean) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${spoken} ${label}`}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={() => change(direction)}
      style={({ pressed }) => [
        styles.button,
        {
          borderColor: palette.border,
          backgroundColor: palette.surface,
          opacity: disabled ? 0.4 : pressed ? 0.8 : 1,
        },
      ]}
    >
      <ThemedText variant="heading">{symbol}</ThemedText>
    </Pressable>
  );

  return (
    <View
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ text }}
      accessibilityActions={[
        { name: 'increment', label: `Increase ${label}` },
        { name: 'decrement', label: `Decrease ${label}` },
      ]}
      onAccessibilityAction={onAction}
      style={styles.wrap}
    >
      <ThemedText variant="label" style={styles.label}>
        {label}
      </ThemedText>
      <View
        style={styles.controls}
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
      >
        {button('\u2212', 'Decrease', -1, atMin)}
        <ThemedText variant="label" style={styles.value}>
          {text}
        </ThemedText>
        {button('+', 'Increase', 1, atMax)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 8 },
  label: { flexShrink: 1 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  button: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: { flex: 1, textAlign: 'center' },
});
