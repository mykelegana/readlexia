import React from 'react';

import { AppButton } from '../components/AppButton';
import { Card } from '../components/Card';
import { ChoiceGroup } from '../components/ChoiceGroup';
import { ReadingPreview } from '../components/ReadingPreview';
import { Screen } from '../components/Screen';
import { Stepper } from '../components/Stepper';
import { ThemedText } from '../components/ThemedText';
import { ToggleRow } from '../components/ToggleRow';
import {
  BACKGROUND_THEMES,
  FONT_FAMILIES,
  FONT_LABELS,
  LIMITS,
  RULER_MODES,
  RULER_MODE_LABELS,
  THEME_LABELS,
} from '../settings/model';
import { useSettings } from '../state/SettingsContext';
import { View } from 'react-native';

const pad = { padding: 16, gap: 16 } as const;

export function ReadingSettingsScreen() {
  const { settings, update, reset, saveFailed } = useSettings();
  return (
    <Screen edges={{ top: false }}>
      <ReadingPreview settings={settings} />
      {saveFailed ? (
        <ThemedText muted>
          Your latest change could not be saved on this phone. It still applies for now.
        </ThemedText>
      ) : null}
      <Card>
        <View style={pad}>
          <ChoiceGroup
            label="Font"
            value={settings.fontFamily}
            onChange={(fontFamily) => update({ fontFamily })}
            choices={FONT_FAMILIES.map((value) => ({ value, label: FONT_LABELS[value] }))}
          />
          <ChoiceGroup
            label="Background"
            value={settings.backgroundTheme}
            onChange={(backgroundTheme) => update({ backgroundTheme })}
            choices={BACKGROUND_THEMES.map((value) => ({ value, label: THEME_LABELS[value] }))}
          />
        </View>
      </Card>
      <Card>
        <View style={pad}>
          <Stepper
            label="Text size"
            value={settings.fontSize}
            range={LIMITS.fontSize}
            onChange={(fontSize) => update({ fontSize })}
            format={(v) => `${v}`}
          />
          <Stepper
            label="Line spacing"
            value={settings.lineSpacing}
            range={LIMITS.lineSpacing}
            onChange={(lineSpacing) => update({ lineSpacing })}
            format={(v) => v.toFixed(1)}
          />
          <Stepper
            label="Letter spacing"
            value={settings.letterSpacing}
            range={LIMITS.letterSpacing}
            onChange={(letterSpacing) => update({ letterSpacing })}
            format={(v) => v.toFixed(2)}
          />
          <Stepper
            label="Word spacing"
            value={settings.wordSpacing}
            range={LIMITS.wordSpacing}
            onChange={(wordSpacing) => update({ wordSpacing })}
            format={(v) => v.toFixed(2)}
          />
        </View>
      </Card>
      <Card>
        <View style={pad}>
          <ToggleRow
            label="Reading ruler"
            value={settings.rulerEnabled}
            onChange={(rulerEnabled) => update({ rulerEnabled })}
          />
          <ChoiceGroup
            label="Ruler moves"
            value={settings.rulerMode}
            onChange={(rulerMode) => update({ rulerMode })}
            choices={RULER_MODES.map((value) => ({ value, label: RULER_MODE_LABELS[value] }))}
          />
          <Stepper
            label="Ruler height"
            value={settings.rulerHeight}
            range={LIMITS.rulerHeight}
            onChange={(rulerHeight) => update({ rulerHeight })}
            format={(v) => `${v}`}
          />
          <ToggleRow
            label="Show syllables on tapped words"
            value={settings.showSyllables}
            onChange={(showSyllables) => update({ showSyllables })}
          />
          <Stepper
            label="Reading aloud speed"
            value={settings.ttsRate}
            range={LIMITS.ttsRate}
            onChange={(ttsRate) => update({ ttsRate })}
            format={(v) => `${v.toFixed(1)} times`}
          />
        </View>
      </Card>
      <AppButton kind="quiet" label="Reset to defaults" onPress={reset} />
    </Screen>
  );
}
