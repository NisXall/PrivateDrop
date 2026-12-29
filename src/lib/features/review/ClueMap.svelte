<script lang="ts">
  import type { Clue } from '#lib/identity/clues';

  let { clues, onhide }: { clues: Clue[]; onhide: (clue: Clue) => void } = $props();
  const categories = $derived(new Set(clues.map((c) => c.category)).size);
</script>

{#if categories >= 3}
  <section aria-label="Identity warning">
    <strong>Together these may identify you ({categories} kinds)</strong>
    <ul>
      {#each clues as clue, i (clue.id)}
        {#if i}<li aria-hidden="true">+</li>{/if}
        <li class="chip">
          <span title={clue.value}><small>{clue.category}</small> {clue.value}</span>
          <button aria-label="Hide {clue.category}: {clue.value}" onclick={() => onhide(clue)}>Hide</button>
        </li>
      {/each}
    </ul>
    <small>A rule of thumb that can miss clues.</small>
  </section>
{/if}

<style>
  section {
    padding: 0.6rem 1rem;
    border-left: 2px solid var(--warn);
    background: #2a2316;
    max-height: 11rem;
    overflow: auto;
  }
  strong {
    color: var(--warn);
  }
  ul {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.4rem;
    margin: 0.4rem 0;
    padding: 0;
    list-style: none;
  }
  .chip {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    border: 1px solid #655031;
    padding-left: 0.6rem;
  }
  .chip span {
    max-width: 16rem;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .chip button {
    border-width: 0 0 0 1px;
    border-radius: 0;
  }
  small {
    color: var(--muted);
  }
</style>
