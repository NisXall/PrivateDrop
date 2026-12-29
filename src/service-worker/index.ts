import { version } from '$app/env';
import { assets, immutable, prerendered } from '$app/manifest';
import { self } from '$app/service-worker';

// The prefix matters: other sites on the same github.io address share this storage.
const PREFIX = 'privatedrop-';
const CACHE = PREFIX + version;
const FILES = [...immutable, ...assets, ...prerendered].map(
  ({ path }) => new URL(path.replace(/^\//, ''), self.registration.scope).href,
);

// Download the whole app once, so it works with the network off.
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE)
      .then((cache) => cache.addAll(FILES.map((url) => new Request(url, { cache: 'reload' })))),
  );
});

// Runs only after every old tab is closed, so an open document is never disturbed.
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k.startsWith(PREFIX) && k !== CACHE).map((k) => caches.delete(k))),
      ),
  );
});

// Only the app's own files are stored. Documents are never fetched, so never cached.
self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches
      .open(CACHE)
      .then((cache) => cache.match(event.request, { ignoreSearch: true, ignoreVary: true }))
      .then((hit) => hit ?? fetch(event.request)),
  );
});

// The page asks for the new version. Unasked, it only takes over if no other tab is using the app.
self.addEventListener('message', (event) => {
  if (event.data?.type !== 'activate') return;
  event.waitUntil(
    self.clients.matchAll({ type: 'window' }).then((tabs) => {
      if (event.data.force || tabs.length <= 1) return self.skipWaiting();
    }),
  );
});
