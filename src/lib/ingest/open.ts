import * as pdfjs from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

export const open = (bytes: Uint8Array) =>
  pdfjs.getDocument({
    data: bytes.slice(),
    standardFontDataUrl: new URL('standard_fonts/', document.baseURI).href,
    useSystemFonts: false,
  });

export async function render(page: pdfjs.PDFPageProxy, scale: number) {
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  await page.render({ canvas, viewport }).promise;
  return { canvas, viewport };
}
