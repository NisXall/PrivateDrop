/** The text of one page, and where each word sits. */
export interface PageText {
  text: string;
  words: { start: number; end: number; quad: number[][] }[];
}
interface Taken {
  page: number;
  start: number;
  end: number;
  kind: string;
}

export const covering = (words: PageText['words'], start: number, end: number) =>
  words.filter((w) => w.start < end && w.end > start).map((w) => w.quad);

/** Every new place the typed words appear, ignoring case and spacing. */
export function findText(pages: PageText[], query: string, taken: Taken[]) {
  const parts = query.trim().split(/\s+/);
  if (parts.join('').length < 2) return [];
  // Escape symbols so that "(a.b)" is searched as written.
  const body = parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
  const pattern = new RegExp(`(?<![\\p{L}\\p{N}])${body}(?![\\p{L}\\p{N}])`, 'giu');
  return pages.flatMap(({ text, words }, i) =>
    Array.from(text.matchAll(pattern), (m) => ({
      page: i + 1,
      value: m[0],
      start: m.index,
      end: m.index + m[0].length,
      quads: covering(words, m.index, m.index + m[0].length),
    })).filter(
      (hit) =>
        !taken.some(
          (t) => t.kind !== 'manual' && t.page === hit.page && hit.start < t.end && hit.end > t.start,
        ),
    ),
  );
}
