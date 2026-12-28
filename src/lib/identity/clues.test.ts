import { describe, expect, it } from 'vitest';
import { findClues, visibleClues } from '#lib/identity/clues';

const page = (text: string) => ({
  text,
  words: Array.from(text.matchAll(/\S+/g), (m) => ({
    start: m.index,
    end: m.index + m[0].length,
    quad: [
      [m.index, 0],
      [m.index + m[0].length, 1],
    ],
  })),
});
const resume = page(
  'Studies at Example College, class of 2027.\nWorks at Sample Labs as intern in Pokhara. Born 12 March 2004. City: Damak',
);
const clues = findClues([resume]);

describe('identity', () => {
  it('finds each kind of clue', () => {
    expect(clues.map((c) => [c.category, c.value])).toEqual([
      ['institution', 'Example College'],
      ['employer', 'Sample Labs'],
      ['study year', '2027'],
      ['birth', '12 March 2004'],
      ['town', 'Damak'],
      ['town', 'Pokhara'],
      ['job title', 'intern'],
    ]);
  });
  it('drops a clue only when it is fully under a redacted box', () => {
    const c = clues[0];
    expect(visibleClues([c], [{ page: 1, status: 'redact', quads: c.quads }])).toEqual([]);
    expect(visibleClues([c], [{ page: 1, status: 'redact', quads: [c.quads[0]] }])).toEqual([c]);
    expect(visibleClues([c], [{ page: 1, status: 'keep', quads: c.quads }])).toEqual([c]);
    expect(visibleClues([c], [{ page: 2, status: 'redact', quads: c.quads }])).toEqual([c]);
  });
});
