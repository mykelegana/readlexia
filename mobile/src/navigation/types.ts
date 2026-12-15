import type { NavigatorScreenParams } from '@react-navigation/native';

export type TabParamList = {
  Home: undefined;
  Library: undefined;
  Practice: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Main: NavigatorScreenParams<TabParamList> | undefined;
  ReadingSettings: undefined;
  Help: undefined;
  Feedback: undefined;
  Account: undefined;
  About: undefined;
  EngineCheck: undefined;
};
