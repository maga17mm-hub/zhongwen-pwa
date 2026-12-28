const CACHE_NAME = 'zhongwen-pwa-v15';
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
  './src/ui.js',
  './src/data/curriculum.js',
  './src/data/dictionary.js',
  './src/data/block0.js',
  './src/data/blocks1to2.js',
  './src/data/blocks3to4.js',
  './src/data/blocks5to6.js',
  './src/data/blocks7to8.js',
  './src/data/audioManifest.js',
  './src/data/syllabKeys.js',
  './src/components/onboardingView.js',
  './src/components/homeView.js',
  './src/components/learnView.js',
  './src/components/lessonView.js',
  './src/components/quizView.js',
  './src/components/dictionaryView.js',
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
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (event) => {
  if (event.data?.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Корректный ответ 206 Partial Content для <audio> Range-запросов (критично для Safari / iOS PWA!)
async function buildRangeResponse(request, fullResponse) {
  const rangeHeader = request.headers.get('range');
  if (!rangeHeader) return fullResponse;

  const buf = await fullResponse.arrayBuffer();
  const total = buf.byteLength;
  const match = /bytes=(\d+)-(\d*)/.exec(rangeHeader);
  if (!match) return new Response(buf, { status: 200, headers: fullResponse.headers });

  const start = Number(match[1]);
  const end = match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (start >= total || start > end) {
    return new Response('', {
      status: 416,
      headers: { 'Content-Range': `bytes */${total}` }
    });
  }

  const sliced = buf.slice(start, end + 1);
  return new Response(sliced, {
    status: 206,
    statusText: 'Partial Content',
    headers: {
      'Content-Type': fullResponse.headers.get('Content-Type') || 'audio/mpeg',
      'Content-Range': `bytes ${start}-${end}/${total}`,
      'Content-Length': String(sliced.byteLength),
      'Accept-Ranges': 'bytes'
    }
  });
}

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;

  // Аудио и иконки: cache-first с корректной поддержкой Range-запросов
  if (url.pathname.includes('/audio/') || url.pathname.includes('/icons/')) {
    const cacheKey = new Request(url.href);
    event.respondWith((async () => {
      const cached = await caches.match(cacheKey);
      if (cached) {
        return event.request.headers.has('range')
          ? buildRangeResponse(event.request, cached.clone())
          : cached;
      }

      // Если браузер прислал Range-запрос, пробрасываем его напрямую в сеть, чтобы не сломать потоковый <audio>
      if (event.request.headers.has('range')) {
        return fetch(event.request);
      }

      const response = await fetch(event.request);
      if (response && response.status === 200) {
        const copy = response.clone();
        caches.open(CACHE_NAME).then((cache) => cache.put(cacheKey, copy));
      }
      return response;
    })());
    return;
  }

  // HTML / CSS / JS: network-first, чтобы обновления на GitHub Pages применялись сразу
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
