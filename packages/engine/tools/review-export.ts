/**
 * Printable review checklist for the evaluator (Ms. Breiana Tampos), written to
 * docs/evaluator-review/ by scripts/export-review.ts. Pure functions: each returns the
 * text of one file.
 */
import { HIGH_FREQUENCY_WORDS } from '../src/data/high-frequency';
import { SYLLABLE_EXCEPTIONS } from '../src/data/syllable-exceptions';
import { DEFAULT_MASTERY_CONFIG } from '../src/mastery';
import { isVowelPhoneme, phonemeToIpa, toIpa } from '../src/phonemes';
import {
  pairingsIntroducedIn,
  SKILLS,
  TAUGHT_BLENDS,
  type SkillId,
  type SoundPairing,
} from '../src/skills';
import type { WordBank, WordBankItem, WordKind } from '../src/word-bank';
import { GOLDEN_SYLLABLES } from './golden-syllables';

const BOXES = '☐ Approve ☐ Edit ☐ Reject';

const KIND_TITLES: Readonly<Record<WordKind, string>> = {
  real: 'Real words',
  pseudo: 'Pseudo-words (made-up words for the decoding check)',
  'high-frequency': 'High-frequency words',
};

const TYPE_NAMES: Readonly<Record<string, string>> = {
  closed: 'closed',
  open: 'open',
  'silent-e': 'silent-e',
  'vowel-team': 'vowel team',
  'r-controlled': 'r-controlled',
  'consonant-le': 'consonant-le',
};

/** Graphemes as a learner sees them: "m · a_e · k" (the e of a split vowel is not repeated). */
export function graphemeText(item: WordBankItem): string {
  return item.graphemes
    .filter((g) => !(g.split !== undefined && g.phonemes.length === 0))
    .map((g) => g.split ?? g.text)
    .join(' · ');
}

/** Sounds per grapheme in IPA: "/m/ /eɪ/ /k/"; silent letters are shown as "(silent)". */
export function soundsText(item: WordBankItem): string {
  return item.graphemes
    .filter((g) => !(g.split !== undefined && g.phonemes.length === 0))
    .map((g) =>
      g.phonemes.length === 0 ? `${g.text} (silent)` : `/${g.phonemes.map(phonemeToIpa).join('')}/`,
    )
    .join(' ');
}

export function wholeWordIpa(item: WordBankItem): string {
  return toIpa(item.graphemes.flatMap((g) => g.phonemes));
}

export function typesText(item: WordBankItem): string {
  return item.syllableTypes === null
    ? '(exception word, no types)'
    : item.syllableTypes.map((t) => TYPE_NAMES[t] as string).join(' + ');
}

/** Pairing sounds in IPA; unstressed-only pairings, units and -le use their weak form (ə). */
function pairingSounds(pairing: SoundPairing): string {
  if (pairing.phonemes.length === 0) return '(silent)';
  const weak =
    pairing.stress === 'unstressed' ||
    pairing.vowel?.shape === 'unit' ||
    pairing.vowel?.shape === 'consonant-le';
  const stress = weak ? '0' : '1';
  const ipa = pairing.phonemes.map((p) => phonemeToIpa(isVowelPhoneme(p) ? `${p}${stress}` : p));
  return `/${ipa.join('')}/`;
}

function pairingNote(pairing: SoundPairing): string {
  const notes: string[] = [];
  if (pairing.stress) notes.push(`${pairing.stress} syllables only`);
  const context = pairing.context;
  if (context?.before) notes.push(`before ${context.before.join(', ')}`);
  if (context?.after) notes.push(`after ${context.after.join(', ')}`);
  if (context?.afterConsonant) notes.push('after a consonant');
  if (context?.end === 'word') notes.push('at the end of a word');
  if (context?.end === 'word-or-s') notes.push('at the end of a word (or before a final s)');
  if (context?.end === 'word-s-or-d') notes.push('at the end of a word (or before a final s or d)');
  return notes.join('; ');
}

function itemsOf(bank: WordBank, skillId: SkillId, kind: WordKind): WordBankItem[] {
  return bank.items.filter((i) => i.skillId === skillId && i.kind === kind);
}

function markdownRow(cells: readonly string[]): string {
  return `| ${cells.map((c) => c.replace(/\|/g, '\\|')).join(' | ')} |`;
}

