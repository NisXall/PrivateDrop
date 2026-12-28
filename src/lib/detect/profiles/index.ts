import type { PageText } from '#lib/detect/find';
import { findHints, type Hint, type HintKind } from '#lib/detect/hints';
import { bill } from '#lib/detect/profiles/bill';
import { general } from '#lib/detect/profiles/general';
import { medical } from '#lib/detect/profiles/medical';
import { resume } from '#lib/detect/profiles/resume';

export const PROFILES = { general, resume, bill, medical };
export type Profile = keyof typeof PROFILES;
type Kind = HintKind | 'id';

/** The general rules in rules.ts always run first. This adds what a document type needs. */
export function findForProfile(
  pages: PageText[],
  profile: Profile,
  existing: { page: number; start: number; end: number; kind: string }[],
) {
  const found: (Omit<Hint, 'kind'> & { kind: Kind })[] = [];
  const taken = [...existing];
  pages.forEach(({ text, words }, i) => {
    for (const [kind, source] of PROFILES[profile].rules) {
      for (const m of text.matchAll(new RegExp(source, 'dgu'))) {
        const [start, end] = m.indices!.groups!.v;
        if (taken.some((t) => t.page === i + 1 && start < t.end && end > t.start)) continue;
        const hit = {
          kind,
          page: i + 1,
          start,
          end,
          value: text.slice(start, end),
          quads: words.filter((w) => w.start < end && w.end > start).map((w) => w.quad),
        };
        found.push(hit);
        taken.push(hit);
      }
    }
  });
  return [...found, ...findHints(pages, taken, PROFILES[profile].nameHeading)];
}
