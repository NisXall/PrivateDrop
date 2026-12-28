import type { PageText } from '#lib/detect/find';
import { coveredBy, touches, type Box } from '#lib/ingest/geometry';

/** The document's text with every covered word replaced by a label such as [EMAIL]. */
export function textCopy(pages: PageText[], findings: (Box & { kind: string })[]): string {
  return pages
    .map(({ text, words }, i) => {
      if (!words.length) return `[Page ${i + 1} was not scanned]`;
      let out = '';
      let at = 0;
      let last: unknown;
      for (const word of words) {
        const gap = text.slice(at, word.start);
        // Text cannot be half hidden, so a drawn box that only clips a word removes all of it.
        const box =
          coveredBy(word.quad, i + 1, findings) ??
          findings.find(
            (f) =>
              f.kind === 'manual' &&
              f.status === 'redact' &&
              f.page === i + 1 &&
              f.quads.some((q) => touches(word.quad, q)),
          );
        const label =
          box && (box.kind === 'manual' || box.kind === 'custom' ? 'REDACTED' : box.kind.toUpperCase());
        // Several words under one box share one label.
        if (!box) out += gap + text.slice(word.start, word.end);
        else if (box !== last) out += `${gap}[${label}]`;
        last = box;
        at = word.end;
      }
      return out;
    })
    .join('\n\n');
}
