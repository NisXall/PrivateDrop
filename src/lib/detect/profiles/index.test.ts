import { describe, expect, it } from 'vitest';
import { findForProfile, type Profile } from '#lib/detect/profiles/index';

const got = (text: string, profile: Profile) => {
  const words = Array.from(text.matchAll(/\S+/g), (m) => ({
    start: m.index,
    end: m.index + m[0].length,
    quad: [[0, 0]],
  }));
  return findForProfile([{ text, words }], profile, [])
    .sort((a, b) => a.start - b.start)
    .map((h) => [h.kind, h.value]);
};

describe('profiles', () => {
  it('finds bill numbers only for bills, and no heading name there', () => {
    const bill = 'Valley Power\nCustomer ID: CU-44120\nAddress: Ward 4, Lakeside';
    expect(got(bill, 'bill')).toEqual([
      ['id', 'CU-44120'],
      ['place', 'Ward 4, Lakeside'],
    ]);
    expect(got(bill, 'general')).toEqual([
      ['person', 'Valley Power'],
      ['place', 'Ward 4, Lakeside'],
    ]);
  });
  it('finds patient and doctor details in medical documents', () => {
    expect(
      got('visit note\nPatient: Mira Testwala\nHospital No: H-20931\nseen by Dr. Sam Sample', 'medical'),
    ).toEqual([
      ['person', 'Mira Testwala'],
      ['id', 'H-20931'],
      ['person', 'Sam Sample'],
    ]);
  });
});
