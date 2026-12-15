import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { INCLUDE_PENDING_CONTENT } from './config';
import { openAppDatabase } from './db/opSqlite';
import { RootNavigator } from './navigation/RootNavigator';
import { DEFAULT_SETTINGS } from './settings/model';
import { bootstrap, type BootResult } from './state/bootstrap';
import { SettingsProvider } from './state/SettingsContext';
import type { SqlDatabase } from './db/sql';

interface Ready {
  readonly db: SqlDatabase;
  readonly boot: BootResult;
}

/** Opens and prepares the local database, then shows the app. A failure shows a calm message. */
export function App() {
  const [ready, setReady] = useState<Ready | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    openAppDatabase()
      .then(async (db) => ({
        db,
        boot: await bootstrap(db, { includePending: INCLUDE_PENDING_CONTENT }),
      }))
      .then((value) => {
        if (active) setReady(value);
      })
      .catch((error: unknown) => {
        console.error('Starting the app failed', error);
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);

  if (failed) {
    return (
      <View style={styles.center}>
        <Text style={styles.text} accessibilityRole="alert">
          Readlexia could not open its storage on this phone. Please close the app and open it
          again.
        </Text>
      </View>
    );
  }
  if (ready === null) {
    return (
      <View
        style={[
          styles.center,
          {
            backgroundColor:
              '#' + (DEFAULT_SETTINGS.backgroundTheme === 'light' ? 'FAFAF7' : 'FFFFFF'),
          },
        ]}
      >
        <ActivityIndicator size="large" accessibilityLabel="Loading" />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <SettingsProvider db={ready.db} initial={ready.boot.settings}>
        <RootNavigator onboardingDone={ready.boot.onboardingDone} />
      </SettingsProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    backgroundColor: '#FAFAF7',
  },
  text: { fontSize: 18, lineHeight: 28, color: '#1F2933', textAlign: 'center' },
});
