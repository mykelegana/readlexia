/** The help guide. It is bundled in the app, so it works offline (Feature 17). */
export interface HelpSection {
  readonly title: string;
  readonly body: string;
}

export const HELP_SECTIONS: readonly HelpSection[] = [
  {
    title: 'Welcome to Readlexia',
    body: 'Readlexia helps you read and practise sounds at your own pace. You do not need an account. Everything on this phone works without internet.',
  },
  {
    title: 'Read your way',
    body: 'In Settings, open Reading settings. You can change the font, text size, space between lines, letters and words, and the background colour. A preview shows each change straight away.',
  },
  {
    title: 'Practise in small steps',
    body: 'There are five skills, one after the other. A skill opens the next one when you know it well. There are no timers and no scores. If a word is hard, it comes back later in a gentle way.',
  },
  {
    title: 'Need help?',
    body: 'You can read this guide again at any time from Settings, under Help guide.',
  },
];
