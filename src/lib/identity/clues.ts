import { coveredBy, type Box } from '#lib/ingest/geometry';
import { covering, type PageText } from '#lib/detect/find';
import { EMPLOYERS, INSTITUTION, LOCATION } from '#lib/detect/patterns';

export type Category = 'institution' | 'employer' | 'study year' | 'birth' | 'town' | 'job title';
export interface Clue {
  id: number;
  category: Category;
  value: string;
  page: number;
  start: number;
  end: number;
  quads: number[][][];
}

const CAP = String.raw`\p{Lu}[\p{L}&'.-]*`;
// A short hand-written list. Other towns are found only after a label.
const PLACES =
  'Kathmandu|Pokhara|Lalitpur|Bhaktapur|Biratnagar|Birgunj|Butwal|Dharan|Bharatpur|Hetauda|Janakpur|Nepalgunj|Dhangadhi|Itahari';

/** A group named "v" marks the clue itself. */
const PATTERNS: [Category, RegExp][] = [
  ['institution', new RegExp(INSTITUTION, 'dgu')],
  ['town', new RegExp(LOCATION.replace('<city>', '<v>'), 'dgu')],
  [
    'employer',
    new RegExp(
      String.raw`(?:Employer|Company|Works at|Intern at|Internship at)\s*:?\s*(?<v>${CAP}(?: ${CAP}){0,3})`,
      'dgu',
    ),
  ],
  [
    'study year',
    /(?:class of|batch(?: of)?|graduat\w*(?: in)?)\s*:?\s*(?<v>(?:19|20)\d\d)|(?<![\p{L}\d])(?:first|second|third|final|1st|2nd|3rd|4th)[- ]year/dgiu,
  ],
  [
    'birth',
    /\b(?:born(?: on| in)?|DOB|date of birth)\s*:?\s*(?<v>[^\n]{0,20}?(?:19|20)\d\d)|\bage\s*:?\s*\d{1,2}\b/dgi,
  ],
  ['town', new RegExp(String.raw`(?:City|Town|Hometown|Home town|Address)\s*:\s*(?<v>${CAP})`, 'dgu')],
  ['town', new RegExp(String.raw`\b(?:${PLACES})\b`, 'dg')],
  [
    'job title',
    /\b(?:intern|developer|engineer|teacher|nurse|manager|designer|analyst|captain|president|secretary|accountant|officer)\b/dgi,
  ],
  ...EMPLOYERS.map((source): [Category, RegExp] => ['employer', new RegExp(source, 'dgmu')]),
];

export function findClues(pages: PageText[]): Clue[] {
  const clues: Clue[] = [];
  pages.forEach(({ text, words }, i) => {
    for (const [category, pattern] of PATTERNS) {
      for (const m of text.matchAll(pattern)) {
        const [start, end] = m.indices!.groups?.v ?? m.indices![0]!;
        if (clues.some((c) => c.category === category && c.page === i + 1 && start < c.end && end > c.start))
          continue;
        clues.push({
          id: clues.length,
          category,
          value: text.slice(start, end),
          page: i + 1,
          start,
          end,
          quads: covering(words, start, end),
        });
      }
    }
  });
  return clues;
}

/** A clue stays visible unless every one of its words is under a redacted box. */
export function visibleClues(clues: Clue[], findings: Box[]): Clue[] {
  return clues.filter((c) => !c.quads.every((word) => coveredBy(word, c.page, findings)));
}
