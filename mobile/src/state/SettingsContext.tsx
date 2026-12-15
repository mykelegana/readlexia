import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { saveSettings } from '../db/repositories/settings';
import type { SqlDatabase } from '../db/sql';
import { DEFAULT_SETTINGS, normalizeSettings, type ReadingSettings } from '../settings/model';
import { ThemeProvider } from '../theme/ThemeContext';

export interface SettingsApi {
  readonly settings: ReadingSettings;
  readonly update: (change: Partial<ReadingSettings>) => void;
  readonly reset: () => void;
  /** Set when the last save to the phone's storage failed; the settings still apply for now. */
  readonly saveFailed: boolean;
}

const SettingsContext = createContext<SettingsApi | null>(null);
const DatabaseContext = createContext<SqlDatabase | null>(null);

export function useSettings(): SettingsApi {
  const api = useContext(SettingsContext);
  if (api === null) throw new Error('useSettings must be used inside SettingsProvider');
  return api;
}

export function useDatabase(): SqlDatabase {
  const db = useContext(DatabaseContext);
  if (db === null) throw new Error('useDatabase must be used inside SettingsProvider');
  return db;
}

interface Props {
  db: SqlDatabase;
  initial: ReadingSettings;
  children: ReactNode;
}

/**
 * Holds the reading settings for the whole app, saves each change to SQLite, and applies the
 * chosen background to every screen through ThemeProvider.
 */
export function SettingsProvider({ db, initial, children }: Props) {
  const [settings, setSettings] = useState<ReadingSettings>(initial);
  const [saveFailed, setSaveFailed] = useState(false);
  const latest = useRef(initial);
  // Saves run one after another, so an older save can never overwrite a newer one.
  const queue = useRef<Promise<void>>(Promise.resolve());

  const apply = useCallback(
    (next: ReadingSettings) => {
      latest.current = next;
      setSettings(next);
      queue.current = queue.current
        .then(() => saveSettings(db, next))
        .then(() => setSaveFailed(false))
        .catch((error: unknown) => {
          console.error('Saving reading settings failed', error);
          setSaveFailed(true);
        });
    },
    [db],
  );

  const update = useCallback(
    (change: Partial<ReadingSettings>) =>
      apply(normalizeSettings({ ...latest.current, ...change })),
    [apply],
  );
  const reset = useCallback(() => apply(DEFAULT_SETTINGS), [apply]);
  const api = useMemo<SettingsApi>(
    () => ({ settings, update, reset, saveFailed }),
    [settings, update, reset, saveFailed],
  );

  return (
    <DatabaseContext.Provider value={db}>
      <SettingsContext.Provider value={api}>
        <ThemeProvider theme={settings.backgroundTheme}>{children}</ThemeProvider>
      </SettingsContext.Provider>
    </DatabaseContext.Provider>
  );
}
