import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { makeFixture } from './fixture';
import { corners, shortfall, splitRun, type TrueWord } from './words';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
const SCALE = 1.5;
const pages = document.querySelector<HTMLDivElement>('#pages')!;
const result = document.querySelector<HTMLParagraphElement>('#result')!;
const ruler = document.createElement('canvas').getContext('2d')!;

async function show(bytes: Uint8Array, truth?: TrueWord[][]) {
  pages.replaceChildren();
  result.textContent = 'Reading…';
  const task = pdfjs.getDocument({
    data: bytes,
    standardFontDataUrl: new URL('standard_fonts/', document.baseURI).href,
    useSystemFonts: false,
  });
  try {
    const doc = await task.promise;
    const misses: string[] = [];
    let total = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      const viewport = page.getViewport({ scale: SCALE });
      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      await page.render({ canvas, viewport }).promise;
      await document.fonts.ready;
      const content = await page.getTextContent();
      const ctx = canvas.getContext('2d')!;
      ctx.strokeStyle = '#c00';
      const found = content.items.flatMap((item) => {
        if (!('str' in item)) return [];
        const family = content.styles[item.fontName]?.fontFamily ?? 'sans-serif';
        ruler.font = `100px "${item.fontName}", ${family}`;
        const words = splitRun(item, (t) => ruler.measureText(t).width);
        for (const word of words) {
          ctx.beginPath();
          for (const [x, y] of corners(word, item.transform)) {
            const [px, py] = viewport.convertToViewportPoint(x, y);
            ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
        }
        return words;
      });
      total += found.length;
      for (const t of truth?.[n - 1] ?? []) {
        const gap = shortfall(t, found);
        if (gap > 0) misses.push(`page ${n}: "${t.text}" short by ${gap.toFixed(2)} pt`);
      }
      pages.append(canvas);
    }
    const expected = truth?.flat().length;
    result.textContent = !expected
      ? `${total} words boxed. Check by eye that every word is inside its box.`
      : misses.length
        ? `NO-GO: ${misses.length} of ${expected} words not covered. ${misses.join('; ')}`
        : `GO: all ${expected} test words covered.`;
  } catch (error) {
    // Fixed message: document content must never reach logs or the screen.
    const name = error instanceof Error ? error.name : 'Error';
    result.textContent = `Could not read this PDF (${name}). Try an unprotected, undamaged file.`;
  } finally {
    await task.destroy();
  }
}

async function runFixture() {
  const { bytes, truth } = await makeFixture();
  await show(bytes, truth);
}

document.querySelector<HTMLInputElement>('#file')!.addEventListener('change', async (e) => {
  const file = (e.target as HTMLInputElement).files?.[0];
  if (file) await show(new Uint8Array(await file.arrayBuffer()));
});
document.querySelector('#fixture')!.addEventListener('click', runFixture);
void runFixture();
