import { describe, expect, it } from 'vitest';
import { pdfName } from '#lib/export/filename';

describe('file name', () => {
  it('adds .pdf once', () => {
    expect(pdfName('my bill')).toBe('my bill.pdf');
    expect(pdfName('my bill.PDF')).toBe('my bill.pdf');
  });
  it('removes characters a file name cannot have', () => expect(pdfName('../a:b?c')).toBe('abc.pdf'));
  it('falls back to a neutral name', () => expect(pdfName('  .pdf ')).toBe('redacted.pdf'));
});
