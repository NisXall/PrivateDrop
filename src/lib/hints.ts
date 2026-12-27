import { findText, type PageText } from './find';

export type HintKind = 'person' | 'organisation' | 'place';
export interface Hint { kind: HintKind; value: string; page: number; start: number; end: number; quads: number[][][] }
interface Taken { page: number; start: number; end: number; kind: string }

const CAP = String.raw`\p{Lu}[\p{L}'.-]*`;
const MONTH = String.raw`(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)`;
/** "National Institute of Technology, Sometown" or "Example College". */
export const INSTITUTION = String.raw`(?:${CAP} ){1,4}(?:University|College|School|Institute|Campus)(?: of(?: (?:and )?${CAP}){1,3})?(?:, (?!${MONTH})${CAP})?|(?:University|Institute) of(?: ${CAP}){1,3}`;
/** "City, State, Country". The city is the group named "city". */
export const LOCATION = String.raw`(?<city>${CAP}), ${CAP}(?: ${CAP})?, (?:India|Nepal|Bangladesh|Bhutan|Sri Lanka)`;

// First lines that are titles, and mailbox words that are not names.
const NOT_A_NAME = /\b(?:resume|curriculum|vitae|statement|invoice|bill|receipt|report|record|certificate|university|college|school|institute|bank|sample|details|account)\b/i;
const MAILBOX = new Set(['info', 'admin', 'contact', 'mail', 'email', 'support', 'hello', 'sales', 'office']);

export function findHints(pages: PageText[], existing: Taken[], useHeading = true): Hint[] {
  const taken: Taken[] = [...existing];
  const hints: Hint[] = [];
  const add = (kind: HintKind, hit: Omit<Hint, 'kind'>) => {
    if (taken.some((t) => t.page === hit.page && hit.start < t.end && hit.end > t.start)) return;
    taken.push({ ...hit, kind });
    hints.push({ ...hit, kind });
  };
  const everywhere = (kind: HintKind, words: string) => findText(pages, words, taken).forEach((hit) => add(kind, hit));
  const matches = (kind: HintKind, source: string) =>
    pages.forEach((_, i) => {
      for (const m of pages[i].text.matchAll(new RegExp(source, 'gu'))) {
        const start = m.index;
        const end = start + m[0].length;
        const quads = pages[i].words.filter((w) => w.start < end && w.end > start).map((w) => w.quad);
        add(kind, { value: m[0], page: i + 1, start, end, quads });
        if (m.groups?.city) everywhere('place', m.groups.city);
      }
    });

  // A short capitalised first line is usually the owner's name.
  const heading = pages[0]?.text.split('\n')[0] ?? '';
  if (useHeading && new RegExp(`^${CAP}(?: ${CAP}){1,3}$`, 'u').test(heading) && !NOT_A_NAME.test(heading)) everywhere('person', heading);

  // "first.last@" hints at a name to look for elsewhere.
  for (const { text } of pages) {
    for (const [, local] of text.matchAll(/([\w.+-]+)@[\w-]+\.\w/g)) {
      for (const part of local.split(/[^\p{L}]+/u)) {
        if (part.length >= 3 && !MAILBOX.has(part.toLowerCase())) everywhere('person', part);
      }
    }
  }
  matches('organisation', INSTITUTION);
  matches('place', LOCATION);
  return hints;
}
