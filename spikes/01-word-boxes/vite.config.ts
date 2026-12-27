import { defineConfig } from 'vitest/config';

export default defineConfig({
  base: './',
  // PDF.js alone exceeds the 500 kB default; it is needed on first use.
  build: { chunkSizeWarningLimit: 1300 },
  test: {
    coverage: { include: ['src/words.ts'], thresholds: { lines: 90, branches: 90 } },
  },
});
