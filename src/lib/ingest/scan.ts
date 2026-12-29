import * as pdfjs from 'pdfjs-dist';
import { covering, type PageText } from '#lib/detect/find';
import { findForProfile, type Profile } from '#lib/detect/profiles/index';
import { detect } from '#lib/detect/rules';
import { readPicture } from '#lib/ingest/ocr';
import { open, render } from '#lib/ingest/open';
import { corners, splitRun } from '#lib/ingest/words';
import type { Finding } from '#lib/types';

const MAX_PAGES = 20;
const MAX_BYTES = 20 * 1024 * 1024;

export async function scan(
  bytes: Uint8Array,
  profile: Profile = 'general',
  picture = false,
  onPage?: (page: number, total: number) => void,
) {
  if (bytes.length > MAX_BYTES) throw new Error('The file is over 20 MB.');
  const task = open(bytes);
  try {
    const doc = await task.promise;
    if (doc.numPages > MAX_PAGES) throw new Error('The file has more than 20 pages.');
    const findings: Finding[] = [];
    const warnings: string[] = [];
    const texts: PageText[] = [];
    const ruler = document.createElement('canvas').getContext('2d')!;
    for (let n = 1; n <= doc.numPages; n++) {
      // Throws if the person has cancelled.
      onPage?.(n, doc.numPages);
      const page = await doc.getPage(n);
      await render(page, 1); // loads the fonts used for measuring
      const content = await page.getTextContent();
      let text = '';
      let last: number[] | undefined;
      let words: { start: number; end: number; quad: number[][] }[] = [];
      for (const item of content.items) {
        if (!('str' in item)) continue;
        ruler.font = `100px "${item.fontName}", ${content.styles[item.fontName]?.fontFamily ?? 'sans-serif'}`;
        for (const word of splitRun(item, (t) => ruler.measureText(t).width)) {
          const [a, b] = item.transform;
          const along = (d: number) => [
            word.baseline[0] + (a / Math.hypot(a, b)) * d,
            word.baseline[1] + (b / Math.hypot(a, b)) * d,
          ];
          const from = along(word.x0);
          if (last) {
            const gap = Math.hypot(from[0] - last[0], from[1] - last[1]);
            // Touching runs are one word (e.g. a split email); a far jump is a new line.
            text +=
              gap < 0.1 * word.height
                ? ''
                : Math.abs(from[1] - last[1]) < 1 || Math.abs(from[0] - last[0]) < 1
                  ? ' '
                  : '\n';
          }
          words.push({
            start: text.length,
            end: text.length + word.text.length,
            quad: corners(word, item.transform),
          });
          text += word.text;
          last = along(word.x1);
        }
      }
      // An imported picture has no text of its own, so it is read by OCR.
      if (picture) {
        const sharp = await render(page, 200 / 72);
        ({ text, words } = await readPicture(
          sharp.canvas,
          (x, y) => sharp.viewport.convertToPdfPoint(x, y) as number[],
        ));
      }
      texts.push({ text, words });
      for (const m of detect(text)) {
        const quads = covering(words, m.start, m.end);
        findings.push({ ...m, id: findings.length, page: n, quads, status: 'pending' });
      }
      const ops = (await page.getOperatorList()).fnArray;
      if (picture) warnings.push('This picture was read by OCR, which can misread. Check the page yourself.');
      else if (!words.length) warnings.push(`Page ${n} has no selectable text and was not scanned.`);
      if (
        !picture &&
        ops.some((f) => f === pdfjs.OPS.paintImageXObject || f === pdfjs.OPS.paintInlineImageXObject)
      )
        warnings.push(`Page ${n} has pictures. Text inside them was not scanned.`);
      if ((await page.getAnnotations()).some((x) => x.subtype !== 'Link'))
        warnings.push(`Page ${n} has form fields or notes. They were not scanned.`);
    }
    for (const hint of findForProfile(texts, profile, findings))
      findings.push({ ...hint, id: findings.length, status: 'pending' });
    findings.sort((a, b) => a.page - b.page || a.start - b.start);
    return { pages: doc.numPages, findings, warnings, texts };
  } finally {
    await task.destroy();
  }
}
