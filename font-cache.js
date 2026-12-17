// Astro fingerprints font URLs, so a changed font gets a new cache key.
const fontCache = 'milmon-fonts-v1';

self.addEventListener('activate', event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener('fetch', event => {
  const { request } = event;
  if (request.method !== 'GET' || request.destination !== 'font') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || !url.pathname.startsWith('/_astro/')) return;

  event.respondWith(serveFont(event));
});

async function serveFont(event) {
  const { request } = event;
  let cache;
  try {
    cache = await caches.open(fontCache);
    const hit = await cache.match(request);
    if (hit) return hit;
  } catch {
    // Storage can be disabled independently of service workers.
    return fetch(request, { cache: 'force-cache' });
  }

  // Reuse the HTTP cache for fonts loaded before the worker took control.
  const response = await fetch(request, { cache: 'force-cache' });
  if (response.ok && response.status !== 206) {
    event.waitUntil(cache.put(request, response.clone()).catch(error => {
      console.warn('Could not cache font:', error);
    }));
  }
  return response;
}
