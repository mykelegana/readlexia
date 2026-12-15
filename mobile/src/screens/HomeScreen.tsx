import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import React from 'react';

import { AppButton } from '../components/AppButton';
import { Card, CardRow } from '../components/Card';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';
import type { TabParamList } from '../navigation/types';

type Props = BottomTabScreenProps<TabParamList, 'Home'>;

/** Home (Figure 8). Reading features are not built yet, so those rows say "Soon" plainly. */
export function HomeScreen({ navigation }: Props) {
  return (
    <Screen>
      <ThemedText variant="title" accessibilityRole="header">
        Readlexia
      </ThemedText>
      <Card>
        <CardRow title="Continue reading" subtitle="Nothing opened yet" note="Soon" />
        <CardRow title="Open a file" subtitle="PDF, Word or text" note="Soon" />
        <CardRow title="Read with the camera" subtitle="Photo of a page" note="Soon" />
      </Card>
      <Card>
        <CardRow
          title="Your skill path"
          subtitle="Five skills, one step at a time"
          onPress={() => navigation.navigate('Practice')}
          hint="Opens Practice"
        />
      </Card>
      <AppButton
        label="Continue"
        hint="Opens Practice"
        onPress={() => navigation.navigate('Practice')}
      />
    </Screen>
  );
}
