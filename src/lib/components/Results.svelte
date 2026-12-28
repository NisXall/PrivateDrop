<script lang="ts">
  interface Props {
    results: { name: string; state: 'Passed' | 'Failed' | 'Not run' }[];
    failed: boolean;
    link: string;
    understood: boolean;
    report: string;
    text: string;
  }
  let { results, failed, link, understood = $bindable(), report, text }: Props = $props();
  let showText = $state(false);
  const allPassed = $derived(results.every((r) => r.state === 'Passed'));
  // With something not run, the person has to say they know before downloading.
  const ready = $derived(!!link && (allPassed || understood));
</script>

<section class="panel">
  <h2>
    {failed ? 'A check failed' : allPassed ? 'No leaks found by these checks' : 'Some checks were not run'}
  </h2>
  <ul>
    {#each results as r (r.name)}
      <li>
        <strong class="badge" class:bad={r.state === 'Failed'} class:skip={r.state === 'Not run'}>
          {r.state}
        </strong>: {r.name}
      </li>
    {/each}
  </ul>
  {#if link && !allPassed}
    <label>
      <input type="checkbox" bind:checked={understood} /> I understand that some checks were not run.
    </label>
  {/if}
  <div class="actions">
    {#if ready}
      <!-- A blob link to the new file, not a page of the app. -->
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
      <a class="action" href={link} download="redacted.pdf">Download redacted.pdf</a>
      <button aria-expanded={showText} onclick={() => (showText = !showText)}>Plain-text copy</button>
    {/if}
    <!-- A file made on this device, not a page of the app. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <a
      class="button"
      href="data:text/plain;charset=utf-8,{encodeURIComponent(report)}"
      download="privatedrop-report.txt"
    >
      Download report
    </a>
  </div>
  {#if showText && ready}
    <p><small>Not covered by the checks above. Read it before sharing.</small></p>
    <textarea readonly rows="8" aria-label="Plain-text copy" value={text}></textarea>
  {/if}
</section>

<style>
  .badge {
    display: inline-block;
    padding: 0.1rem 0.5rem;
    margin-bottom: 0.3rem;
    border-radius: 6px;
    background: #e1f6ef;
    color: #19654f;
  }
  .bad {
    background: #fcebed;
    color: #a33240;
  }
  .skip {
    background: #fff3d9;
    color: #825200;
  }
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: 0.5rem;
    margin-top: 0.8rem;
  }
  textarea {
    width: 100%;
  }
</style>
