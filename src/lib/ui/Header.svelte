<script lang="ts">
  let { step, onsettings }: { step: number; onsettings: () => void } = $props();
  const steps = ['Start', 'Reading', 'Review', 'Export'];
</script>

<header>
  <strong>
    <svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28">
      <path d="M12 2 4 5v7c0 6 8 10 8 10s8-4 8-10V5z" />
      <path d="m8.5 12 2.5 2.5 4.5-5" />
    </svg>
    PrivateDrop
  </strong>
  <ol aria-label="Progress">
    {#each steps as name, i (name)}
      <li aria-current={step === i ? 'step' : undefined}>{i + 1}. {name}</li>
    {/each}
  </ol>
  <div class="right">
    <span>On-device only</span>
    <button onclick={onsettings}>Settings</button>
  </div>
</header>

<style>
  header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.7rem 1.2rem;
    background: var(--shell);
    border-bottom: 1px solid var(--line);
  }
  strong {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    font-size: 1.15rem;
  }
  svg {
    fill: none;
    stroke: var(--on-accent);
    stroke-width: 1.8;
    background: var(--mint);
    border-radius: 8px;
    padding: 3px;
  }
  .right {
    display: flex;
    align-items: center;
    gap: 0.8rem;
  }
  ol {
    display: flex;
    gap: 0.4rem;
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--muted);
  }
  li {
    padding: 0.3rem 0.7rem;
    border-radius: 8px;
  }
  li[aria-current] {
    background: #302919;
    color: var(--mint);
    font-weight: 700;
  }
</style>
