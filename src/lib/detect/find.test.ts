import { describe, expect, it } from 'vitest';
import { covering, findText } from '#lib/detect/find';

const quad = [[0, 0]];
const pages = [{ text: 'Asha  asha@x.test Ashamed (A.B)', words: [{ start: 0, end: 4, quad }] }];
const values = (q: string, taken = [] as Parameters<typeof findText>[2]) =>
  findText(pages, q, taken).map((h) => h.value);

describe('find', () => {
  it('ignores case and skips longer words', () => expect(values('ASHA')).toEqual(['Asha', 'asha']));
  it('skips places already listed, but not drawn boxes', () => {
    expect(values('asha', [{ page: 1, start: 6, end: 17, kind: 'email' }])).toEqual(['Asha']);
    expect(values('asha', [{ page: 1, start: 0, end: 0, kind: 'manual' }])).toHaveLength(2);
  });
  it('treats symbols as plain text and refuses one letter', () => {
    expect(values('(A.B)')).toEqual(['(A.B)']);
    expect(values('a')).toEqual([]);
  });
  it('returns the boxes of the words it covers', () =>
    expect(covering(pages[0].words, 2, 3)).toEqual([quad]));
});
