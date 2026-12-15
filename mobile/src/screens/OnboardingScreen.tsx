import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useState } from 'react';
import { View } from 'react-native';

import { AppButton } from '../components/AppButton';
import { Card } from '../components/Card';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';
import { markOnboardingDone } from '../db/repositories/meta';
import type { RootStackParamList } from '../navigation/types';
import { BACKGROUND_THEMES, THEME_LABELS } from '../settings/model';
import { useDatabase, useSettings } from '../state/SettingsContext';

type Props = NativeStackScreenProps<RootStackParamList, 'Onboarding'>;

const PAGES = [
  {
    title: 'Welcome to Readlexia',
    body: 'Read at your own pace and practise sounds in small, calm steps. You do not need an account. Everything on this phone works without internet.',
  },
  {
    title: 'Choose how it looks',
    body: 'Pick a background that is comfortable for your eyes. You can change it any time in Settings.',
  },
  {
    title: 'Practise a little at a time',
    body: 'There are five skills, one after the other. A skill opens the next one when you know it well. There are no timers and no scores.',
  },
] as const;

/** Shown once, on first launch. Then the app opens straight to Home. */
export function OnboardingScreen({ navigation }: Props) {
  const db = useDatabase();
  const { settings, update } = useSettings();
  const [page, setPage] = useState(0);
  const [failed, setFailed] = useState(false);
  const current = PAGES[page] ?? PAGES[0];
  const last = page === PAGES.length - 1;

  const finish = (): void => {
    markOnboardingDone(db)
      .then(() => navigation.reset({ index: 0, routes: [{ name: 'Main' }] }))
      .catch((error: unknown) => {
        console.error('Could not save that onboarding is done', error);
        setFailed(true);
      });
  };

  return (
    <Screen>
      <ThemedText
        variant="caption"
        muted
        accessibilityLabel={`Step ${page + 1} of ${PAGES.length}`}
      >
        {`Step ${page + 1} of ${PAGES.length}`}
      </ThemedText>
      <ThemedText variant="title" accessibilityRole="header">
        {current.title}
      </ThemedText>
      <ThemedText>{current.body}</ThemedText>
      {page === 1 ? (
        <Card>
          <View style={{ padding: 16 }}>
            <ChoiceGroup
              label="Background"
              value={settings.backgroundTheme}
              onChange={(backgroundTheme) => update({ backgroundTheme })}
              choices={BACKGROUND_THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
            />
          </View>
        </Card>
      ) : null}
      {failed ? <ThemedText muted>We could not save that. Please try again.</ThemedText> : null}
      <View style={{ flex: 1 }} />
      <AppButton
        label={last ? 'Get started' : 'Next'}
        onPress={last ? finish : () => setPage(page + 1)}
      />
      {page > 0 ? <AppButton kind="quiet" label="Back" onPress={() => setPage(page - 1)} /> : null}
    </Screen>
  );
}
