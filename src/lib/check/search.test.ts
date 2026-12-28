import { describe, expect, it } from 'vitest';
import { searchLeftovers } from '#lib/check/search';

const square = (x: number, y: number) => [
  [x, y],
  [x + 10, y],
  [x + 10, y + 2],
  [x, y + 2],
];
const page = (text: string, x = 31, y = 10) => ({
  text,
  words: [{ start: 0, end: text.length, quad: square(x, y) }],
});
const removed = [{ page: 1, value: 'asha@example.test', corners: square(20, 10) }];

describe('OCR search', () => {
  it('fails when the whole value can still be read', () => {
    expect(searchLeftovers([page('Asha@Example.test', 70, 80)], removed, []).failed).toBe(true);
  });
  it('fails when the end of the value shows beside its box', () => {
    expect(searchLeftovers([page('test')], removed, []).failed).toBe(true);
  });
  it('ignores the same letters far from the box', () => {
    expect(searchLeftovers([page('test', 31, 60)], removed, []).failed).toBe(false);
  });
  it('skips short values and values kept elsewhere', () => {
    const short = [{ page: 1, value: 'ab', corners: square(0, 0) }];
    expect(searchLeftovers([page('ab')], short, [])).toEqual({ failed: false, searched: 0, skipped: 1 });
    expect(searchLeftovers([page('x')], removed, ['asha@example.test']).skipped).toBe(1);
  });
});
