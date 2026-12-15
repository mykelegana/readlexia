import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { usePalette } from '../theme/ThemeContext';
import { MIN_TOUCH_TARGET } from './AppButton';
import { ThemedText } from './ThemedText';

interface Props {
  label: string;
  value: boolean;
  onChange: (value: boolean) => void;
}

/** An on/off switch with the state written out ("On" / "Off"). */
export function ToggleRow({ label, value, onChange }: Props) {
  const palette = usePalette();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={[styles.row, { borderColor: palette.border, backgroundColor: palette.surface }]}
    >
      <ThemedText variant="label" style={styles.label}>
        {label}
      </ThemedText>
      <View
        style={[
          styles.pill,
          {
            backgroundColor: value ? palette.primary : palette.surface,
            borderColor: value ? palette.primary : palette.border,
          },
        ]}
      >
        <ThemedText variant="caption" color={value ? palette.onPrimary : palette.text}>
          {value ? 'On' : 'Off'}
        </ThemedText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: 14,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  label: { flex: 1 },
  pill: {
    minWidth: 56,
    borderRadius: 20,
    borderWidth: 2,
    paddingHorizontal: 12,
    paddingVertical: 6,
    alignItems: 'center',
  },
});
