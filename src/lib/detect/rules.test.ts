import { describe, expect, it } from 'vitest';
import { detect, luhn } from '#lib/detect/rules';

const found = (s: string) => detect(s).map((m) => [m.kind, m.value]);

describe('rules', () => {
  it('checks the card checksum', () => {
    expect(luhn('4111111111111111')).toBe(true);
    expect(luhn('4111111111111112')).toBe(false);
  });
  it('finds each kind in reading order', () => {
    expect(found('a.b@example.test, +977 980-0000000, 4111 1111 1111 1111.')).toEqual([
      ['email', 'a.b@example.test'],
      ['phone', '+977 980-0000000'],
      ['card', '4111 1111 1111 1111'],
    ]);
  });
  it('ignores dates, short numbers and over-long numbers', () => {
    expect(found('room 12345, 12345678901234567890')).toEqual([]);
  });
  it('finds web addresses without the closing full stop', () => {
    expect(found('See https://example.test/a, www.example.org and linkedin.com/in/asha.')).toEqual([
      ['url', 'https://example.test/a'],
      ['url', 'www.example.org'],
      ['url', 'linkedin.com/in/asha'],
    ]);
  });
  it('finds dates in common formats', () => {
    for (const d of [
      '2004-03-12',
      '12/03/2004',
      '03/25/2004',
      '12 March 2004',
      '1st Aug, 2004',
      'March 12, 2004',
    ])
      expect(found(`Born ${d}.`)).toEqual([['date', d]]);
  });
  it('rejects days that do not exist', () => {
    expect(found('31/02/2004 and 31 April 2004')).toEqual([]);
  });
  it('takes only the number after an ID label', () => {
    expect(found('Student ID: BW-024819')).toEqual([['id', 'BW-024819']]);
    expect(found('Account 0000 1234 5678')).toEqual([['id', '0000 1234 5678']]);
    expect(found('Roll No. CS-2023-045')).toEqual([['id', 'CS-2023-045']]);
  });
  it('does not treat ordinary words as ID numbers', () => {
    expect(found('Account holder, Student 2024, Identity card')).toEqual([]);
  });
  it('takes a name from a Name label and stops at the next label', () => {
    expect(found('Full Name: Asha Example Account holder')).toEqual([['person', 'Asha Example']]);
  });
  it('ignores file names and lower-case text after the label', () => {
    expect(found('File name: Report and name: not given')).toEqual([]);
  });
});
