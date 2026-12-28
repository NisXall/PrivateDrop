import type { PageText } from '#lib/detect/find';

/** A removed value and where its black box is, in percent of the page. */
export interface Removed {
  page: number;
  value: string;
  corners: number[][];
}

const MIN = 4;
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const range = (quad: number[][], axis: number) => {
  const all = quad.map((p) => p[axis]);
  return [Math.min(...all), Math.max(...all)];
};

/** Is the word on the same line as the box, and close beside it or partly under it? */
function near(word: number[][], box: number[][]) {
  const [left, right] = range(box, 0);
  const [top, bottom] = range(box, 1);
  const reach = (bottom - top) * 2;
  const [wl, wr] = range(word, 0);
  const [wt, wb] = range(word, 1);
  return wt < bottom && wb > top && wl < right + reach && wr > left - reach;
}

/**
 * Looks for removed values in what OCR read from the finished file: the whole value
 * anywhere on the page, or its first or last letters beside its own box.
 */
export function searchLeftovers(pages: PageText[], removed: Removed[], kept: string[]) {
  const keptText = kept.map(plain);
  let searched = 0;
  let failed = false;
  for (const { page, value, corners } of removed) {
    const wanted = plain(value);
    // Too short to search for, or kept on purpose somewhere else.
    if (wanted.length < MIN || keptText.some((k) => k.includes(wanted))) continue;
    searched++;
    const { text, words } = pages[page - 1];
    if (plain(text).includes(wanted)) failed = true;
    if (wanted.length < MIN * 2) continue;
    const beside = plain(
      words
        .filter((w) => near(w.quad, corners))
        .map((w) => text.slice(w.start, w.end))
        .join(' '),
    );
    if (beside.includes(wanted.slice(0, MIN)) || beside.includes(wanted.slice(-MIN))) failed = true;
  }
  return { failed, searched, skipped: removed.length - searched };
}
