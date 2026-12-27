import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [sveltekit({
    adapter: adapter(),
    // The browser refuses anything from another site. Written into the page at build time.
    csp: {
      mode: 'hash',
      directives: {
        'default-src': ['none'],
        'script-src': ['self', 'wasm-unsafe-eval'],
        'worker-src': ['self'],
        // Highlight positions are set with style attributes.
        'style-src': ['self', 'unsafe-inline'],
        'img-src': ['self', 'data:', 'blob:'],
        'font-src': ['self', 'data:'],
        'connect-src': ['self'],
        'base-uri': ['self'],
        'form-action': ['none'],
      },
    },
  })],
  // PDF.js alone exceeds the 500 kB default.
  build: { chunkSizeWarningLimit: 1300 },
  test: { include: ['src/**/*.test.ts'], coverage: { include: ['src/lib/profiles.ts', 'src/lib/hints.ts', 'src/lib/identity.ts', 'src/lib/find.ts', 'src/lib/dates.ts', 'src/lib/box.ts', 'src/lib/review.ts', 'src/lib/words.ts', 'src/lib/rules.ts'], thresholds: { lines: 90, branches: 90 } } },
});
