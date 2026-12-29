<script lang="ts">
  import ClueMap from '#lib/features/review/ClueMap.svelte';
  import FindingsPanel from '#lib/features/review/FindingsPanel.svelte';
  import PageView from '#lib/features/review/PageView.svelte';
  import type { Session } from '#lib/state/session.svelte';

  let { doc }: { doc: Session } = $props();
  const go = (n: number) => (doc.page = Math.min(doc.pages, Math.max(1, n)));
</script>

<div class="review">
  <div class="top">
    <div class="group">
      <button aria-label="New document" title="New document" onclick={() => (doc.leaving = true)}>←</button>
      <div>
        <h1>Review document</h1>
        <small>{doc.pages} {doc.pages === 1 ? 'page' : 'pages'} · {doc.findings.length} findings</small>
      </div>
    </div>
    <div class="group">
      <span role="status">{doc.message || (doc.pending ? `${doc.pending} left to decide` : 'Ready')}</span>
      <button
        aria-pressed={doc.preview}
        onclick={() => {
          doc.preview = !doc.preview;
          doc.drawing = false;
        }}
      >
        Preview redactions
      </button>
      <button class="action" disabled={doc.busy || doc.pending > 0} onclick={() => doc.save()}>
        Export and check
      </button>
    </div>
  </div>

  <div class="layout">
    <nav class="side" aria-label="Pages">
      <h2>Pages</h2>
      <div class="thumbs">
        {#each Array.from({ length: doc.pages }, (_, i) => i + 1) as n (n)}
          <button class="thumb" aria-current={doc.page === n ? 'page' : undefined} onclick={() => go(n)}>
            <PageView bytes={doc.bytes!} page={n} />
            <small>Page {n} · {doc.findings.filter((f) => f.page === n).length} found</small>
          </button>
        {/each}
      </div>
      <div class="group zoom">
        <button aria-label="Zoom out" onclick={() => (doc.zoom = Math.max(60, doc.zoom - 10))}>−</button>
        <span>{doc.zoom}%</span>
        <button aria-label="Zoom in" onclick={() => (doc.zoom = Math.min(170, doc.zoom + 10))}>+</button>
      </div>
    </nav>

    <section class="middle" aria-label="Document">
      <ClueMap clues={doc.clues} onhide={(clue) => doc.hide(clue)} />
      {#each doc.warnings as warning (warning)}
        <p class="warning">{warning}</p>
      {/each}
      <div class="tools">
        <div class="group">
          <button
            aria-pressed={doc.drawing}
            disabled={doc.busy}
            onclick={() => {
              doc.drawing = !doc.drawing;
              doc.preview = false;
            }}
          >
            Draw box
          </button>
          <button disabled={!doc.history.length || doc.busy} onclick={() => doc.undo()}>Undo</button>
        </div>
        <div class="group">
          <button aria-label="Previous page" disabled={doc.page === 1} onclick={() => go(doc.page - 1)}>
            ‹
          </button>
          <span>{doc.page} / {doc.pages}</span>
          <button aria-label="Next page" disabled={doc.page === doc.pages} onclick={() => go(doc.page + 1)}>
            ›
          </button>
          <button onclick={() => (doc.zoom = 100)}>Fit</button>
        </div>
      </div>
      {#if doc.drawing}
        <p class="warning">
          A drawn box covers only what you drag. It is not checked, so look at it yourself.
        </p>
      {/if}
      <div class="mat">
        <!-- 100% fits the panel, up to a readable width. Zoom scales from there. -->
        <div style="width: calc(min(100%, 52rem) * {doc.zoom / 100})">
          <PageView
            bytes={doc.bytes!}
            page={doc.page}
            findings={doc.findings}
            active={doc.active}
            black={doc.preview}
            drawing={doc.drawing}
            onpick={(id) => doc.pick(id)}
            ondraw={(quad) => doc.addBox(quad)}
          />
        </div>
      </div>
    </section>

    <FindingsPanel
      findings={doc.findings}
      active={doc.active}
      onpick={(id) => doc.pick(id)}
      ondecide={(ids, status) => doc.decide(ids, status)}
      onfind={(query) => doc.find(query)}
    />
  </div>
</div>

<style>
  .top,
  .tools {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.6rem;
    padding: 0.7rem 1rem;
    border-bottom: 1px solid var(--line);
    background: var(--shell);
  }
  .group {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .review {
    display: flex;
    flex: 1;
    flex-direction: column;
  }
  h1 {
    margin: 0;
    font-size: 1.25rem;
  }
  h2 {
    margin: 0;
    font:
      500 0.85rem 'IBM Plex Mono',
      monospace;
    text-transform: uppercase;
  }
  small {
    color: var(--muted);
  }
  .layout {
    display: grid;
    grid-template-columns: 11rem minmax(0, 1fr) 23rem;
    flex: 1 1 0;
    min-height: 30rem;
  }
  .side,
  .middle {
    display: flex;
    flex-direction: column;
    min-height: 0;
  }
  .side {
    gap: 0.7rem;
    padding: 0.8rem;
    border-right: 1px solid var(--line);
    background: var(--shell);
  }
  .thumbs {
    display: grid;
    align-content: start;
    gap: 0.6rem;
    flex: 1;
    overflow: auto;
  }
  .thumb {
    padding: 0.4rem;
  }
  .thumb[aria-current] {
    border-color: var(--mint);
    background: #302919;
  }
  .zoom {
    justify-content: space-between;
  }
  .warning {
    margin: 0;
    padding: 0.6rem 1rem;
    border-left: 2px solid var(--warn);
    background: #2a2316;
    color: var(--warn);
  }
  .mat {
    flex: 1;
    min-height: 0;
    overflow: auto;
    padding: 1.2rem;
    background: #282828 radial-gradient(#e7e0cc29 0.75px, transparent 1px) 0 0 / 20px 20px;
  }
  .mat > div {
    margin: auto;
  }
  @media (max-width: 60rem) {
    .layout {
      display: flex;
      flex-direction: column;
      flex: none;
    }
    .thumbs {
      grid-auto-flow: column;
      grid-auto-columns: 7rem;
    }
    .mat {
      max-height: 70vh;
    }
  }
</style>
