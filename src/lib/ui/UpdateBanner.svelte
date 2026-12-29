<script lang="ts">
  let { onupdate }: { onupdate: () => void } = $props();
</script>

<div role="status">
  <span>A new version is ready. Updating closes your document.</span>
  <button onclick={onupdate}>Update now</button>
</div>

<style>
  div {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 0.8rem;
    padding: 0.5rem 1rem;
    background: #302919;
    border-bottom: 1px solid var(--mint);
  }
</style>
