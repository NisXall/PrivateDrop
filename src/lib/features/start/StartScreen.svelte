<script lang="ts">
  import Icon from '#lib/ui/Icon.svelte';

  import { PROFILES, type Profile } from '#lib/detect/profiles/index';

  interface Props {
    profile: Profile;
    busy: boolean;
    message: string;
    onload: (source: () => Promise<Uint8Array>) => void;
    onsample: () => void;
  }
  let { profile = $bindable(), busy, message, onload, onsample }: Props = $props();
  let over = $state(false);
  let input: HTMLInputElement;

  function open(file?: File) {
    if (file && !busy) onload(async () => new Uint8Array(await file.arrayBuffer()));
  }
</script>

<!-- A file can be dropped anywhere on this screen. The button does the same by keyboard. -->
<svelte:window
  ondragover={(e) => {
    e.preventDefault();
    over = true;
  }}
  ondragleave={(e) => {
    if (!e.relatedTarget) over = false;
  }}
  ondrop={(e) => {
    e.preventDefault();
    over = false;
    open(e.dataTransfer?.files[0]);
  }}
/>

<div class="start">
  <section class="intro">
    <p class="eyebrow">Private by design</p>
    <h1>Remove private details before you share.</h1>
    <p>Open a document, choose what to hide and download a redacted copy. It all happens on your device.</p>
    <ul>
      <li><Icon name="lock" /> Nothing is uploaded</li>
      <li><Icon name="check" /> You approve every change</li>
      <li><Icon name="shield" /> The new file is checked before download</li>
    </ul>
  </section>

  <section>
    <label class="type">
      What are you opening?
      <select bind:value={profile} disabled={busy}>
        {#each Object.entries(PROFILES) as [value, { label }] (value)}
          <option {value}>{label}</option>
        {/each}
      </select>
    </label>
    <div class="drop" class:over>
      <strong>{over ? 'Drop to read your file' : 'Drop your document here'}</strong>
      <small>PDF, PNG or JPEG, up to 20 MB and 20 pages</small>
      <button class="action" disabled={busy} onclick={() => input.click()}>Choose a file</button>
      <input
        bind:this={input}
        type="file"
        hidden
        accept="application/pdf,image/png,image/jpeg"
        onchange={(e) => {
          open(e.currentTarget.files?.[0]);
          e.currentTarget.value = '';
        }}
      />
    </div>
    <div class="after">
      <button disabled={busy} onclick={onsample}>Try a made-up sample</button>
      <span class="badge"><Icon name="lock" size={15} /> Works offline after first load</span>
    </div>
    <p><small>Suggestions can miss things, so read every page.</small></p>
    <p role="status">{message}</p>
  </section>
</div>

<style>
  .start {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
    gap: 2.5rem;
    width: min(66rem, 94%);
    margin: auto;
    padding: 1.5rem 0;
  }
  .intro {
    border-left: 2px solid var(--mint);
    padding-left: 1.4rem;
    align-self: start;
  }
  .eyebrow {
    color: var(--mint);
    font-family: 'IBM Plex Mono', monospace;
    text-transform: uppercase;
    letter-spacing: 0.14em;
  }
  h1 {
    font-size: clamp(2rem, 5vw, 3rem);
    line-height: 1.1;
    margin: 0.5rem 0 1rem;
  }
  .intro p,
  ul {
    color: var(--muted);
    line-height: 1.7;
  }
  .type,
  .drop {
    display: grid;
    gap: 0.6rem;
  }
  .drop {
    justify-items: center;
    margin: 0.8rem 0;
    padding: 2.5rem 1rem;
    border: 1px dashed var(--edge);
    background: var(--shell) radial-gradient(#e7e0cc29 0.75px, transparent 1px) 0 0 / 20px 20px;
  }
  .drop.over {
    border-color: var(--mint);
    background-color: #302919;
  }
  ul {
    list-style: none;
    padding: 0;
  }
  li {
    display: flex;
    align-items: center;
    gap: 0.6rem;
    color: var(--ink);
  }
  li :global(svg) {
    color: var(--good);
  }
  .after {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.8rem;
  }
  .badge {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    border: 1px solid #356248;
    background: #18281e;
    color: var(--good);
    padding: 0.2rem 0.5rem;
    font:
      500 0.85rem 'IBM Plex Mono',
      monospace;
  }
  select {
    background: var(--base);
    color: var(--ink);
    border: 1px solid var(--edge);
    padding: 0 0.6rem;
  }
</style>