export function renderReviewReadme(bank: WordBank): string {
  const counts = SKILLS.map((skill) => {
    const n = (kind: WordKind): number => itemsOf(bank, skill.id, kind).length;
    return markdownRow([
      String(skill.id),
      skill.name,
      String(n('real')),
      String(n('pseudo')),
      String(n('high-frequency')),
    ]);
  });
  return [
    '# Readlexia content review',
    '',
    'For: Ms. Breiana Tampos, Licensed Occupational Therapist (evaluator)',
    '',
    'Readlexia only shows practice words to learners after you approve them. Everything in',
    'this folder is a draft written by the development team. Nothing here has been',
    'approved yet; every item is marked "pending".',
    '',
    '## What to review',
    '',
    '1. `skill-order.md`: the five skills in order, and the letter patterns and sounds each',
    '   skill teaches.',
    `2. \`word-bank-v${bank.contentVersion}.md\` (or the printable \`word-bank-v${bank.contentVersion}.html\`): every word, pseudo-word`,
    '   and high-frequency word, with its letter patterns, sounds, syllables and syllable',
    '   types.',
    '3. `high-frequency-words.md`: the sight words allowed at each level.',
    '4. `syllable-exceptions.md` and `golden-syllables.md`: how the app splits words into',
    '   syllables.',
    '',
    '## How to mark items',
    '',
    `Each row has the boxes ${BOXES}. Tick one box per row. For "Edit", write the`,
    'change in the Notes column (for example a different syllable split or a different',
    'skill). You can also write general comments at the end of each file.',
    '',
    'After the review, the team enters your decisions in the Admin Area of the app. Only',
    'approved items reach learners. Every change raises the content version, and the app',
    'downloads the newest approved version when it syncs.',
    '',
    '## How the sounds are written',
    '',
    'Sounds are written in IPA between slashes, for example /k/ /æ/ /t/ for "cat". Real',
    'words take their sounds from the CMU Pronouncing Dictionary (American English). The',
    'sounds of pseudo-words were written by the team from the sound each letter pattern is',
    'taught to make. Where a Philippine English pronunciation differs, please note it.',
    '',
    '## Counts in this version',
    '',
    markdownRow(['Skill', 'Name', 'Real words', 'Pseudo-words', 'High-frequency words']),
    markdownRow(['---', '---', '---', '---', '---']),
    ...counts,
    '',
    `Content version: ${bank.contentVersion}`,
    '',
  ].join('\n');
}

export function renderSkillOrder(): string {
  const lines = [
    '# Skill order and letter patterns (draft, pending review)',
    '',
    'For: Ms. Breiana Tampos (evaluator). Each skill opens after the one before it is',
    'mastered. Please confirm the order, the patterns in each skill, and the example words.',
    '',
  ];
  for (const skill of SKILLS) {
    const shape = skill.shape;
    lines.push(
      `## Skill ${skill.id}: ${skill.name}`,
      '',
      skill.description,
      '',
      `- Longest word allowed in passages: ${shape.maxSyllables === null ? 'any length' : `${shape.maxSyllables} syllable${shape.maxSyllables === 1 ? '' : 's'}`}`,
      `- Consonant blends (st, bl, str): ${shape.blends ? 'allowed' : 'not yet'}`,
      `- Prefixes and suffixes (un-, -ing): ${shape.affixes ? 'allowed' : 'not yet (plural -s only)'}`,
      '',
      `Decision for the skill as a whole: ${BOXES}`,
      '',
      markdownRow(['Pattern', 'Sound', 'Example', 'Rule', 'Decision', 'Notes']),
      markdownRow(['---', '---', '---', '---', '---', '---']),
    );
    for (const pairing of pairingsIntroducedIn(skill.id)) {
      lines.push(
        markdownRow([
          pairing.grapheme,
          pairingSounds(pairing),
          pairing.example,
          pairingNote(pairing),
          BOXES,
          ' ',
        ]),
      );
    }
    if (skill.id === 2) {
      lines.push('', `Blends taught in this skill: ${TAUGHT_BLENDS.join(', ')}.`);
    }
    lines.push('');
  }
  const mastery = DEFAULT_MASTERY_CONFIG;
  lines.push(
    '## How a skill is mastered (for information)',
    '',
    `A skill counts as mastered when the app's estimate that the learner knows it reaches ${mastery.threshold}`,
    `(after at least ${mastery.minAnswersBeforeCheck} answers) and the learner then reads at least`,
    `${mastery.checkPassCount} of ${mastery.checkSize} new pseudo-words correctly. If the check is not passed, practice`,
    `continues and a new check comes after ${mastery.answersBetweenChecks} more answers. These are starting settings that`,
    'the team tunes during testing.',
    '',
    'General comments:',
    '',
  );
  return lines.join('\n');
}

