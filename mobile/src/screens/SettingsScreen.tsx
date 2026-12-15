import type { BottomTabScreenProps } from '@react-navigation/bottom-tabs';
import type { CompositeScreenProps } from '@react-navigation/native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import React from 'react';

import { Card, CardRow } from '../components/Card';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';
import { INCLUDE_PENDING_CONTENT } from '../config';
import type { RootStackParamList, TabParamList } from '../navigation/types';

type Props = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, 'Settings'>,
  NativeStackScreenProps<RootStackParamList>
>;

export function SettingsScreen({ navigation }: Props) {
  return (
    <Screen>
      <ThemedText variant="title" accessibilityRole="header">
        Settings
      </ThemedText>
      <Card>
        <CardRow
          title="Reading settings"
          subtitle="Font, size, spacing and background"
          onPress={() => navigation.navigate('ReadingSettings')}
        />
        <CardRow
          title="Help guide"
          subtitle="Works without internet"
          onPress={() => navigation.navigate('Help')}
        />
        <CardRow
          title="Send feedback"
          subtitle="Tell us what to improve"
          onPress={() => navigation.navigate('Feedback')}
        />
      </Card>
      <Card>
        <CardRow
          title="Account"
          subtitle="Optional. You can use the app without one."
          note="Not connected yet"
          onPress={() => navigation.navigate('Account')}
        />
      </Card>
      <Card>
        <CardRow title="About and licences" onPress={() => navigation.navigate('About')} />
        {INCLUDE_PENDING_CONTENT ? (
          <CardRow
            title="Engine check"
            subtitle="Testing build only"
            onPress={() => navigation.navigate('EngineCheck')}
          />
        ) : null}
      </Card>
    </Screen>
  );
}
