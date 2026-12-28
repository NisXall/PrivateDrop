// Copies the OCR engine and English data so the app serves them itself. Not committed.
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';

rmSync('static/ocr', { recursive: true, force: true });
mkdirSync('static/ocr', { recursive: true });
cpSync('node_modules/tesseract.js/dist/worker.min.js', 'static/ocr/worker.min.js');
for (const file of readdirSync('node_modules/tesseract.js-core')) {
  // Only the builds our OCR mode loads, to keep the offline download small.
  if (file.endsWith('lstm.wasm.js')) cpSync(`node_modules/tesseract.js-core/${file}`, `static/ocr/${file}`);
}
cpSync(
  'node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
  'static/ocr/eng.traineddata.gz',
);
