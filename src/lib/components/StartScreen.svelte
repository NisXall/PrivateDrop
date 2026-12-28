<script lang="ts">
  import { PROFILES, type Profile } from '#lib/detect/profiles/index';

  interface Props {
    profile: Profile;
    busy: boolean;
    message: string;
    onload: (source: () => Promise<Uint8Array>) => void;
    onsample: () => void;
  }
  let { profile = $bindable(), busy, message, onload, onsample }: Props = $props();

  function choose(e: Event & { currentTarget: HTMLInputElement }) {
    const file = e.currentTarget.files?.[0];
    if (file) onload(async () => new Uint8Array(await file.arrayBuffer()));
  }

  let over = $state(false);
  function drop(e: DragEvent) {
    e.preventDefault();
    over = false;
    const file = e.dataTransfer?.files[0];
    if (file && !busy) onload(async () => new Uint8Array(await file.arrayBuffer()));
  }
</script>

<section class="panel start">
  <h1>Share documents, not your private information.</h1>
  <p>Your file stays on this device. You decide what gets removed.</p>
  <label>
    What are you opening?
    <select bind:value={profile} disabled={busy}>
      {#each Object.entries(PROFILES) as [value, { label }] (value)}
        <option {value}>{label}</option>
      {/each}
    </select>
  </label>
  <!-- Dragging is an extra. The file button inside does the same by keyboard. -->
  <div
    class="drop"
    class:over
    role="group"
    aria-label="Drop a file here"
    ondragover={(e) => {
      e.preventDefault();
      over = true;
    }}
    ondragleave={() => (over = false)}
    ondrop={drop}
  >
    <strong>Drop your document here</strong>
    <small>PDF, PNG or JPEG, up to 20 MB and 20 pages</small>
    <label>
      Open a PDF or picture <input
        type="file"
        accept="application/pdf,image/png,image/jpeg"
        disabled={busy}
        onchange={choose}
      />
    </label>
  </div>
  <button class="action" disabled={busy} onclick={onsample}>Try a made-up sample</button>
  <p><small>Suggests details it can read. It will miss some, so read every page.</small></p>
  <p role="status">{message}</p>
</section>

<style>
  .drop {
    display: grid;
    gap: 0.6rem;
    justify-items: center;
    width: 100%;
    box-sizing: border-box;
    padding: 1.5rem;
    border: 2px dashed #b8c8d9;
    border-radius: 12px;
  }
  .drop.over {
    border-color: #1f7a61;
    background: #e1f6ef;
  }
  .start {
    max-width: 36rem;
    margin: 2rem auto;
    display: grid;
    gap: 1rem;
    text-align: center;
    justify-items: center;
  }
</style>
