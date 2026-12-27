# Decisions
- 2026-12-26: Spikes use plain Vite, not SvelteKit, to test one risk at a time.
- 2026-12-26: `@cantoo/pdf-lib` instead of `pdf-lib` (last release 2021). Used for test PDFs; proposed for export.
- 2026-12-26: TypeScript 6.0.3: SvelteKit 3 does not accept 7.0, and 7.1 was under 14 days old.
- 2026-12-26: Word boxes come from `measureText` shares of each PDF.js run, padded 15%.
- 2026-12-26: Built an early demo before finishing step 0, at the author's request. SvelteKit 3 uses `#lib` instead of `$lib`.

- 2026-12-26: Optional Gemini custom rules deferred to the end. It must never receive document content.
- 2026-12-26: Rebuilt the Figma design in Svelte with plain CSS. Undo stores earlier finding lists for now.