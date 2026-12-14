const CACHE = 'ration-refresh-ingredients';
const ASSETS = ['./', 'index.html', 'styles.css', 'fixes.css', 'week-dec15.js?v=ingredients', 'app.js', 'manifest.webmanifest', 'icon.svg'];
const scope = self.registration.scope;

self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ASSETS.map(path => new Request(new URL(path, scope), { cache: 'reload' })));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('ration-') && key !== CACHE) await caches.delete(key);
    }
    await self.clients.claim();
  })());
});

async function loadAsset(request) {
  // The explicit online probe must fail offline so the page can show a status.
  if (request.cache === 'no-store' && request.mode !== 'navigate') return fetch(request);

  const cache = await caches.open(CACHE);
  const cacheKey = request.mode === 'navigate' ? scope : request;
  try {
    const response = await fetch(request, { cache: 'no-cache' });
    if (!response.ok) throw new Error('Network response unavailable');
    await cache.put(cacheKey, response.clone());
    return response;
  } catch {
    return await cache.match(cacheKey) || Response.error();
  }
}

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method === 'GET' && request.url.startsWith(scope)) {
    event.respondWith(loadAsset(request));
  }
});
