<script lang="ts">
  let { page, total, oncancel }: { page: number; total: number; oncancel: () => void } = $props();
</script>

<section class="panel reading">
  <h1>Reading your document</h1>
  <p>Text and private details are found on this device. A picture can take longer.</p>
  <progress aria-label="Pages read" max={total || 1} value={total ? page - 1 : undefined}></progress>
  <p role="status">{total ? `Page ${page} of ${total}` : 'Opening…'}</p>
  <button onclick={oncancel}>Cancel</button>
</section>

<style>
  .reading {
    width: min(36rem, 92%);
    margin: 4rem auto;
    border-top: 2px solid var(--mint);
    padding: 1.5rem;
  }
  progress {
    width: 100%;
    accent-color: var(--mint);
  }
</style>
