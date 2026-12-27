import { PDFDocument, StandardFonts, degrees } from '@cantoo/pdf-lib';
import type { TrueWord } from './words';

// All values are invented.
const LINES: [StandardFonts, number, string][] = [
  [StandardFonts.Helvetica, 14, 'Name: Asha Example   Account 0000 1234 5678'],
  [StandardFonts.TimesRoman, 12, 'Email asha@example.test or call +977 980-0000000 today.'],
  [StandardFonts.CourierBold, 11, 'ID:      XY-000-111      Born 12 March 2004'],
  [StandardFonts.Helvetica, 12, 'WWWW MMMM iiii llll .... @@@@ 1111 AVAVA'],
  [StandardFonts.HelveticaBold, 6, 'Small print: visit https://example.test/a/very/long/path now'],
  [StandardFonts.TimesRomanItalic, 24, 'Large italic heading for Example College'],
];

/** Two pages (the second rotated 90 degrees) plus where every word really is. */
export async function makeFixture() {
  const doc = await PDFDocument.create();
  const truth: TrueWord[][] = [];
  for (const rotation of [0, 90]) {
    const page = doc.addPage([500, 400]);
    page.setRotation(degrees(rotation));
    const words: TrueWord[] = [];
    let y = 350;
    for (const [name, size, text] of LINES) {
      const font = await doc.embedFont(name);
      page.drawText(text, { x: 30, y, size, font });
      // Sum single characters: drawText does not apply kerning.
      const widthTo = (i: number) =>
        [...text.slice(0, i)].reduce((s, ch) => s + font.widthOfTextAtSize(ch, size), 0);
      for (const m of text.matchAll(/\S+/g)) {
        words.push({ text: m[0], x0: 30 + widthTo(m.index), x1: 30 + widthTo(m.index + m[0].length), y });
      }
      y -= 50;
    }
    truth.push(words);
  }
  return { bytes: await doc.save(), truth };
}
