import React, { type ReactNode } from 'react';
import { ScrollView, StatusBar, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { usePalette } from '../theme/ThemeContext';

interface Props {
  children: ReactNode;
  /** Set to false for screens that manage their own scrolling. */
  scroll?: boolean;
  /** The navigation header or tab bar already covers these edges. */
  edges?: { top?: boolean; bottom?: boolean };
}

/** A themed screen: the chosen background fills the whole screen, including behind the system bars. */
export function Screen({ children, scroll = true, edges = {} }: Props) {
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const padding = {
    paddingTop: edges.top === false ? 0 : insets.top,
    paddingBottom: edges.bottom === false ? 0 : insets.bottom,
    paddingLeft: insets.left,
    paddingRight: insets.right,
  };
  return (
    <View style={[styles.fill, { backgroundColor: palette.background }, padding]}>
      <StatusBar barStyle={palette.isDark ? 'light-content' : 'dark-content'} />
      {scroll ? (
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
          {children}
        </ScrollView>
      ) : (
        <View style={styles.content}>{children}</View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 20, gap: 16, flexGrow: 1 },
});
