const prefix = 'motiontrace-' + self.registration.scope,
  cacheName = prefix + '-v__REVISION__';
const absolute = (path) => new URL(path, self.registration.scope).href;
const paths = ['index.html', 'manifest.webmanifest', '180.png', '192.png', '512.png'].map(absolute);
const media = new Set(__MEDIA__.map(absolute));
self.addEventListener('install', (e) =>
  e.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      await cache.addAll(paths.map((url) => new Request(url, { cache: 'no-cache' })));
      // Reuse unchanged models when updating the shell offline cache.
      for (const url of media) {
        const hit = await caches.match(url);
        if (hit) await cache.put(url, hit);
      }
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener('activate', (e) =>
  e.waitUntil(
    (async () => {
      for (const k of await caches.keys())
        if (k.startsWith(prefix + '-v') && k !== cacheName) await caches.delete(k);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = e.request.url === self.registration.scope ? paths[0] : e.request.url;
  if (paths.includes(url))
    e.respondWith(caches.open(cacheName).then(async (c) => (await c.match(url)) || fetch(e.request)));
  if (media.has(url)) {
    const result = (async () => {
      const cache = await caches.open(cacheName),
        hit = await cache.match(url);
      if (hit) return { response: hit };
      const response = await fetch(e.request);
      const stored = response.status === 200 ? cache.put(url, response.clone()).catch(() => {}) : null;
      return { response, stored };
    })();
    e.respondWith(result.then((x) => x.response));
    e.waitUntil(result.then((x) => x.stored));
  }
});
self.addEventListener('message', (event) => {
  const port = event.ports[0];
  if (!port || !['save-models', 'check-models'].includes(event.data)) return;
  event.waitUntil(
    (async () => {
      const cache = await caches.open(cacheName);
      for (const url of media) {
        if (await cache.match(url)) continue;
        if (event.data === 'check-models') return port.postMessage('missing');
        await cache.add(url);
      }
      port.postMessage('ready');
    })().catch(() => port.postMessage('error')),
  );
});
