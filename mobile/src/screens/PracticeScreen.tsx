import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';

import { AppButton } from '../components/AppButton';
import { Card, CardRow } from '../components/Card';
import { Screen } from '../components/Screen';
import { ThemedText } from '../components/ThemedText';
import { INCLUDE_PENDING_CONTENT } from '../config';
import { loadSkillPath, type SkillPathEntry } from '../db/repositories/content';
import { useDatabase } from '../state/SettingsContext';

const STATUS_TEXT: Record<SkillPathEntry['status'], string> = {
  locked: 'Locked',
  practicing: 'Practising',
  mastered: 'Mastered',
  review: 'Review',
};

/** The skill path: locked, practising, mastered or review. No scores and no charts. */
export function PracticeScreen() {
  const db = useDatabase();
  const [path, setPath] = useState<SkillPathEntry[] | null>(null);
  const [error, setError] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      let active = true;
      loadSkillPath(db, INCLUDE_PENDING_CONTENT)
        .then((entries) => {
          if (active) setPath(entries);
        })
        .catch((e: unknown) => {
          console.error('Could not load the skill path', e);
          if (active) setError(true);
        });
      return () => {
        active = false;
      };
    }, [db]),
  );

  return (
    <Screen>
      <ThemedText variant="title" accessibilityRole="header">
        Practice
      </ThemedText>
      <AppButton
        label="Continue"
        onPress={() =>
          setMessage('Practice exercises are coming in a later update. Your skills are ready.')
        }
      />
      {message !== null ? <ThemedText muted>{message}</ThemedText> : null}
      {error ? (
        <ThemedText>We could not load your skills. Please close and open the app again.</ThemedText>
      ) : null}
      {path !== null && path.length === 0 ? (
        <ThemedText>
          The practice words are being checked by our reviewer. They will appear here once approved.
        </ThemedText>
      ) : null}
      {path !== null && path.length > 0 ? (
        <Card>
          {path.map((entry) => (
            <CardRow
              key={entry.skillId}
              title={`${entry.skillId}. ${entry.name}`}
              subtitle={
                entry.reviewStatus === 'pending'
                  ? `${entry.description} (draft, for testing only)`
                  : entry.description
              }
              note={STATUS_TEXT[entry.status]}
            />
          ))}
        </Card>
      ) : null}
    </Screen>
  );
}
