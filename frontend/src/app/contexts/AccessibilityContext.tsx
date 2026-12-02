import { createContext, useContext, useState, useEffect, ReactNode } from 'react';

export interface AccessibilitySettings {
  fontSize: number;
  fontFamily: string;
  lineSpacing: number;
  letterSpacing: number;
  colorScheme: 'light' | 'dark' | 'highContrast' | 'beige';
  syllableSplitterEnabled: boolean;
  readingRulerEnabled: boolean;
  rulerHeight: number;
  rulerColor: string;
}

const defaultSettings: AccessibilitySettings = {
  fontSize: 22,
  fontFamily: 'Lexend',
  lineSpacing: 1.8,
  letterSpacing: 0.12,
  colorScheme: 'light',
  syllableSplitterEnabled: true,
  readingRulerEnabled: true,
  rulerHeight: 60,
  rulerColor: 'rgba(100, 150, 255, 0.2)',
};

interface AccessibilityContextType {
  settings: AccessibilitySettings;
  updateSettings: (newSettings: Partial<AccessibilitySettings>) => void;
  resetSettings: () => void;
}

const AccessibilityContext = createContext<AccessibilityContextType | undefined>(undefined);

export function AccessibilityProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    const saved = localStorage.getItem('accessibilitySettings');
    return saved ? JSON.parse(saved) : defaultSettings;
  });

  useEffect(() => {
    const root = document.documentElement;
    const fontFamily =
      settings.fontFamily === 'OpenDyslexic'
        ? 'var(--font-family-dyslexic)'
        : settings.fontFamily === 'Arial'
          ? 'Arial, sans-serif'
          : 'Lexend, Verdana, Arial, sans-serif';
    const previousValues = new Map<string, string>([
      ['--font-family-base', root.style.getPropertyValue('--font-family-base')],
      ['--reading-font-size', root.style.getPropertyValue('--reading-font-size')],
      ['--reading-line-spacing', root.style.getPropertyValue('--reading-line-spacing')],
      ['--reading-letter-spacing', root.style.getPropertyValue('--reading-letter-spacing')],
    ]);
    const previousTheme = root.getAttribute('data-theme');
    const previousFontFamily = root.getAttribute('data-font-family');

    localStorage.setItem('accessibilitySettings', JSON.stringify(settings));

    root.style.setProperty('--font-family-base', fontFamily);
    root.style.setProperty('--reading-font-size', `${settings.fontSize}px`);
    root.style.setProperty('--reading-line-spacing', settings.lineSpacing.toString());
    root.style.setProperty('--reading-letter-spacing', `${settings.letterSpacing}em`);
    root.setAttribute('data-theme', settings.colorScheme);
    root.setAttribute('data-font-family', settings.fontFamily);

    return () => {
      for (const [property, value] of previousValues) {
        if (value) {
          root.style.setProperty(property, value);
        } else {
          root.style.removeProperty(property);
        }
      }

      if (previousTheme === null) {
        root.removeAttribute('data-theme');
      } else {
        root.setAttribute('data-theme', previousTheme);
      }

      if (previousFontFamily === null) {
        root.removeAttribute('data-font-family');
      } else {
        root.setAttribute('data-font-family', previousFontFamily);
      }
    };
  }, [settings]);

  const updateSettings = (newSettings: Partial<AccessibilitySettings>) => {
    setSettings(prev => ({ ...prev, ...newSettings }));
  };

  const resetSettings = () => {
    setSettings(defaultSettings);
  };

  return (
    <AccessibilityContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </AccessibilityContext.Provider>
  );
}

export function useAccessibility() {
  const context = useContext(AccessibilityContext);
  if (!context) {
    throw new Error('useAccessibility must be used within AccessibilityProvider');
  }
  return context;
}
