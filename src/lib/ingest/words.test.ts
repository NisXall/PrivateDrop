import { describe, expect, it } from 'vitest';
import { corners, shortfall, splitRun } from '#lib/ingest/words';

const mono = (s: string) => s.length; // every character equally wide
const run = { str: 'ab  cde', transform: [10, 0, 0, 10, 100, 50], width: 70 };

describe('splitRun', () => {
  it('places each word by its share of the run', () => {
    expect(splitRun(run, mono).map((w) => [w.text, w.x0, w.x1])).toEqual([
      ['ab', 0, 20],
      ['cde', 40, 70],
    ]);
  });
  it('returns nothing for empty or zero-width runs', () => {
    expect(splitRun({ ...run, str: '' }, mono)).toEqual([]);
    expect(splitRun({ ...run, width: 0 }, mono)).toEqual([]);
  });
});

describe('corners', () => {
  it('pads a horizontal word on every side', () => {
    const [w] = splitRun(run, mono);
    expect(corners(w, run.transform)).toEqual([
      [98.5, 46],
      [121.5, 46],
      [121.5, 60.5],
      [98.5, 60.5],
    ]);
  });
  it('follows rotated text', () => {
    const t = [0, 10, -10, 0, 100, 50];
    const [w] = splitRun({ ...run, transform: t }, mono);
    expect(corners(w, t)[0]).toEqual([104, 48.5]);
  });
});

describe('shortfall', () => {
  const found = splitRun(run, mono);
  it('is zero when the padded box covers the word', () => {
    expect(shortfall({ text: 'cde', x0: 139, x1: 171, y: 50 }, found)).toBe(0);
  });
  it('reports the uncovered length on either side', () => {
    expect(shortfall({ text: 'cde', x0: 136, x1: 170, y: 50 }, found)).toBe(2.5);
    expect(shortfall({ text: 'cde', x0: 140, x1: 175, y: 50 }, found)).toBe(3.5);
  });
  it('fails a word that was not found on that line', () => {
    expect(shortfall({ text: 'cde', x0: 140, x1: 170, y: 90 }, found)).toBe(Infinity);
  });
});