export function renderWordBankMarkdown(bank: WordBank): string {
  const lines = [
    `# Word bank, content version ${bank.contentVersion} (draft, pending review)`,
    '',
    'For: Ms. Breiana Tampos (evaluator). Sounds are in IPA; "·" separates letter patterns',
    'and "-" separates syllables.',
    '',
  ];
  for (const skill of SKILLS) {
    lines.push(`## Skill ${skill.id}: ${skill.name}`, '');
    for (const kind of ['real', 'pseudo', 'high-frequency'] as const) {
      const items = itemsOf(bank, skill.id, kind);
      lines.push(
        `### ${KIND_TITLES[kind]} (${items.length})`,
        '',
        markdownRow([
          'Word',
          'Letter patterns',
          'Sounds',
          'Syllables',
          'Syllable types',
          'Decision',
          'Notes',
        ]),
        markdownRow(['---', '---', '---', '---', '---', '---', '---']),
        ...items.map((item) =>
          markdownRow([
            item.word,
            graphemeText(item),
            soundsText(item),
            item.syllables.join('-'),
            typesText(item),
            BOXES,
            ' ',
          ]),
        ),
        '',
      );
    }
  }
  lines.push('General comments:', '');
  return lines.join('\n');
}

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderWordBankHtml(bank: WordBank): string {
  const sections = SKILLS.map((skill) => {
    const tables = (['real', 'pseudo', 'high-frequency'] as const).map((kind) => {
      const items = itemsOf(bank, skill.id, kind);
      const rows = items
        .map(
          (item) =>
            `<tr><td class="word">${escapeHtml(item.word)}</td><td>${escapeHtml(graphemeText(item))}</td>` +
            `<td>${escapeHtml(soundsText(item))}</td><td>${escapeHtml(item.syllables.join('-'))}</td>` +
            `<td>${escapeHtml(typesText(item))}</td><td class="boxes">${BOXES}</td><td class="notes"></td></tr>`,
        )
        .join('\n');
      return (
        `<h3>${escapeHtml(KIND_TITLES[kind])} (${items.length})</h3>\n<table>\n` +
        '<thead><tr><th>Word</th><th>Letter patterns</th><th>Sounds</th><th>Syllables</th>' +
        '<th>Syllable types</th><th>Decision</th><th>Notes</th></tr></thead>\n' +
        `<tbody>\n${rows}\n</tbody>\n</table>`
      );
    });
    return `<section>\n<h2>Skill ${skill.id}: ${escapeHtml(skill.name)}</h2>\n${tables.join('\n')}\n</section>`;
  });
  return [
    '<!DOCTYPE html>',
    '<html lang="en">',
    '<head>',
    '<meta charset="utf-8">',
    `<title>Readlexia word bank v${bank.contentVersion}: review checklist</title>`,
    '<style>',
    'body { font-family: Arial, Helvetica, sans-serif; font-size: 11pt; margin: 1.5cm; color: #222; }',
    'h1 { font-size: 16pt; } h2 { font-size: 14pt; margin-top: 1.2em; } h3 { font-size: 12pt; }',
    'table { border-collapse: collapse; width: 100%; margin-bottom: 1em; }',
    'th, td { border: 1px solid #999; padding: 4px 6px; text-align: left; vertical-align: top; }',
    'th { background: #eee; } td.word { font-weight: bold; } td.boxes { white-space: nowrap; }',
    'td.notes { min-width: 8em; } tr { page-break-inside: avoid; }',
    'section { page-break-before: always; } section:first-of-type { page-break-before: auto; }',
    '</style>',
    '</head>',
    '<body>',
    `<h1>Readlexia word bank, content version ${bank.contentVersion}: review checklist</h1>`,
    '<p>For: Ms. Breiana Tampos, Licensed Occupational Therapist (evaluator). Every item is a',
    'draft and pending your review. Tick one box per row; write changes in Notes. Sounds are in',
    'IPA; "·" separates letter patterns and "-" separates syllables.</p>',
    ...sections,
    '<h2>General comments</h2>',
    '<div style="border: 1px solid #999; height: 8cm;"></div>',
    '</body>',
    '</html>',
    '',
  ].join('\n');
}

