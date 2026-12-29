<script lang="ts">
  import { nudge, rectBetween, type Rect } from '#lib/review/box';
  import { paint } from '#lib/export/paint';
  import type { Finding } from '#lib/types';

  interface Props {
    bytes: Uint8Array;
    page: number;
    findings?: Finding[];
    black?: boolean;
    active?: number;
    onpick?: (id: number) => void;
    drawing?: boolean;
    ondraw?: (quad: number[][]) => void;
  }
  let {
    bytes,
    page,
    findings = [],
    black = false,
    active,
    onpick,
    drawing = false,
    ondraw,
  }: Props = $props();
  let host: HTMLDivElement;
  let place = $state.raw<(quad: number[][]) => string>();
  let failed = $state(false);
  let toQuad: ((rect: Rect) => number[][]) | undefined;
  let draft = $state.raw<Rect>();
  let from: [number, number] | undefined;

  const point = (e: PointerEvent): [number, number] => {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    return [((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100];
  };
  function finish() {
    // Tiny boxes are accidental clicks.
    if (draft && toQuad && draft.w >= 0.5 && draft.h >= 0.5) ondraw?.(toQuad(draft));
    draft = from = undefined;
  }
  function key(e: KeyboardEvent) {
    if (e.key === 'Escape') draft = undefined;
    else if (e.key === 'Enter') finish();
    else if (e.key.startsWith('Arrow'))
      draft = draft ? nudge(draft, e.key, e.shiftKey) : { x: 40, y: 45, w: 20, h: 5 };
    else return;
    e.preventDefault();
  }

  $effect(() => {
    let stale = false;
    paint(bytes, page, black ? findings : [], 1.5)
      .then((drawn) => {
        if (stale) return;
        // The canvas is drawn by PDF.js, so it is inserted by hand.
        // eslint-disable-next-line svelte/no-dom-manipulating
        host.replaceChildren(drawn.canvas);
        place = drawn.place;
        toQuad = drawn.toQuad;
        failed = false;
      })
      .catch(() => (failed = true));
    return () => (stale = true);
  });
</script>

<div class="sheet">
  <div bind:this={host}></div>
  {#if failed}<p role="alert">This page could not be drawn.</p>{/if}
  {#if drawing && !black}
    <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
    <div
      class="surface"
      role="application"
      tabindex="0"
      aria-label="Draw a box. Drag with the mouse, or use arrow keys to move, Shift and arrows to resize, Enter to add, Escape to cancel."
      onkeydown={key}
      onpointerdown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        from = point(e);
        draft = undefined;
      }}
      onpointermove={(e) => {
        if (from) draft = rectBetween(from, point(e));
      }}
      onpointerup={finish}
      onpointercancel={() => (draft = from = undefined)}
    >
      {#if draft}<div
          class="draft"
          style="left:{draft.x}%;top:{draft.y}%;width:{draft.w}%;height:{draft.h}%"
        ></div>{/if}
    </div>
  {:else if !black && onpick && place}
    {#each findings.filter((f) => f.page === page) as f (f.id)}
      {#each f.quads as quad, i (i)}
        <button
          class="mark {f.status}"
          class:active={active === f.id}
          style={place(quad)}
          aria-label="{f.kind}: {f.value}, {f.status}"
          onclick={() => onpick(f.id)}
        ></button>
      {/each}
    {/each}
  {/if}
</div>

<style>
  .sheet {
    position: relative;
    background: white;
  }
  .sheet :global(canvas) {
    display: block;
    width: 100%;
    height: auto;
  }
  /* Border style differs too, so status never relies on colour alone. */
  .mark {
    position: absolute;
    min-height: 0;
    padding: 0;
    border-radius: 2px;
  }
  .pending {
    border: 2px dashed #9a6400;
    background: #ffe4a055;
  }
  .redact {
    border: 2px solid #111c2d;
    background: #111c2d66;
  }
  .keep {
    border: 2px dotted #1f7a61;
    background: #b5e3d533;
  }
  .surface {
    position: absolute;
    inset: 0;
    cursor: crosshair;
    touch-action: none;
  }
  .draft {
    position: absolute;
    border: 2px dashed var(--mint);
    background: #b9d0ff66;
  }
  .active {
    outline: 3px solid var(--mint);
    outline-offset: 1px;
  }
</style>
