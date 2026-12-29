<script lang="ts">
  const paths = {
    lock: 'M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5zM12 15v3',
    shield: 'M12 3 5 6v6c0 5 7 9 7 9s7-4 7-9V6zM9 12l2 2 4-4',
    check: 'm5 12 4 4L19 6',
    settings:
      'M4 7h2.5M11.5 7H20M4 17h8.5M17.5 17H20M6.5 7a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0M12.5 17a2.5 2.5 0 1 0 5 0a2.5 2.5 0 1 0-5 0',
  };
  let { name, size = 18 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<!-- Decoration only: the words beside each icon carry the meaning. -->
<svg aria-hidden="true" viewBox="0 0 24 24" width={size} height={size}><path d={paths[name]} /></svg>

<style>
  svg {
    flex-shrink: 0;
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
