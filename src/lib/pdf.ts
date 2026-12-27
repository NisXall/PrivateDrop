import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';
import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Rect } from './box';
import { covering, type PageText } from './find';
import type { HintKind } from './hints';
import { findForProfile, type Profile } from './profiles';
import { detect, type Match } from './rules';
import { corners, splitRun } from './words';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
const MAX_PAGES = 20;
const MAX_BYTES = 20 * 1024 * 1024;
const DPI = 200;
const MAX_SIDE = 4000;

export interface Finding extends Omit<Match, 'kind'> { kind: Match['kind'] | 'manual' | 'custom' | 'clue' | HintKind; id: number; page: number; quads: number[][][]; status: 'pending' | 'redact' | 'keep' }

const open = (bytes: Uint8Array) =>
  pdfjs.getDocument({
    data: bytes.slice(),
    standardFontDataUrl: new URL('standard_fonts/', document.baseURI).href,
    useSystemFonts: false,
  });

async function render(page: pdfjs.PDFPageProxy, scale: number) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return { canvas, viewport };
}

export async function scan(bytes: Uint8Array, profile: Profile = 'general') {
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
      const page = await doc.getPage(n);
      await render(page, 1); // loads the fonts used for measuring
      const content = await page.getTextContent();
      let text = '';
      let last: number[] | undefined;
      const words: { start: number; end: number; quad: number[][] }[] = [];
      for (const item of content.items) {
        if (!('str' in item)) continue;
        ruler.font = `100px "${item.fontName}", ${content.styles[item.fontName]?.fontFamily ?? 'sans-serif'}`;
        for (const word of splitRun(item, (t) => ruler.measureText(t).width)) {
          const [a, b] = item.transform;
          const along = (d: number) => [word.baseline[0] + (a / Math.hypot(a, b)) * d, word.baseline[1] + (b / Math.hypot(a, b)) * d];
          const from = along(word.x0);
          if (last) {
            const gap = Math.hypot(from[0] - last[0], from[1] - last[1]);
            // Touching runs are one word (e.g. a split email); a far jump is a new line.
            text += gap < 0.1 * word.height ? '' : Math.abs(from[1] - last[1]) < 1 || Math.abs(from[0] - last[0]) < 1 ? ' ' : '\n';
          }
          words.push({ start: text.length, end: text.length + word.text.length, quad: corners(word, item.transform) });
          text += word.text;
          last = along(word.x1);
        }
      }
      texts.push({ text, words });
      for (const m of detect(text)) {
        const quads = covering(words, m.start, m.end);
        findings.push({ ...m, id: findings.length, page: n, quads, status: 'pending' });
      }
      const ops = (await page.getOperatorList()).fnArray;
      if (!words.length) warnings.push(`Page ${n} has no selectable text and was not scanned.`);
      if (ops.some((f) => f === pdfjs.OPS.paintImageXObject || f === pdfjs.OPS.paintInlineImageXObject))
        warnings.push(`Page ${n} has pictures. Text inside them was not scanned.`);
      if ((await page.getAnnotations()).some((x) => x.subtype !== 'Link'))
        warnings.push(`Page ${n} has form fields or notes. They were not scanned.`);
    }
    for (const hint of findForProfile(texts, profile, findings)) findings.push({ ...hint, id: findings.length, status: 'pending' });
    findings.sort((a, b) => a.page - b.page || a.start - b.start);
    return { pages: doc.numPages, findings, warnings, texts };
  } finally {
    await task.destroy();
  }
}

/** Draws one page, filling redacted boxes. Preview and export share this. */
export async function paint(bytes: Uint8Array, n: number, findings: Finding[], scale: number) {
  const task = open(bytes);
  try {
    const page = await (await task.promise).getPage(n);
    const base = page.getViewport({ scale: 1 });
    const { canvas, viewport } = await render(page, Math.min(scale, MAX_SIDE / Math.max(base.width, base.height)));
    const ctx = canvas.getContext('2d')!;
    for (const f of findings.filter((f) => f.page === n && f.status === 'redact')) {
      for (const quad of f.quads) {
        ctx.beginPath();
        for (const [x, y] of quad) ctx.lineTo(...(viewport.convertToViewportPoint(x, y) as [number, number]));
        ctx.closePath();
        ctx.fill();
      }
    }
    /** Where a box sits on the drawn page, in percent. */
    const place = (quad: number[][]) => {
      const points = quad.map(([x, y]) => viewport.convertToViewportPoint(x, y));
      const xs = points.map((p) => p[0]);
      const ys = points.map((p) => p[1]);
      return `left:${(Math.min(...xs) / viewport.width) * 100}%;top:${(Math.min(...ys) / viewport.height) * 100}%;` +
        `width:${((Math.max(...xs) - Math.min(...xs)) / viewport.width) * 100}%;height:${((Math.max(...ys) - Math.min(...ys)) / viewport.height) * 100}%`;
    };
    /** The reverse of place: a box drawn in percent becomes PDF corners, even on rotated pages. */
    const toQuad = ({ x, y, w, h }: Rect) =>
      [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([px, py]) =>
        viewport.convertToPdfPoint((px / 100) * viewport.width, (py / 100) * viewport.height) as number[]);
    return { canvas, width: base.width, height: base.height, place, toQuad };
  } finally {
    await task.destroy();
  }
}

export async function exportPdf(bytes: Uint8Array, pages: number, findings: Finding[]) {
  const out = await PDFDocument.create({ updateMetadata: false });
  for (let n = 1; n <= pages; n++) {
    const { canvas, width, height } = await paint(bytes, n, findings, DPI / 72);
    const png = await out.embedPng(canvas.toDataURL('image/png'));
    out.addPage([width, height]).drawImage(png, { x: 0, y: 0, width, height });
    canvas.width = 0;
  }
  return out.save();
}

export async function check(bytes: Uint8Array) {
  const task = open(bytes);
  try {
    const doc = await task.promise;
    let text = 0;
    let notes = 0;
    for (let n = 1; n <= doc.numPages; n++) {
      const page = await doc.getPage(n);
      text += (await page.getTextContent()).items.length;
      notes += (await page.getAnnotations()).length;
    }
    const info = (await doc.getMetadata()).info as Record<string, unknown>;
    const extras = (await doc.getOutline()) || (await doc.getAttachments());
    return [
      { name: 'No extractable text', passed: text === 0 },
      { name: 'No title, author, subject or keywords', passed: !['Title', 'Author', 'Subject', 'Keywords'].some((k) => info[k]) },
      { name: 'No annotations, bookmarks or attachments', passed: !notes && !extras },
    ];
  } finally {
    await task.destroy();
  }
}

/** Made-up data only. */
export async function sample() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([500, 360]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  ['Sample statement (all details are invented)', 'Name: Asha Example', 'Studies at Example College, class of 2027', 'City: Pokhara', 'Email: asha@example.test', 'Phone: +977 980-0000000', 'Card: 4111 1111 1111 1111', 'Born: 12 March 2004', 'Student ID: XY-000111', 'Web: https://example.test/asha']
    .forEach((line, i) => page.drawText(line, { x: 40, y: 330 - i * 32, size: 14, font }));
  return doc.save();
}
