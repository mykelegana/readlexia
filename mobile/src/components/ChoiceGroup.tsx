import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '../theme/ThemeContext';
import { MIN_TOUCH_TARGET } from './AppButton';
import { ThemedText } from './ThemedText';

export interface Choice<T extends string> {
  readonly value: T;
  readonly label: string;
  /** Extra words for TalkBack, for example that a font is not available. */
  readonly hint?: string;
}

interface Props<T extends string> {
  label: string;
  choices: readonly Choice<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** One-of-many choice. The selected one shows a tick and a thick border, not colour alone. */
export function ChoiceGroup<T extends string>({ label, choices, value, onChange }: Props<T>) {
  const palette = usePalette();
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.group}>
      <ThemedText variant="label">{label}</ThemedText>
      {choices.map((choice) => {
        const selected = choice.value === value;
        return (
          <Pressable
            key={choice.value}
            accessibilityRole="radio"
            accessibilityLabel={choice.label}
            accessibilityHint={choice.hint}
            accessibilityState={{ selected, checked: selected }}
            onPress={() => onChange(choice.value)}
            style={[
              styles.option,
              {
                borderColor: selected ? palette.primary : palette.border,
                borderWidth: selected ? 3 : 1.5,
                backgroundColor: selected ? palette.accentSoft : palette.surface,
              },
            ]}
          >
            <ThemedText variant="label" style={styles.tick} color={palette.primary}>
              {selected ? '\u2713' : ''}
            </ThemedText>
            <ThemedText variant="body" style={styles.optionText}>
              {choice.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 8 },
  option: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 14,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  tick: { width: 24, textAlign: 'center' },
  optionText: { flex: 1 },
});
