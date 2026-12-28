import { describe, expect, it } from 'vitest';
import { textCopy } from '#lib/export/text';

const text = 'mail a@x.test or Asha Example';
const words = Array.from(text.matchAll(/\S+/g), (m) => ({
  start: m.index,
  end: m.index + m[0].length,
  quad: [
    [m.index, 0],
    [m.index + m[0].length, 1],
  ],
}));
const box = (kind: string, from: number, to: number, status = 'redact') => ({
  kind,
  status,
  page: 1,
  quads: [
    [
      [from, 0],
      [to, 1],
    ],
  ],
});

describe('text copy', () => {
  it('labels covered words once per box and leaves the rest', () => {
    const copy = textCopy([{ text, words }], [box('email', 5, 13), box('manual', 17, 29)]);
    expect(copy).toBe('mail [EMAIL] or [REDACTED]');
    expect(copy).not.toContain('Asha');
  });
  it('keeps kept words and notes pages with no text', () => {
    expect(
      textCopy(
        [
          { text, words },
          { text: '', words: [] },
        ],
        [box('email', 5, 13, 'keep')],
      ),
    ).toBe(`${text}\n\n[Page 2 was not scanned]`);
  });
  it('removes a whole word that a drawn box only clips', () => {
    // Heights of 10 and an overlap of 4 across the last word.
    const word = {
      start: 0,
      end: 7,
      quad: [
        [0, 0],
        [70, 10],
      ],
    };
    const clip = {
      kind: 'manual',
      status: 'redact',
      page: 1,
      quads: [
        [
          [0, 0],
          [20, 10],
        ],
      ],
    };
    expect(textCopy([{ text: 'Studies', words: [word] }], [clip])).toBe('[REDACTED]');
    const sliver = {
      ...clip,
      quads: [
        [
          [69, 0],
          [90, 10],
        ],
      ],
    };
    expect(textCopy([{ text: 'Studies', words: [word] }], [sliver])).toBe('Studies');
  });
});
