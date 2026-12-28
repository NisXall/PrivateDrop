import { PDFDocument } from '@cantoo/pdf-lib';
import { paint } from '#lib/export/paint';
import type { Finding } from '#lib/types';

const DPI = 200;

/** Where black must appear on an exported page, in percent. */
export interface Mark {
  page: number;
  value: string;
  corners: number[][];
}

export async function exportPdf(bytes: Uint8Array, pages: number, findings: Finding[]) {
  const out = await PDFDocument.create({ updateMetadata: false });
  const marks: Mark[] = [];
  for (let n = 1; n <= pages; n++) {
    const { canvas, width, height, toPercent } = await paint(bytes, n, findings, DPI / 72);
    for (const f of findings.filter((f) => f.page === n && f.status === 'redact')) {
      for (const quad of f.quads) marks.push({ page: n, value: f.value, corners: quad.map(toPercent) });
    }
    const png = await out.embedPng(canvas.toDataURL('image/png'));
    out.addPage([width, height]).drawImage(png, { x: 0, y: 0, width, height });
    canvas.width = 0;
  }
  return { bytes: await out.save(), marks };
}
