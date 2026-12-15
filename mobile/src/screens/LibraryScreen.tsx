import React from 'react';

import { Card, CardRow } from '../components/Card';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';

/** Library: documents live only on the phone. Opening files is not built yet. */
export function LibraryScreen() {
  return (
    <Screen>
      <ThemedText variant="title" accessibilityRole="header">
        Library
      </ThemedText>
      <ThemedText>
        Your documents will appear here. They stay on this phone and are never uploaded.
      </ThemedText>
      <Card>
        <CardRow title="No documents yet" subtitle="Opening files and photos is coming soon" />
      </Card>
    </Screen>
  );
}
