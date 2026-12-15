import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { DefaultTheme, NavigationContainer, type Theme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import React, { useMemo } from 'react';

import { INCLUDE_PENDING_CONTENT } from '../config';
import { fontStyle } from '../fonts';
import {
  AboutScreen,
  AccountScreen,
  EngineCheckScreen,
  FeedbackScreen,
  HelpScreen,
} from '../screens/InfoScreens';
import { HomeScreen } from '../screens/HomeScreen';
import { LibraryScreen } from '../screens/LibraryScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { PracticeScreen } from '../screens/PracticeScreen';
import { ReadingSettingsScreen } from '../screens/ReadingSettingsScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { useSettings } from '../state/SettingsContext';
import { usePalette } from '../theme/ThemeContext';
import type { RootStackParamList, TabParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

function MainTabs() {
  const palette = usePalette();
  const { settings } = useSettings();
  const label = fontStyle(settings.fontFamily, true);
  return (
    <Tabs.Navigator
      initialRouteName="Home"
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.primary,
        tabBarInactiveTintColor: palette.textMuted,
        tabBarStyle: {
          backgroundColor: palette.surface,
          borderTopColor: palette.border,
          borderTopWidth: 2,
          height: 72,
        },
        tabBarLabelStyle: { fontSize: 16, ...label },
        tabBarIconStyle: { display: 'none' },
        tabBarItemStyle: { justifyContent: 'center' },
        tabBarAllowFontScaling: true,
      }}
    >
      <Tabs.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarAccessibilityLabel: 'Home tab' }}
      />
      <Tabs.Screen
        name="Library"
        component={LibraryScreen}
        options={{ tabBarAccessibilityLabel: 'Library tab' }}
      />
      <Tabs.Screen
        name="Practice"
        component={PracticeScreen}
        options={{ tabBarAccessibilityLabel: 'Practice tab' }}
      />
      <Tabs.Screen
        name="Settings"
        component={SettingsScreen}
        options={{ tabBarAccessibilityLabel: 'Settings tab' }}
      />
    </Tabs.Navigator>
  );
}

/**
 * Figure 8 flow: onboarding on first launch only, then Home with the four tabs.
 * There is no login anywhere in the main flow; Account lives under Settings.
 */
export function RootNavigator({ onboardingDone }: { onboardingDone: boolean }) {
  const palette = usePalette();
  const { settings } = useSettings();
  const theme = useMemo<Theme>(
    () => ({
      ...DefaultTheme,
      dark: palette.isDark,
      colors: {
        ...DefaultTheme.colors,
        primary: palette.primary,
        background: palette.background,
        card: palette.surface,
        text: palette.text,
        border: palette.border,
        notification: palette.primary,
      },
    }),
    [palette],
  );
  const header = {
    headerStyle: { backgroundColor: palette.surface },
    headerTintColor: palette.text,
    headerTitleStyle: { ...fontStyle(settings.fontFamily, true), fontSize: 20 },
    headerShadowVisible: false,
    contentStyle: { backgroundColor: palette.background },
  } as const;
  return (
    <NavigationContainer theme={theme}>
      <Stack.Navigator
        initialRouteName={onboardingDone ? 'Main' : 'Onboarding'}
        screenOptions={header}
      >
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{ headerShown: false }}
        />
        <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
        <Stack.Screen
          name="ReadingSettings"
          component={ReadingSettingsScreen}
          options={{ title: 'Reading settings' }}
        />
        <Stack.Screen name="Help" component={HelpScreen} options={{ title: 'Help guide' }} />
        <Stack.Screen
          name="Feedback"
          component={FeedbackScreen}
          options={{ title: 'Send feedback' }}
        />
        <Stack.Screen name="Account" component={AccountScreen} options={{ title: 'Account' }} />
        <Stack.Screen
          name="About"
          component={AboutScreen}
          options={{ title: 'About and licences' }}
        />
        {INCLUDE_PENDING_CONTENT ? (
          <Stack.Screen
            name="EngineCheck"
            component={EngineCheckScreen}
            options={{ title: 'Engine check' }}
          />
        ) : null}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
