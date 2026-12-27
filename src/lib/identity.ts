import { covering, type PageText } from './find';
import { INSTITUTION, LOCATION } from './hints';

export type Category = 'institution' | 'employer' | 'study year' | 'birth' | 'town' | 'job title';
export interface Clue { id: number; category: Category; value: string; page: number; start: number; end: number; quads: number[][][] }

const CAP = String.raw`\p{Lu}[\p{L}&'.-]*`;
// A short hand-written list. Other towns are found only after a label.
const PLACES = 'Kathmandu|Pokhara|Lalitpur|Bhaktapur|Biratnagar|Birgunj|Butwal|Dharan|Bharatpur|Hetauda|Janakpur|Nepalgunj|Dhangadhi|Itahari';

/** A group named "v" marks the clue itself. */
const PATTERNS: [Category, RegExp][] = [
  ['institution', new RegExp(INSTITUTION, 'dgu')],
  ['town', new RegExp(LOCATION.replace('<city>', '<v>'), 'dgu')],
  ['employer', new RegExp(String.raw`(?:Employer|Company|Works at|Intern at|Internship at)\s*:?\s*(?<v>${CAP}(?: ${CAP}){0,3})`, 'dgu')],
  ['study year', /(?:class of|batch(?: of)?|graduat\w*(?: in)?)\s*:?\s*(?<v>(?:19|20)\d\d)|(?<![\p{L}\d])(?:first|second|third|final|1st|2nd|3rd|4th)[- ]year/dgiu],
  ['birth', /\b(?:born(?: on| in)?|DOB|date of birth)\s*:?\s*(?<v>[^\n]{0,20}?(?:19|20)\d\d)|\bage\s*:?\s*\d{1,2}\b/dgi],
  ['town', new RegExp(String.raw`(?:City|Town|Hometown|Home town|Address)\s*:\s*(?<v>${CAP})`, 'dgu')],
  ['town', new RegExp(String.raw`\b(?:${PLACES})\b`, 'dg')],
  ['job title', /\b(?:intern|developer|engineer|teacher|nurse|manager|designer|analyst|captain|president|secretary|accountant|officer)\b/dgi],
];

export function findClues(pages: PageText[]): Clue[] {
  const clues: Clue[] = [];
  pages.forEach(({ text, words }, i) => {
    for (const [category, pattern] of PATTERNS) {
      for (const m of text.matchAll(pattern)) {
        const [start, end] = m.indices!.groups?.v ?? m.indices![0];
        if (clues.some((c) => c.category === category && c.page === i + 1 && start < c.end && end > c.start)) continue;
        clues.push({ id: clues.length, category, value: text.slice(start, end), page: i + 1, start, end, quads: covering(words, start, end) });
      }
    }
  });
  return clues;
}

interface Box { page: number; status: string; quads: number[][][] }

const centre = (q: number[][]) => [0, 1].map((a) => q.reduce((sum, p) => sum + p[a], 0) / q.length);
const inside = ([x, y]: number[], q: number[][]) => {
  const xs = q.map((p) => p[0]);
  const ys = q.map((p) => p[1]);
  return x >= Math.min(...xs) && x <= Math.max(...xs) && y >= Math.min(...ys) && y <= Math.max(...ys);
};

/** A clue stays visible unless every one of its words is under a redacted box. */
export function visibleClues(clues: Clue[], findings: Box[]): Clue[] {
  const black = findings.filter((f) => f.status === 'redact');
  return clues.filter((c) => !c.quads.every((word) => black.some((f) => f.page === c.page && f.quads.some((q) => inside(centre(word), q)))));
}
