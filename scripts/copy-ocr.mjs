// Copies the OCR engine and English data so the app serves them itself. Not committed.
import { cpSync, mkdirSync, readdirSync } from 'node:fs';

mkdirSync('static/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'static/ocr/worker.min.js');
for (const file of readdirSync('node_modules/tesseract.js-core')) {
  if (file.startsWith('tesseract-core'))
    cpSync(`node_modules/tesseract.js-core/${file}`, `static/ocr/${file}`);
}
cpSync(
  'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'static/ocr/eng.traineddata.gz',
);
