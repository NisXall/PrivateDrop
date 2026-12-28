<script lang="ts">
  import '../app.css';
  import Header from '#lib/components/Header.svelte';
  import ClueMap from '#lib/components/ClueMap.svelte';
  import FindingsPanel from '#lib/components/FindingsPanel.svelte';
  import PageView from '#lib/components/PageView.svelte';
  import { check, checkBoxes, checkOcr } from '#lib/check/checks';
  import Results from '#lib/components/Results.svelte';
  import StartScreen from '#lib/components/StartScreen.svelte';
  import { exportPdf } from '#lib/export/pdf';
  import { report } from '#lib/export/report';
  import { textCopy } from '#lib/export/text';
  import { imageToPdf, isImage } from '#lib/ingest/image';
  import { scan } from '#lib/ingest/scan';
  import { sample } from '#lib/sample';
  import type { Finding } from '#lib/types';
  import { findClues, visibleClues, type Clue } from '#lib/identity/clues';
  import type { Profile } from '#lib/detect/profiles/index';
  import { findText, type PageText } from '#lib/detect/find';
  import { append, pendingIds, setStatus, type Status } from '#lib/review/actions';

  let bytes = $state.raw<Uint8Array>();
  let pages = $state(0);
  let findings = $state.raw<Finding[]>([]);
  let history = $state.raw<Finding[][]>([]);
  let texts = $state.raw<PageText[]>([]);
  let warnings = $state.raw<string[]>([]);
  let results = $state.raw<{ name: string; state: 'Passed' | 'Failed' | 'Not run' }[]>([]);
  let link = $state('');
  let message = $state('');
  let busy = $state(false);
  let page = $state(1);
  let profile = $state<Profile>('general');
  let zoom = $state(100);
  let active = $state<number>();
  let preview = $state(false);
  let understood = $state(false);
  let drawing = $state(false);
  const clues = $derived(visibleClues(findClues(texts), findings));
  const pending = $derived(pendingIds(findings).length);
  const failed = $derived(results.some((r) => r.state === 'Failed'));

  function discard() {
    if (link) URL.revokeObjectURL(link);
    link = '';
    results = [];
    understood = false;
  }

  async function work(label: string, job: () => Promise<void>) {
    busy = true;
    message = label;
    try {
      await job();
      message = '';
    } catch (error) {
      if (import.meta.env.DEV) console.error(error);
      // Only our own messages are shown, so document content cannot leak into them.
      const own = error instanceof Error && error.message.startsWith('The file');
      message = own
        ? (error as Error).message
        : 'That did not work. Use an undamaged PDF, PNG or JPEG without a password.';
    }
    busy = false;
  }

  function load(source: () => Promise<Uint8Array>) {
    discard();
    bytes = undefined;
    history = [];
    page = 1;
    preview = false;
    drawing = false;
    return work('Reading on this device…', async () => {
      const raw = await source();
      const picture = isImage(raw);
      const data = picture ? await imageToPdf(raw) : raw;
      ({ pages, findings, warnings, texts } = await scan(data, profile, picture));
      active = findings[0]?.id;
      bytes = data;
    });
  }

  function decide(ids: number[], status: Status) {
    change(setStatus(findings, ids, status));
  }

  /** Every change goes through here, so undo and re-export always work. */
  function change(next: Finding[]) {
    history = [...history, findings];
    findings = next;
    discard();
  }

  function addBox(quad: number[][]) {
    change(
      append(findings, [
        { page, kind: 'manual', value: '', start: 0, end: 0, quads: [quad], status: 'redact' },
      ]),
    );
    active = findings[findings.length - 1].id;
    drawing = false;
  }

  function find(query: string) {
    const hits = findText(texts, query, findings);
    if (hits.length) {
      const before = findings.length;
      change(
        append(
          findings,
          hits.map((h) => ({ ...h, kind: 'custom' as const, status: 'pending' as const })),
        ),
      );
      pick(findings[before].id);
    }
    return hits.length;
  }

  function hide({ page, start, end, value, quads }: Clue) {
    change(append(findings, [{ kind: 'clue', page, start, end, value, quads, status: 'redact' }]));
  }

  function undo() {
    findings = history[history.length - 1];
    history = history.slice(0, -1);
    discard();
  }

  function pick(id: number) {
    active = id;
    page = findings.find((f) => f.id === id)!.page;
  }

  async function ocrResult(out: Uint8Array, marks: Parameters<typeof checkOcr>[1]) {
    const name = 'OCR search';
    try {
      const kept = findings.filter((f) => f.status === 'keep').map((f) => f.value);
      const { failed, searched, skipped } = await checkOcr(out, marks, kept);
      const note = skipped ? ` (${skipped} short, drawn or kept items skipped)` : '';
      if (!searched) return { name: name + note, state: 'Not run' as const };
      return { name: name + note, state: failed ? ('Failed' as const) : ('Passed' as const) };
    } catch {
      return { name: `${name} (OCR could not start)`, state: 'Not run' as const };
    }
  }

  const save = () =>
    work('Building and checking…', async () => {
      discard();
      const { bytes: out, marks } = await exportPdf(bytes!, pages, findings);
      const run = await check(out);
      const state = (passed: boolean) => (passed ? ('Passed' as const) : ('Failed' as const));
      results = [
        ...run.map((c) => ({ name: c.name, state: state(c.passed) })),
        {
          name: 'Black boxes solid',
          state: marks.length ? state(await checkBoxes(out, marks)) : ('Not run' as const),
        },
        await ocrResult(out, marks),
      ];
      if (results.every((r) => r.state !== 'Failed')) {
        link = URL.createObjectURL(new Blob([out.slice()], { type: 'application/pdf' }));
      }
    });
