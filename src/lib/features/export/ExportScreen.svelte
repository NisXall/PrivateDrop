<script lang="ts">
  import { report } from '#lib/export/report';
  import { textCopy } from '#lib/export/text';
  import Results from '#lib/features/export/Results.svelte';
  import PageView from '#lib/features/review/PageView.svelte';
  import type { Session } from '#lib/state/session.svelte';

  let { doc }: { doc: Session } = $props();
</script>

<div class="export">
  <button class="back" onclick={() => doc.discard()}>← Return to review</button>
  <div class="columns">
    <section class="panel" aria-label="Redacted preview">
      <PageView bytes={doc.bytes!} page={doc.page} findings={doc.findings} black />
      <div class="pager">
        <button aria-label="Previous page" disabled={doc.page === 1} onclick={() => doc.page--}>‹</button>
        <span>Page {doc.page} of {doc.pages}</span>
        <button aria-label="Next page" disabled={doc.page === doc.pages} onclick={() => doc.page++}>›</button>
      </div>
    </section>
    <div>
      <Results
        results={doc.results}
        failed={doc.failed}
        link={doc.link}
        report={report(doc.pages, doc.findings, doc.warnings, doc.results)}
        text={textCopy(doc.texts, doc.findings)}
        bind:understood={doc.understood}
      />
      {#each doc.warnings as warning (warning)}
        <p><small>{warning}</small></p>
      {/each}
    </div>
  </div>
</div>

<style>
  .export {
    width: min(70rem, 94%);
    margin: 1.5rem auto;
  }
  .columns {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    gap: 1rem;
    align-items: start;
    margin-top: 1rem;
  }
  .pager {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 0.8rem;
    margin-top: 0.8rem;
  }
</style>
