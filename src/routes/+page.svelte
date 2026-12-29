<script lang="ts">
  import '../app.css';
  import ExportScreen from '#lib/features/export/ExportScreen.svelte';
  import ReadingScreen from '#lib/features/reading/ReadingScreen.svelte';
  import SettingsScreen from '#lib/features/settings/SettingsScreen.svelte';
  import ReviewScreen from '#lib/features/review/ReviewScreen.svelte';
  import StartScreen from '#lib/features/start/StartScreen.svelte';
  import { sample } from '#lib/sample';
  import { Session } from '#lib/state/session.svelte';
  import { Updates } from '#lib/state/updates.svelte';
  import UpdateBanner from '#lib/ui/UpdateBanner.svelte';
  import ConfirmExit from '#lib/ui/ConfirmExit.svelte';
  import Footer from '#lib/ui/Footer.svelte';
  import Header from '#lib/ui/Header.svelte';

  const doc = new Session();
  const updates = new Updates();
  const idle = () => !doc.bytes && !doc.reading;

  $effect(() => updates.watch(idle));
  // With nothing open there is nothing to lose, so update at once.
  $effect(() => {
    if (idle()) updates.apply(false);
  });
</script>

<svelte:head><title>PrivateDrop: redact a PDF on your device</title></svelte:head>

<div class="shell">
  <Header
    step={doc.reading ? 1 : !doc.bytes ? 0 : doc.results.length ? 3 : 2}
    onsettings={() => (doc.settings = !doc.settings)}
    onexit={idle() ? undefined : () => (doc.leaving = true)}
  />

  {#if updates.waiting && !idle()}
    <UpdateBanner onupdate={() => updates.apply(true)} />
  {/if}

  <main>
    {#if doc.settings}
      <SettingsScreen
        profile={doc.profile}
        onchoose={(profile) => doc.choose(profile)}
        onback={() => (doc.settings = false)}
      />
    {:else if doc.reading}
      <ReadingScreen page={doc.reading.page} total={doc.reading.total} oncancel={() => doc.cancel()} />
    {:else if !doc.bytes}
      <StartScreen
        bind:profile={doc.profile}
        busy={doc.busy}
        message={doc.message}
        onload={(source) => doc.load(source)}
        onsample={() => doc.load(sample)}
      />
    {:else if doc.results.length}
      <ExportScreen {doc} />
    {:else}
      <ReviewScreen {doc} />
    {/if}
  </main>

  <Footer />

  {#if doc.leaving}
    <ConfirmExit oncancel={() => (doc.leaving = false)} onconfirm={() => doc.end()} />
  {/if}
</div>
