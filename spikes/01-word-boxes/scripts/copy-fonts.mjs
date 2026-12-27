import { cpSync } from 'node:fs';
cpSync('node_modules/pdfjs-dist/standard_fonts', 'public/standard_fonts', { recursive: true });
