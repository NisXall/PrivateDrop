// Usage: node scripts/log.mjs prompt|response   then paste, then Ctrl+D (Windows: Ctrl+Z, Enter)
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const kind = process.argv[2];
if (kind !== 'prompt' && kind !== 'response') throw new Error('Say "prompt" or "response".');
const dir = new URL('../prompts/', import.meta.url);
const last = Math.max(0, ...readdirSync(dir).map((f) => parseInt(f, 10) || 0));
const name = `${String(last + 1).padStart(4, '0')}-${kind}.md`;
writeFileSync(new URL(name, dir), readFileSync(0, 'utf8'), { flag: 'wx' });
console.log(`Saved prompts/${name}. Check it for secrets and private data before committing.`);
