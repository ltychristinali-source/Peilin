const CACHE_NAME = 'peilin-v1';

const PRECACHE_URLS = [
  '/',
  '/fonts/AK.woff2',
  '/fonts/BK.woff2',
  '/fonts/CK.woff2',
  '/fonts/DK.woff2',
  '/fonts/EK.woff2',
  '/fonts/FK.woff2',
  '/fonts/GK.woff2',
  ...Array.from({ length: 40 }, (_, i) => `/backgrounds/${i + 1}.jpg`),
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_URLS);
    })
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    })
  );
  self.clients.claim();
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  if (request.destination === 'font' || request.url.includes('/backgrounds/') || request.url.includes('/fonts/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        });
      })
    );
    return;
  }

  event.respondWith(
    fetch(request).catch(() => caches.match(request))
  );
});
