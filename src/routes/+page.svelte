<script lang="ts">
  import '../app.css';
  import { report } from '#lib/export/report';
  import { textCopy } from '#lib/export/text';
  import Results from '#lib/features/export/Results.svelte';
  import ReviewScreen from '#lib/features/review/ReviewScreen.svelte';
  import StartScreen from '#lib/features/start/StartScreen.svelte';
  import { sample } from '#lib/sample';
  import { Session } from '#lib/state/session.svelte';
  import Footer from '#lib/ui/Footer.svelte';
  import Header from '#lib/ui/Header.svelte';

  const doc = new Session();
</script>

<svelte:head><title>PrivateDrop: redact a PDF on your device</title></svelte:head>

<Header step={!doc.bytes ? 0 : doc.results.length ? 2 : 1} />

<main>
  {#if !doc.bytes}
    <StartScreen
      bind:profile={doc.profile}
      busy={doc.busy}
      message={doc.message}
      onload={(source) => doc.load(source)}
      onsample={() => doc.load(sample)}
    />
  {:else}
    {#if doc.results.length}
      <Results
        results={doc.results}
        failed={doc.failed}
        link={doc.link}
        report={report(doc.pages, doc.findings, doc.warnings, doc.results)}
        text={textCopy(doc.texts, doc.findings)}
        bind:understood={doc.understood}
      />
    {/if}

    <ReviewScreen {doc} />
  {/if}
</main>

<Footer />

<style>
  main > :global(section.panel) {
    margin: 1rem;
  }
</style>
