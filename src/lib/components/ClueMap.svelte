<script lang="ts">
  import type { Clue } from '#lib/identity/clues';

  let { clues, onhide }: { clues: Clue[]; onhide: (clue: Clue) => void } = $props();
  const categories = $derived(new Set(clues.map((c) => c.category)).size);
</script>

{#if categories >= 3}
  <section class="panel" aria-label="Identity warning">
    <h2>Together these may identify you ({categories} kinds)</h2>
    <ul>
      {#each clues as clue (clue.id)}
        <li>
          <span><small>{clue.category}</small> {clue.value}</span><button onclick={() => onhide(clue)}>
            Hide
          </button>
        </li>
      {/each}
    </ul>
    <small>A rule of thumb. It can miss clues and does not measure how many people match.</small>
  </section>
{/if}

<style>
  section {
    border-color: #efd9a6;
    background: #fffaec;
  }
  h2 {
    margin: 0 0 0.6rem;
    font-size: 1.05rem;
  }
  /* The vertical line joins the clues, showing that they add up. */
  ul {
    list-style: none;
    margin: 0 0 0.6rem;
    padding: 0;
    border-left: 3px solid #9a6400;
  }
  li {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.25rem 0 0.25rem 0.8rem;
  }
  li small {
    display: inline-block;
    min-width: 6.5rem;
    color: #774e0a;
    font-weight: 700;
  }
</style>
