<script lang="ts">
  import Icon from '#lib/ui/Icon.svelte';

  import { asset } from '$app/paths';
</script>

<footer>
  <span>
    <span class="good"><Icon name="lock" size={16} /></span> Your document never leaves this device.
  </span>
  <img src={asset('aossie.png')} alt="AOSSIE" height="34" />
</footer>

<style>
  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.3rem 1.2rem;
    border-top: 1px solid var(--line);
    color: var(--muted);
  }
  span {
    display: flex;
    align-items: center;
    gap: 0.4rem;
  }
  .good {
    color: var(--good);
  }
  img {
    height: 34px;
    width: auto;
  }
</style>
