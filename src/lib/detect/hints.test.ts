import { describe, expect, it } from 'vitest';
import { findHints } from '#lib/detect/hints';

const page = (text: string) => ({
  text,
  words: Array.from(text.matchAll(/\S+/g), (m) => ({
    start: m.index,
    end: m.index + m[0].length,
    quad: [[m.index, 0]],
  })),
});
const got = (text: string) => findHints([page(text)], []).map((h) => [h.kind, h.value]);

describe('hints', () => {
  it('finds name, college and city on an invented resume', () => {
    expect(
      got(
        'Rohan Testwala\nSometown, Somestate, India\nNational Institute of Technology, Sometown August 2024\nMentor, NIT Sometown',
      ),
    ).toEqual([
      ['person', 'Rohan Testwala'],
      ['organisation', 'National Institute of Technology, Sometown'],
      ['place', 'Sometown, Somestate, India'],
      ['place', 'Sometown'],
    ]);
  });
  it('uses the email address as a hint but skips mailbox words', () => {
    expect(got('notes\nby Rohan, rohan.info@x.test')).toEqual([
      ['person', 'Rohan'],
      ['person', 'rohan'],
    ]);
  });
  it('does not treat a document title as a name', () => {
    expect(got('Bank Statement\nTotal')).toEqual([]);
  });
  it('finds a company written beside a job title', () => {
    expect(got('work\nAcme | Technology Intern\nSoftware Engineer at Sample Labs')).toEqual([
      ['organisation', 'Acme'],
      ['organisation', 'Sample Labs'],
    ]);
    expect(got('work\nSpace Game | React, Node.js\nSoftware Engineer - Intern')).toEqual([]);
  });
});
