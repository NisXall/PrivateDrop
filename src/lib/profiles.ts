import type { PageText } from './find';
import { findHints, type Hint, type HintKind } from './hints';

export const PROFILES = { general: 'Other / not sure', resume: 'Résumé', bill: 'Bill or bank statement', medical: 'Medical document' };
export type Profile = keyof typeof PROFILES;
type Kind = HintKind | 'id';

const NUMBER = String.raw`\s*(?:No\.?|Number|ID)\s*[:#-]?\s*(?<v>(?=[A-Z/-]*\d)[A-Z0-9][A-Z0-9/-]{3,})`;
const NAME = String.raw`(?<v>\p{Lu}[\p{L}'.-]*(?: \p{Lu}[\p{L}'.-]*){0,2})`;
const ADDRESS: [Kind, string] = ['place', String.raw`Address\s*:\s*(?<v>[^\n]{5,80})`];

/** Extra labelled values for each type. The general rules always run first. */
const EXTRA: Record<Profile, [Kind, string][]> = {
  general: [ADDRESS],
  resume: [ADDRESS],
  bill: [ADDRESS, ['id', String.raw`(?:Customer|Consumer|Invoice|Bill|Meter|Reference|Transaction|Policy|PAN)${NUMBER}`]],
  medical: [
    ADDRESS,
    ['id', String.raw`(?:Patient|Hospital|MRN|UHID|IPD|OPD)${NUMBER}`],
    ['person', String.raw`(?:Patient|Doctor|Consultant)\s*:\s*${NAME}`],
    ['person', String.raw`Dr\. ${NAME}`],
  ],
};

export function findForProfile(pages: PageText[], profile: Profile, existing: { page: number; start: number; end: number; kind: string }[]) {
  const found: (Omit<Hint, 'kind'> & { kind: Kind })[] = [];
  const taken = [...existing];
  pages.forEach(({ text, words }, i) => {
    for (const [kind, source] of EXTRA[profile]) {
      for (const m of text.matchAll(new RegExp(source, 'dgu'))) {
        const [start, end] = m.indices!.groups!.v;
        if (taken.some((t) => t.page === i + 1 && start < t.end && end > t.start)) continue;
        const hit = { kind, page: i + 1, start, end, value: text.slice(start, end), quads: words.filter((w) => w.start < end && w.end > start).map((w) => w.quad) };
        found.push(hit);
        taken.push(hit);
      }
    }
  });
  // A first line is a person's name on a resume, but usually a company on a bill.
  const heading = profile === 'resume' || profile === 'general';
  return [...found, ...findHints(pages, taken, heading)];
}
