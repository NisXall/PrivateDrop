<script lang="ts">
  import { asset } from '$app/paths';
</script>

<footer>
  <span>Your document never leaves this device.</span>
  <img src={asset('aossie.png')} alt="AOSSIE" height="44" />
</footer>

<style>
  footer {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.6rem;
    padding: 0.7rem 1.2rem;
    border-top: 1px solid var(--line);
    color: var(--muted);
  }
  img {
    height: 44px;
    width: auto;
  }
</style>