export function renderHighFrequency(): string {
  const lines = [
    '# High-frequency words per level (draft, pending review)',
    '',
    'For: Ms. Breiana Tampos (evaluator). These are common words a learner needs at each',
    'level but cannot sound out yet with the patterns taught so far. AI-made passages may',
    'use the words of the current level and all earlier levels. The app tests that each',
    'word is really needed: none of them can be sounded out at its own level.',
    '',
  ];
  for (const skill of SKILLS) {
    lines.push(
      `## Level ${skill.id}: ${skill.name}`,
      '',
      markdownRow(['Word', 'Decision', 'Notes']),
      markdownRow(['---', '---', '---']),
      ...HIGH_FREQUENCY_WORDS[skill.id].map((word) => markdownRow([word, BOXES, ' '])),
      '',
    );
  }
  lines.push('Words to add:', '');
  return lines.join('\n');
}

export function renderSyllableExceptions(): string {
  return [
    '# Syllable exceptions (draft, pending review)',
    '',
    'For: Ms. Breiana Tampos (evaluator). The app splits words into syllables with rules.',
    'These words do not follow the rules, so their splits are written by hand.',
    '',
    markdownRow(['Word', 'Split', 'Decision', 'Notes']),
    markdownRow(['---', '---', '---', '---']),
    ...Object.entries(SYLLABLE_EXCEPTIONS).map(([word, parts]) =>
      markdownRow([word, parts.join('-'), BOXES, ' ']),
    ),
    '',
    'Words to add:',
    '',
  ].join('\n');
}

const RULE_TITLES: Readonly<Record<string, string>> = {
  'audit-9.1': 'Words the old web version split wrongly',
  'one-syllable': 'One-syllable words (no split)',
  'vc-cv': 'Two consonants between vowels: split between them (rab-bit, nap-kin)',
  'vc-v': 'One consonant after a short, stressed vowel: it stays with that vowel (cab-in)',
  'v-cv': 'One consonant after a long vowel: it starts the next syllable (ro-bot)',
  'v-v': 'Two vowel sounds side by side: split between them (li-on)',
  'blend-kept': 'Blends stay together (hun-dred, se-cret)',
  'cluster-split': 'Three or more consonants (sand-wich, mon-ster)',
  doubled: 'Doubled letters split (kit-ten)',
  'consonant-le': 'Consonant-le: the consonant joins -le (ta-ble), but ck stays (pick-le)',
  'silent-e': 'Silent-e syllables',
  'vowel-team': 'Vowel teams stay together',
  'r-controlled': 'R-controlled vowels stay together',
  'y-as-vowel': 'Y as a vowel',
  prefix: 'Prefixes',
  suffix: 'Suffixes',
  compound: 'Compound words',
  unit: 'Endings read as one syllable (-tion, -ture, -sion, -ous)',
  multisyllable: 'Longer words',
  exception: 'Exceptions (split by hand)',
};

export function renderGoldenSyllables(): string {
  const lines = [
    '# Syllable split reference list (draft, pending review)',
    '',
    `For: Ms. Breiana Tampos (evaluator). The app must split all ${GOLDEN_SYLLABLES.length} words below exactly`,
    'as shown; an automatic test checks this. The splits follow the rules used to teach',
    'decoding, which differ from dictionary hyphenation in places (lem-on, not le-mon).',
    'Two conventions to check: -er and -y endings follow the consonant rules (tea-cher,',
    'rai-ny), and a short vowel keeps the next consonant only when it is stressed',
    '(cab-in, but ba-nan-a). Please mark any split you would teach differently.',
    '',
  ];
  const rules = [...new Set(GOLDEN_SYLLABLES.map((e) => e.rule))];
  for (const rule of rules) {
    const entries = GOLDEN_SYLLABLES.filter((e) => e.rule === rule);
    lines.push(
      `## ${RULE_TITLES[rule] as string} (${entries.length})`,
      '',
      entries.map((e) => e.split).join(', '),
      '',
    );
  }
  lines.push('Splits to change:', '');
  return lines.join('\n');
}

export interface ReviewFile {
  readonly name: string;
  readonly content: string;
}

/** Every file of docs/evaluator-review/. */
export function renderReviewFiles(bank: WordBank): ReviewFile[] {
  return [
    { name: 'README.md', content: renderReviewReadme(bank) },
    { name: 'skill-order.md', content: renderSkillOrder() },
    { name: `word-bank-v${bank.contentVersion}.md`, content: renderWordBankMarkdown(bank) },
    { name: `word-bank-v${bank.contentVersion}.html`, content: renderWordBankHtml(bank) },
    { name: 'high-frequency-words.md', content: renderHighFrequency() },
    { name: 'syllable-exceptions.md', content: renderSyllableExceptions() },
    { name: 'golden-syllables.md', content: renderGoldenSyllables() },
  ];
}
