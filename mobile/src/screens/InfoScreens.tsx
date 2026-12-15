import React from 'react';

import { Card, CardRow } from '../components/Card';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';
import { HELP_SECTIONS } from '../content/help';
import { runEngineCheck } from '../engine/engineCheck';
import { CMUDICT_SUBSET_INFO } from '@readlexia/engine';

export function HelpScreen() {
  return (
    <Screen edges={{ top: false }}>
      {HELP_SECTIONS.map((section) => (
        <Card key={section.title}>
          <CardRow title={section.title} subtitle={section.body} />
        </Card>
      ))}
    </Screen>
  );
}

export function FeedbackScreen() {
  return (
    <Screen edges={{ top: false }}>
      <ThemedText variant="heading">Send feedback</ThemedText>
      <ThemedText>
        The feedback form is not built yet. It will let you write to the team, with or without an
        account, and it will work offline.
      </ThemedText>
    </Screen>
  );
}

export function AccountScreen() {
  return (
    <Screen edges={{ top: false }}>
      <ThemedText variant="heading">Account</ThemedText>
      <ThemedText>
        An account is optional. It will only be used to save your progress to our server. The app is
        not connected to the server yet, so everything stays on this phone.
      </ThemedText>
    </Screen>
  );
}

export function AboutScreen() {
  return (
    <Screen edges={{ top: false }}>
      <ThemedText variant="heading">About Readlexia</ThemedText>
      <ThemedText>
        A reading and phonics practice app for people with dyslexia. A capstone project of Cavite
        State University, Imus Campus.
      </ThemedText>
      <ThemedText variant="heading">Licences</ThemedText>
      <Card>
        <CardRow title="OpenDyslexic" subtitle="SIL Open Font Licence 1.1" />
        <CardRow title="Lexend" subtitle="SIL Open Font Licence 1.1" />
        <CardRow title="Atkinson Hyperlegible" subtitle="SIL Open Font Licence 1.1" />
        <CardRow
          title="CMU Pronouncing Dictionary"
          subtitle={`Copyright (C) 1993-2015 Carnegie Mellon University. All rights reserved. Used under its BSD-style licence (${CMUDICT_SUBSET_INFO.words} words).`}
        />
      </Card>
    </Screen>
  );
}

/** Debug builds only: shows that the shared engine runs inside the app. */
export function EngineCheckScreen() {
  const result = runEngineCheck();
  return (
    <Screen edges={{ top: false }}>
      <ThemedText variant="heading">Engine check</ThemedText>
      <Card>
        <CardRow title="Skills" subtitle={`${result.skillCount}`} />
        <CardRow
          title="Word bank"
          subtitle={`version ${result.bankVersion}, ${result.bankItems} items`}
        />
        <CardRow
          title={`Syllables: ${result.split.word}`}
          subtitle={`${result.split.syllables.join('-')} (${result.split.types.length === 0 ? 'from the exceptions list' : result.split.types.join(', ')})`}
        />
        <CardRow
          title="BKT update"
          subtitle={`${result.bkt.before.toFixed(2)} to ${result.bkt.after.toFixed(4)} after a correct answer`}
        />
        {result.passages.map((p) => (
          <CardRow
            key={p.text}
            title={p.decodable ? 'Passage accepted' : 'Passage rejected'}
            subtitle={p.decodable ? p.text : `${p.text} (${p.failed.join(', ')})`}
          />
        ))}
      </Card>
    </Screen>
  );
}
