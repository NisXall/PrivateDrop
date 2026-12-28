import { createWorker } from 'tesseract.js';
import type { PageText } from '#lib/detect/find';

const PADDING = 0.15;

/** Reads the words in a drawn page. Everything it loads comes from this app's own folder. */
export async function readPicture(
  canvas: HTMLCanvasElement,
  toPdf: (x: number, y: number) => number[],
): Promise<PageText> {
  const folder = new URL('ocr', document.baseURI).href;
  const worker = await createWorker('eng', 1, {
    workerPath: `${folder}/worker.min.js`,
    corePath: folder,
    langPath: folder,
    workerBlobURL: false, // a blob worker would be refused by the security policy
    cacheMethod: 'none',
  });
  try {
    const { data } = await worker.recognize(canvas, {}, { blocks: true });
    let text = '';
    const words: PageText['words'] = [];
    for (const line of (data.blocks ?? []).flatMap((b) => b.paragraphs.flatMap((p) => p.lines))) {
      for (const word of line.words) {
        const { x0, y0, x1, y1 } = word.bbox;
        const pad = PADDING * (y1 - y0);
        const quad = [
          toPdf(x0 - pad, y0 - pad),
          toPdf(x1 + pad, y0 - pad),
          toPdf(x1 + pad, y1 + pad),
          toPdf(x0 - pad, y1 + pad),
        ];
        words.push({ start: text.length, end: text.length + word.text.length, quad });
        text += `${word.text} `;
      }
      text = `${text.trimEnd()}\n`;
    }
    return { text: text.trimEnd(), words };
  } finally {
    await worker.terminate();
  }
}
