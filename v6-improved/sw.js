const scope = new URL(self.registration.scope);
const prefix = 'kirameki-jewel::' + scope.pathname + '::';
const cacheName = prefix + '5';
const assets = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png']
  .map(path => new URL(path, scope).href);
const index = new URL('./index.html', scope).href;
const home = new URL('./', scope).href;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(cacheName);
    await cache.addAll(assets.map(url => new Request(url, {cache: 'reload'})));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== cacheName)
      .map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  const canonical = url.origin + url.pathname;
  if (!assets.includes(canonical)) return;
  event.respondWith((async () => {
    const cache = await caches.open(cacheName);
    const navigation = event.request.mode === 'navigate' && (canonical === home || canonical === index);
    if (!navigation) return (await cache.match(canonical)) || fetch(event.request);
    try {
      const response = await fetch(event.request);
      if (response.ok) return response;
      if (response.status < 500) return response;
    } catch {
      // The game shell was downloaded at installation.
    }
    return (await cache.match(index)) || Response.error();
  })());
});
