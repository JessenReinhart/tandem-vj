const CACHE_NAME = 'tandem-vj-v2';

const PRECACHE_URLS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/icons/icon-192.png',
  '/icons/icon-512.png',
  '/icons/icon-maskable-192.png',
  '/icons/icon-maskable-512.png',
  '/icons/apple-touch-icon.png',
  '/css/components.css',
  '/css/layout.css',
  '/css/overlays.css',
  '/css/tokens.css',
  '/js/main.js',
  '/js/components/add-exercise-sheet.js',
  '/js/components/countdown.js',
  '/js/components/edit-time-sheet.js',
  '/js/components/exercise-detail-sheet.js',
  '/js/components/idle-watchdog.js',
  '/js/components/partner-banner.js',
  '/js/components/rest-timer.js',
  '/js/components/share-card.js',
  '/js/components/sheet.js',
  '/js/components/strength-chart.js',
  '/js/components/toast.js',
  '/js/config/constants.js',
  '/js/config/firebase-config.js',
  '/js/core/firebase-sync.js',
  '/js/core/navigation.js',
  '/js/core/state.js',
  '/js/data/exercises.js',
  '/js/data/seed.js',
  '/js/engine/rig-renderer.js',
  '/js/engine/rig-scheduler.js',
  '/js/utils/clipboard.js',
  '/js/utils/format.js',
  '/js/utils/math.js',
  '/js/views/duo-view.js',
  '/js/views/form-lab-view.js',
  '/js/views/progress-view.js',
  '/js/views/train-view.js',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll(PRECACHE_URLS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)))
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return; // let Firebase/fonts/etc. pass through

  // App shell: network first, fall back to the cached page when offline.
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put('/index.html', copy));
          return response;
        })
        .catch(() =>
          caches
            .match('/index.html')
            .then((cached) => cached || caches.match('/'))
        )
    );
    return;
  }

  // Same-origin assets: cache first, refresh in the background.
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => cached);
      return cached || network;
    })
  );
});
