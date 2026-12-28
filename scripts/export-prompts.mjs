// Turns a Claude data export into numbered files in prompts/, word for word.
// Usage: node scripts/export-prompts.mjs path/to/conversations.json "part of the chat name"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const [file, name] = process.argv.slice(2);
if (!file || !name) throw new Error('Give the path to conversations.json and part of the chat name.');
const chats = JSON.parse(readFileSync(file, 'utf8')).filter((c) =>
  c.name?.toLowerCase().includes(name.toLowerCase()),
);
if (chats.length !== 1) throw new Error(`${chats.length} chats match. Use a name that matches exactly one.`);

const dir = new URL('../prompts/', import.meta.url);
mkdirSync(dir, { recursive: true });
let n = 0;
for (const m of chats[0].chat_messages) {
  const text =
    m.content
      ?.filter((c) => c.type === 'text')
      .map((c) => c.text)
      .join('\n') ||
    m.text ||
    '';
  const attached = [...(m.attachments ?? []), ...(m.files ?? [])].map((a) => a.file_name).filter(Boolean);
  const note = attached.length ? `\n\nAttached (not included): ${attached.join(', ')}` : '';
  const path = new URL(
    `${String(++n).padStart(4, '0')}-${m.sender === 'human' ? 'prompt' : 'response'}.md`,
    dir,
  );
  if (!existsSync(path)) writeFileSync(path, `${m.created_at ?? ''}\n\n${text}${note}\n`);
}
console.log(`${n} messages processed. Read the files for private data before committing.`);
