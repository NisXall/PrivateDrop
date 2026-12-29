<script lang="ts">
  import { version } from '$app/env';
  import { asset } from '$app/paths';
  import { PROFILES, type Profile } from '#lib/detect/profiles/index';

  interface Props {
    profile: Profile;
    onchoose: (profile: Profile) => void;
    onback: () => void;
  }
  let { profile, onchoose, onback }: Props = $props();
  let offline = $state(false);
  let confirming = $state(false);
  let message = $state('');

  $effect(() => {
    void navigator.serviceWorker?.getRegistration().then((r) => (offline = !!r?.active));
  });

  async function remove() {
    // Only this app's caches: other sites can share the same address.
    const keys = (await caches.keys()).filter((k) => k.startsWith('privatedrop-'));
    await Promise.all(keys.map((k) => caches.delete(k)));
    await (await navigator.serviceWorker?.getRegistration())?.unregister();
    offline = false;
    confirming = false;
    message = 'Saved app files deleted. Reload while online to save them again.';
  }
</script>

<div class="settings">
  <button onclick={onback}>← Back</button>
  <h1>Settings and privacy</h1>

  <section class="panel">
    <h2>Detection</h2>
    <label>
      Default document type
      <select value={profile} onchange={(e) => onchoose(e.currentTarget.value as Profile)}>
        {#each Object.entries(PROFILES) as [value, { label }] (value)}
          <option {value}>{label}</option>
        {/each}
      </select>
    </label>
    <p>Optional name detection with an on-device model is not available yet.</p>
  </section>

  <section class="panel">
    <h2>Offline and storage</h2>
    <p>{offline ? 'Ready to work offline.' : 'Not saved for offline use.'}</p>
    <p><small>App version {version}. Documents are never saved.</small></p>
    {#if confirming}
      <p>Delete the saved app files? The app will need the internet again.</p>
      <button onclick={remove}>Yes, delete</button>
      <button onclick={() => (confirming = false)}>Cancel</button>
    {:else}
      <button onclick={() => (confirming = true)}>Delete saved app files</button>
    {/if}
    <p role="status">{message}</p>
  </section>

  <section class="panel">
    <h2>What is and isn’t protected</h2>
    <p>
      The exported file is made of page pictures, so hidden text and file details are not carried over. Missed
      items, faces, signatures, QR codes and clues someone already knows are not protected. Your original file
      is unchanged.
    </p>
    <p>
      Built for current desktop Chrome, Edge and Firefox. Firefox and phones have not been fully tested yet.
    </p>
  </section>

  <section class="panel">
    <h2>About</h2>
    <p>PrivateDrop is free and open source under GPL v3.</p>
    <!-- An outside link the person chooses to open, not a page of the app. -->
    <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
    <p><a href="https://github.com/NisXall/PrivateDrop" target="_blank" rel="noreferrer">Source code</a></p>
    <p><small>Uses PDF.js, pdf-lib, Tesseract.js, Inter and IBM Plex Mono. See CREDITS.md.</small></p>
    <img src={asset('aossie.png')} alt="AOSSIE" height="80" />
  </section>
</div>

<style>
  .settings {
    width: min(66rem, 94%);
    margin: 1.5rem auto;
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 24rem), 1fr));
    align-items: start;
    gap: 1rem;
    justify-items: start;
  }
  h1 {
    grid-column: 1 / -1;
    margin: 0;
  }
  .settings > button {
    grid-column: 1 / -1;
  }
  section {
    justify-self: stretch;
  }
  select {
    background: var(--base);
    color: var(--ink);
    border: 1px solid var(--edge);
  }
  a {
    color: var(--mint);
  }
  img {
    height: 80px;
    width: auto;
  }
</style>
