<script lang="ts">
  import '../app.css';
  import ClueMap from '#lib/components/ClueMap.svelte';
  import FindingsPanel from '#lib/components/FindingsPanel.svelte';
  import PageView from '#lib/components/PageView.svelte';
  import { check, exportPdf, sample, scan, type Finding } from '#lib/pdf';
  import { findClues, visibleClues, type Clue } from '#lib/identity';
  import { PROFILES, type Profile } from '#lib/profiles';
  import { findText, type PageText } from '#lib/find';
  import { pendingIds, setStatus, type Status } from '#lib/review';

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
      // Only our own messages are shown, so document content cannot leak into them.
      const own = error instanceof Error && error.message.startsWith('The file');
      message = own ? (error as Error).message : 'That did not work. Use an undamaged PDF without a password.';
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
      const data = await source();
      ({ pages, findings, warnings, texts } = await scan(data, profile));
      active = findings[0]?.id;
      bytes = data;
    });
  }

  function decide(ids: number[], status: Status) {
    history = [...history, findings];
    findings = setStatus(findings, ids, status);
    discard();
  }

  function addBox(quad: number[][]) {
    const id = Math.max(-1, ...findings.map((f) => f.id)) + 1;
    history = [...history, findings];
    // A box the person draws is already a decision, so it starts as redact.
    findings = [...findings, { id, page, kind: 'manual', value: '', start: 0, end: 0, quads: [quad], status: 'redact' }];
    active = id;
    drawing = false;
    discard();
  }

  function find(query: string) {
    let id = Math.max(-1, ...findings.map((f) => f.id));
    const added: Finding[] = findText(texts, query, findings).map((hit) => ({ ...hit, id: ++id, kind: 'custom', status: 'pending' }));
    if (added.length) {
      history = [...history, findings];
      findings = [...findings, ...added];
      pick(added[0].id);
      discard();
    }
    return added.length;
  }

  function hide({ page, start, end, value, quads }: Clue) {
    const id = Math.max(-1, ...findings.map((f) => f.id)) + 1;
    history = [...history, findings];
    findings = [...findings, { id, kind: 'clue', page, start, end, value, quads, status: 'redact' }];
    discard();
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

  const save = () =>
    work('Building and checking…', async () => {
      discard();
      const out = await exportPdf(bytes!, pages, findings);
      const run = await check(out);
      results = [
        ...run.map((c) => ({ name: c.name, state: c.passed ? ('Passed' as const) : ('Failed' as const) })),
        { name: 'Black boxes solid (not built yet)', state: 'Not run' },
        { name: 'OCR search (not built yet)', state: 'Not run' },
      ];
      if (run.every((c) => c.passed)) link = URL.createObjectURL(new Blob([out.slice()], { type: 'application/pdf' }));
    });
</script>

<svelte:head><title>PrivateDrop: redact a PDF on your device</title></svelte:head>

<header>
  <strong>PrivateDrop</strong>
  <span>On-device only · early demo</span>
</header>

<main>
  {#if !bytes}
    <section class="panel start">
      <h1>Share documents, not your private information.</h1>
      <p>Your file stays on this device. You decide what gets removed.</p>
      <label>What are you opening?
        <select bind:value={profile} disabled={busy}>
          {#each Object.entries(PROFILES) as [value, label]}<option {value}>{label}</option>{/each}
        </select>
      </label>
      <label>Open a PDF
        <input type="file" accept="application/pdf" disabled={busy}
          onchange={(e) => { const file = e.currentTarget.files?.[0]; if (file) load(async () => new Uint8Array(await file.arrayBuffer())); }} />
      </label>
      <button class="action" disabled={busy} onclick={() => load(sample)}>Try a made-up sample</button>
      <p><small>Suggests details found in selectable text. It will miss some, so read every page.</small></p>
      <p role="status">{message}</p>
    </section>
  {:else}
    <div class="bar">
      <button onclick={() => { discard(); bytes = undefined; }}>New document</button>
      <button disabled={!history.length || busy} onclick={undo}>Undo</button>
      <button aria-pressed={drawing} disabled={busy} onclick={() => { drawing = !drawing; preview = false; }}>Draw box</button>
      <button aria-pressed={preview} onclick={() => { preview = !preview; drawing = false; }}>Preview redactions</button>
      <button aria-label="Zoom out" onclick={() => (zoom = Math.max(60, zoom - 10))}>−</button>
      <span>{zoom}%</span>
      <button aria-label="Zoom in" onclick={() => (zoom = Math.min(170, zoom + 10))}>+</button>
      <button class="action" disabled={busy || pending > 0} onclick={save}>Export and check</button>
      <span role="status">{message || (pending ? `${pending} left to decide` : '')}</span>
    </div>
    {#each warnings as warning}<p class="panel"><strong>{warning}</strong></p>{/each}

    {#if results.length}
      <section class="panel">
        <h2>{failed ? 'A check failed' : 'Some checks were not run'}</h2>
        <ul>{#each results as r}<li><strong>{r.state}</strong>: {r.name}</li>{/each}</ul>
        {#if link}
          <label><input type="checkbox" bind:checked={understood} /> I understand that two checks were not run.</label>
          {#if understood}<p><a class="action" href={link} download="redacted.pdf">Download redacted.pdf</a></p>{/if}
        {/if}
      </section>
    {/if}

    <ClueMap {clues} onhide={hide} />

    <div class="layout">
      <nav class="panel thumbs" aria-label="Pages">
        {#each { length: pages } as _, i}
          <button aria-current={page === i + 1 ? 'page' : undefined} onclick={() => (page = i + 1)}>
            <PageView {bytes} page={i + 1} />
            Page {i + 1} · {findings.filter((f) => f.page === i + 1).length} found
          </button>
        {/each}
      </nav>
      <section class="viewer" aria-label="Document">
        <div style="width: {zoom}%"><PageView {bytes} {page} {findings} {active} black={preview} onpick={pick} {drawing} ondraw={addBox} /></div>
      </section>
      <FindingsPanel {findings} {active} onpick={pick} ondecide={decide} onfind={find} />
    </div>
  {/if}
</main>

<style>
  header { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.5rem; padding: 0.8rem 1.2rem; background: white; border-bottom: 1px solid var(--line); }
  main { padding: 1rem; display: grid; gap: 0.8rem; }
  .start { max-width: 36rem; margin: 2rem auto; display: grid; gap: 1rem; text-align: center; justify-items: center; }
  .bar { display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: center; }
  .layout { display: grid; gap: 0.8rem; grid-template-columns: 10rem minmax(0, 1fr) 21rem; align-items: start; }
  .thumbs { display: grid; gap: 0.6rem; max-height: 75vh; overflow: auto; }
  .thumbs button { padding: 0.4rem; }
  .thumbs button[aria-current] { border: 2px solid var(--mint); }
  .viewer { overflow: auto; max-height: 80vh; background: #e9eef5; border-radius: 12px; padding: 1rem; }
  .viewer > div { margin: auto; }
  @media (max-width: 60rem) {
    .layout { grid-template-columns: minmax(0, 1fr); }
    .thumbs { grid-auto-flow: column; grid-auto-columns: 7rem; }
  }
</style>
