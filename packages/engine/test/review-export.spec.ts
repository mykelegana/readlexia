import { WORD_BANK_V1 } from '../src/data/word-bank-v1';
import type { WordBankItem } from '../src/word-bank';
import {
  escapeHtml,
  graphemeText,
  renderGoldenSyllables,
  renderHighFrequency,
  renderReviewFiles,
  renderReviewReadme,
  renderSkillOrder,
  renderSyllableExceptions,
  renderWordBankHtml,
  renderWordBankMarkdown,
  soundsText,
  typesText,
  wholeWordIpa,
} from '../tools/review-export';

const find = (key: string): WordBankItem =>
  WORD_BANK_V1.items.find((i) => i.key === key) as WordBankItem;

describe('evaluator review checklist', () => {
  it('shows graphemes, sounds and types the way a teacher reads them', () => {
    const make = find('s3-make');
    expect(graphemeText(make)).toBe('m · a_e · k');
    expect(soundsText(make)).toBe('/m/ /eɪ/ /k/');
    expect(wholeWordIpa(make)).toBe('/meɪk/');
    expect(typesText(find('s3-table'))).toBe('open + consonant-le');
    expect(typesText(find('s5-wednesday'))).toBe('(exception word, no types)');
    expect(soundsText(find('s5-wednesday'))).toContain('d (silent)');
  });

  it('writes every file, addressed to the evaluator, with decision boxes', () => {
    const files = renderReviewFiles(WORD_BANK_V1);
    expect(files.map((f) => f.name)).toEqual([
      'README.md',
      'skill-order.md',
      'word-bank-v1.md',
      'word-bank-v1.html',
      'high-frequency-words.md',
      'syllable-exceptions.md',
      'golden-syllables.md',
    ]);
    for (const file of files) {
      expect(file.content).toContain('Ms. Breiana Tampos');
      expect(file.content.endsWith('\n')).toBe(true);
    }
  });

  it('lists every word bank item once in the markdown and the HTML', () => {
    const markdown = renderWordBankMarkdown(WORD_BANK_V1);
    const html = renderWordBankHtml(WORD_BANK_V1);
    expect(markdown.split('\n').filter((l) => l.includes('☐ Approve'))).toHaveLength(
      WORD_BANK_V1.items.length,
    );
    expect(html.match(/<tr><td class="word">/g)).toHaveLength(WORD_BANK_V1.items.length);
    expect(html.startsWith('<!DOCTYPE html>')).toBe(true);
  });

  it('describes each skill with its patterns, rules and mastery settings', () => {
    const text = renderSkillOrder();
    expect(text).toContain('## Skill 1: Short vowels and simple words');
    expect(text).toContain('| sh | /ʃ/ |');
    expect(text).toContain('| a_e | /eɪ/ | make |');
    expect(text).toContain('Blends taught in this skill: bl, cl');
    expect(text).toContain('unstressed syllables only');
    expect(text).toContain('at the end of a word (or before a final s)');
    expect(text).toContain('at the end of a word (or before a final s or d)');
    expect(text).toContain('after a consonant');
    expect(text).toContain('before k');
    expect(text).toContain('after c, g');
    expect(text).toContain('| le | /əl/ | table |');
    expect(text).toContain('| tion | /ʃən/ |');
    expect(text).toContain('| e | (silent) |');
    expect(text).toContain('Longest word allowed in passages: any length');
    expect(text).toContain('Longest word allowed in passages: 2 syllables');
    expect(text).toContain('4 of 5 new pseudo-words');
  });

  it('lists high-frequency words, exceptions and the golden splits', () => {
    expect(renderHighFrequency()).toContain('| said | ☐ Approve ☐ Edit ☐ Reject |   |');
    expect(renderSyllableExceptions()).toContain('| wednesday | wednes-day |');
    const golden = renderGoldenSyllables();
    expect(golden).toContain('beau-ti-ful');
    expect(golden).toContain('## Words the old web version split wrongly');
    expect(golden).not.toContain('undefined');
    expect(renderReviewReadme(WORD_BANK_V1)).toContain(
      '| 1 | Short vowels and simple words | 100 |',
    );
  });

  it('escapes HTML and table pipes', () => {
    expect(escapeHtml('<a href="x">&</a>')).toBe('&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
  });
});
