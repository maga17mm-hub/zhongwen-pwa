const CACHE_NAME = 'zhongwen-pwa-v14';
const ASSETS = [
  './',
  './index.html',
  './styles.css',
  './manifest.webmanifest',
  './icons/icon.svg',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './src/app.js',
  './src/audio.js',
  './src/icons.js',
  './src/storage.js',
  './src/data/curriculum.js',
  './src/data/block0.js',
  './src/data/blocks1to2.js',
  './src/data/blocks3to4.js',
  './src/data/blocks5to6.js',
  './src/data/blocks7to8.js',
  './src/data/audioManifest.js',
  './src/data/syllabKeys.js',
  './src/components/lessonView.js',
  './src/components/quizView.js',
  './src/components/profileView.js',
  './src/components/phoneticsLab.js',
  './src/components/hanziPad.js',
  './src/components/pitchLab.js',
  './src/components/articulationGuide.js'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
      .catch(() => caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Для аудио и иконок: cache-first (мгновенный отклик и экономия трафика)
  if (url.pathname.includes('/audio/') || url.pathname.includes('/icons/')) {
    event.respondWith(
      caches.match(event.request).then((cached) => {
        if (cached) return cached;
        return fetch(event.request).then((response) => {
          if (response && response.status === 200) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
          }
          return response;
        });
      })
    );
    return;
  }

  // Для HTML/CSS/JS: network-first, чтобы обновления на GitHub Pages сразу применялись
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (response && response.status === 200 && response.type === 'basic') {
          const copy = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
        }
        return response;
      })
      .catch(() => caches.match(event.request).then((c) => c || caches.match('./index.html')))
  );
});
