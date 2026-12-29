import { check, checkBoxes, checkOcr } from '#lib/check/checks';
import { findText, type PageText } from '#lib/detect/find';
import type { Profile } from '#lib/detect/profiles/index';
import { exportPdf, type Mark } from '#lib/export/pdf';
import { findClues, visibleClues, type Clue } from '#lib/identity/clues';
import { imageToPdf, isImage } from '#lib/ingest/image';
import { scan } from '#lib/ingest/scan';
import { append, pendingIds, setStatus, type Status } from '#lib/review/actions';
import type { Finding } from '#lib/types';

export type CheckLine = { name: string; state: 'Passed' | 'Failed' | 'Not run' };
const state = (passed: boolean) => (passed ? ('Passed' as const) : ('Failed' as const));

/** Everything about the open document. It lives in memory only; screens just display it. */
export class Session {
  bytes = $state.raw<Uint8Array>();
  pages = $state(0);
  findings = $state.raw<Finding[]>([]);
  history = $state.raw<Finding[][]>([]);
  texts = $state.raw<PageText[]>([]);
  warnings = $state.raw<string[]>([]);
  results = $state.raw<CheckLine[]>([]);
  link = $state('');
  message = $state('');
  busy = $state(false);
  page = $state(1);
  profile = $state<Profile>('general');
  zoom = $state(100);
  active = $state<number>();
  preview = $state(false);
  understood = $state(false);
  drawing = $state(false);

  clues = $derived(visibleClues(findClues(this.texts), this.findings));
  pending = $derived(pendingIds(this.findings).length);
  failed = $derived(this.results.some((r) => r.state === 'Failed'));

  discard() {
    if (this.link) URL.revokeObjectURL(this.link);
    this.link = '';
    this.results = [];
    this.understood = false;
  }

  async work(label: string, job: () => Promise<void>) {
    this.busy = true;
    this.message = label;
    try {
      await job();
      this.message = '';
    } catch (error) {
      if (import.meta.env.DEV) console.error(error);
      // Only our own messages are shown, so document content cannot leak into them.
      this.message =
        error instanceof Error && error.message.startsWith('The file')
          ? error.message
          : 'That did not work. Use an undamaged PDF, PNG or JPEG without a password.';
    }
    this.busy = false;
  }

  load(source: () => Promise<Uint8Array>) {
    this.close();
    return this.work('Reading on this device…', async () => {
      const raw = await source();
      const picture = isImage(raw);
      const data = picture ? await imageToPdf(raw) : raw;
      const read = await scan(data, this.profile, picture);
      this.pages = read.pages;
      this.findings = read.findings;
      this.warnings = read.warnings;
      this.texts = read.texts;
      this.active = read.findings[0]?.id;
      this.bytes = data;
    });
  }

  close() {
    this.discard();
    this.bytes = undefined;
    this.history = [];
    this.page = 1;
    this.preview = false;
    this.drawing = false;
  }

  /** Every change goes through here, so undo and re-export always work. */
  change(next: Finding[]) {
    this.history = [...this.history, this.findings];
    this.findings = next;
    this.discard();
  }

  decide(ids: number[], status: Status) {
    this.change(setStatus(this.findings, ids, status));
  }

  addBox(quad: number[][]) {
    const page = this.page;
    this.change(
      append(this.findings, [
        { page, kind: 'manual', value: '', start: 0, end: 0, quads: [quad], status: 'redact' },
      ]),
    );
    this.active = this.findings.at(-1)!.id;
    this.drawing = false;
  }

  find(query: string) {
    const hits = findText(this.texts, query, this.findings);
    if (hits.length) {
      const before = this.findings.length;
      const added = hits.map((h) => ({ ...h, kind: 'custom' as const, status: 'pending' as const }));
      this.change(append(this.findings, added));
      this.pick(this.findings[before]!.id);
    }
    return hits.length;
  }

  hide({ page, start, end, value, quads }: Clue) {
    this.change(append(this.findings, [{ kind: 'clue', page, start, end, value, quads, status: 'redact' }]));
  }

  undo() {
    const last = this.history.at(-1);
    if (!last) return;
    this.findings = last;
    this.history = this.history.slice(0, -1);
    this.discard();
  }

  pick(id: number) {
    this.active = id;
    this.page = this.findings.find((f) => f.id === id)!.page;
  }

  private async ocrResult(out: Uint8Array, marks: Mark[]): Promise<CheckLine> {
    const name = 'OCR search';
    try {
      const kept = this.findings.filter((f) => f.status === 'keep').map((f) => f.value);
      const { failed, searched, skipped } = await checkOcr(out, marks, kept);
      const note = skipped ? ` (${skipped} short, drawn or kept items skipped)` : '';
      return { name: name + note, state: searched ? state(!failed) : 'Not run' };
    } catch {
      return { name: `${name} (OCR could not start)`, state: 'Not run' };
    }
  }

  save() {
    return this.work('Building and checking…', async () => {
      this.discard();
      const { bytes: out, marks } = await exportPdf(this.bytes!, this.pages, this.findings);
      const run = await check(out);
      this.results = [
        ...run.map((c) => ({ name: c.name, state: state(c.passed) })),
        { name: 'Black boxes solid', state: marks.length ? state(await checkBoxes(out, marks)) : 'Not run' },
        await this.ocrResult(out, marks),
      ];
      if (!this.failed) this.link = URL.createObjectURL(new Blob([out.slice()], { type: 'application/pdf' }));
    });
  }
}