</script>

<svelte:head><title>PrivateDrop: redact a PDF on your device</title></svelte:head>

<Header step={!bytes ? 0 : results.length ? 2 : 1} />

<main>
  {#if !bytes}
    <StartScreen bind:profile {busy} {message} onload={load} onsample={() => load(sample)} />
  {:else}
    <div class="bar">
      <button
        onclick={() => {
          discard();
          bytes = undefined;
        }}
      >
        New document
      </button>
      <button disabled={!history.length || busy} onclick={undo}>Undo</button>
      <button
        aria-pressed={drawing}
        disabled={busy}
        onclick={() => {
          drawing = !drawing;
          preview = false;
        }}
      >
        Draw box
      </button>
      <button
        aria-pressed={preview}
        onclick={() => {
          preview = !preview;
          drawing = false;
        }}
      >
        Preview redactions
      </button>
      <button aria-label="Zoom out" onclick={() => (zoom = Math.max(60, zoom - 10))}>−</button>
      <span>{zoom}%</span>
      <button aria-label="Zoom in" onclick={() => (zoom = Math.min(170, zoom + 10))}>+</button>
      <button class="action" disabled={busy || pending > 0} onclick={save}>Export and check</button>
      <span role="status">{message || (pending ? `${pending} left to decide` : '')}</span>
    </div>
    {#each warnings as warning (warning)}<p class="panel"><strong>{warning}</strong></p>{/each}

    {#if results.length}
      <Results
        {results}
        {failed}
        {link}
        report={report(pages, findings, warnings, results)}
        text={textCopy(texts, findings)}
        bind:understood
      />
    {/if}

    {#if drawing}
      <p role="status">
        A drawn box covers only the area you drag. It is not checked, so look at it yourself.
      </p>
    {/if}
    <ClueMap {clues} onhide={hide} />

    <div class="layout">
      <nav class="panel thumbs" aria-label="Pages">
        {#each Array.from({ length: pages }, (_, i) => i) as i (i)}
          <button aria-current={page === i + 1 ? 'page' : undefined} onclick={() => (page = i + 1)}>
            <PageView {bytes} page={i + 1} />
            Page {i + 1} · {findings.filter((f) => f.page === i + 1).length} found
          </button>
        {/each}
      </nav>
      <section class="viewer" aria-label="Document">
        <div style="width: {zoom}%">
          <PageView
            {bytes}
            {page}
            {findings}
            {active}
            black={preview}
            onpick={pick}
            {drawing}
            ondraw={addBox}
          />
        </div>
      </section>
      <FindingsPanel {findings} {active} onpick={pick} ondecide={decide} onfind={find} />
    </div>
  {/if}
</main>

<footer>Your document never leaves this device.</footer>

<style>
  footer {
    padding: 1rem 1.2rem;
    color: var(--muted);
    text-align: center;
  }
  main {
    padding: 1rem;
    display: grid;
    gap: 0.8rem;
  }
  .bar {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    align-items: center;
  }
  .layout {
    display: grid;
    gap: 0.8rem;
    grid-template-columns: 10rem minmax(0, 1fr) 21rem;
    align-items: start;
  }
  .thumbs {
    display: grid;
    gap: 0.6rem;
    max-height: 75vh;
    overflow: auto;
  }
  .thumbs button {
    padding: 0.4rem;
  }
  .thumbs button[aria-current] {
    border: 2px solid var(--mint);
  }
  .viewer {
    overflow: auto;
    max-height: 80vh;
    background: #e9eef5;
    border-radius: 12px;
    padding: 1rem;
  }
  .viewer > div {
    margin: auto;
  }
  @media (max-width: 60rem) {
    .layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .thumbs {
      grid-auto-flow: column;
      grid-auto-columns: 7rem;
    }
  }
</style>
