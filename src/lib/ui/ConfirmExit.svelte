<script lang="ts">
  let { oncancel, onconfirm }: { oncancel: () => void; onconfirm: () => void } = $props();
  let dialog: HTMLDialogElement;
  // showModal keeps keyboard focus inside and lets Escape close it.
  $effect(() => dialog.showModal());
</script>

<dialog bind:this={dialog} onclose={oncancel} aria-labelledby="exit-title">
  <h2 id="exit-title">End this session?</h2>
  <p>
    Your document and choices will be cleared. Anything you have not downloaded is lost. Your original file is
    not changed.
  </p>
  <div>
    <!-- The safe choice comes first, so it gets the focus. -->
    <button onclick={() => dialog.close()}>Keep working</button>
    <button class="end" onclick={onconfirm}>End session</button>
  </div>
</dialog>

<style>
  dialog {
    max-width: min(28rem, 90vw);
    border: 1px solid var(--edge);
    background: var(--surface);
    color: var(--ink);
    padding: 1.5rem;
  }
  dialog::backdrop {
    background: #000a;
  }
  div {
    display: flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 0.6rem;
  }
  .end {
    border-color: var(--bad);
    color: var(--bad);
  }
</style>
