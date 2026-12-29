import { untrack } from 'svelte';

/** Notices a newly deployed version and switches to it without losing an open document. */
export class Updates {
  waiting = $state.raw<ServiceWorker>();
  private asked = false;
  private forced = false;

  /** Starts watching. Returns a function that stops. */
  watch(idle: () => boolean) {
    const workers = navigator.serviceWorker;
    if (!workers) return;
    const stop = new AbortController();
    const { signal } = stop;
    let timer: ReturnType<typeof setInterval>;

    workers.addEventListener(
      'controllerchange',
      () => {
        if (this.forced || (this.asked && untrack(idle))) location.reload();
      },
      { signal },
    );

    void workers.ready.then((registration) => {
      if (signal.aborted) return;
      const found = () => {
        if (registration.waiting && workers.controller) this.waiting = registration.waiting;
      };
      const follow = () => registration.installing?.addEventListener('statechange', found);
      registration.addEventListener('updatefound', follow, { signal });
      follow();
      found();
      // Look again when the tab is opened, and every half hour.
      const look = () => {
        if (document.visibilityState === 'visible') registration.update().catch(() => {});
      };
      document.addEventListener('visibilitychange', look, { signal });
      timer = setInterval(look, 30 * 60_000);
      look();
    });

    return () => {
      stop.abort();
      clearInterval(timer);
    };
  }

  /** force: the person pressed "Update now", accepting that the document closes. */
  apply(force: boolean) {
    if (!this.waiting) return;
    this.asked = true;
    this.forced = force;
    this.waiting.postMessage({ type: 'activate', force });
  }
}
