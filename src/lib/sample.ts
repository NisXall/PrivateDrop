import { PDFDocument, StandardFonts } from '@cantoo/pdf-lib';

/** Made-up data only. */
export async function sample() {
  const doc = await PDFDocument.create();
  const page = doc.addPage([500, 360]);
  const font = await doc.embedFont(StandardFonts.Helvetica);
  [
    'Sample statement (all details are invented)',
    'Name: Asha Example',
    'Studies at Example College, class of 2027',
    'City: Pokhara',
    'Email: asha@example.test',
    'Phone: +977 980-0000000',
    'Card: 4111 1111 1111 1111',
    'Born: 12 March 2004',
    'Student ID: XY-000111',
    'Web: https://example.test/asha',
  ].forEach((line, i) => page.drawText(line, { x: 40, y: 330 - i * 32, size: 14, font }));
  return doc.save();
}
