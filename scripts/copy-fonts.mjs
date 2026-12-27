import { cpSync } from 'node:fs';
cpSync('node_modules/pdfjs-dist/standard_fonts', 'static/standard_fonts', { recursive: true });
