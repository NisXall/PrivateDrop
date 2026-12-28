import { PDFDocument } from '@cantoo/pdf-lib';

const MAX_SIDE = 4000;

/** True for PNG or JPEG, judged by the first bytes and not the file name. */
export const isImage = (b: Uint8Array) =>
  (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) ||
  (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff);

/** Redraws the picture, which drops camera data such as location, and wraps it as a one-page PDF. */
export async function imageToPdf(bytes: Uint8Array) {
  const bitmap = await createImageBitmap(new Blob([bytes.slice()]), { imageOrientation: 'from-image' });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext('2d')!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const doc = await PDFDocument.create({ updateMetadata: false });
  const png = await doc.embedPng(canvas.toDataURL('image/png'));
  // 72 points per inch at 200 dots per inch, the resolution used for export.
  const size = { width: (canvas.width * 72) / 200, height: (canvas.height * 72) / 200 };
  doc.addPage([size.width, size.height]).drawImage(png, { x: 0, y: 0, ...size });
  return doc.save();
}
