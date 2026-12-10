const CACHE_PREFIX = 'similo-pwa-';
const CACHE_NAME = 'similo-pwa-v5';
const FONTS_CACHE = 'similo-pwa-fonts-v1';
const LEGACY_CACHE_PREFIX = 'SimiloV';

const RELATIVE_ASSETS = [
  './',
  './index.html',
  './styles.css',
  './script.js',
  './manifest.json',
  './sound/click.mp3',
  './sound/drop.mp3',
  './img/deck/animals.jpg',
  './img/deck/wildanimals.jpg',
  './img/deck/fables.jpg',
  './img/deck/history.jpg',
  './img/deck/myths.jpg',
  './img/deck/spookies.jpg',
  './img/deck/hogwarts.jpg',
  './img/deck/tvary.jpg',
  './img/deck/starWars.jpg',
  './img/deck/marveldc.jpg',
  './img/back/animals.jpg',
  './img/back/wildanimals.jpg',
  './img/back/fables.jpg',
  './img/back/history.jpg',
  './img/back/myths.jpg',
  './img/back/spookies.jpg',
  './img/back/hogwarts.jpg',
  './img/back/tvary.jpg',
  './img/back/starWars.jpg',
  './img/back/marveldc.jpg',
  './img/favicon.ico',
  './img/icon_x48.png',
  './img/icon_x72.png',
  './img/icon_x96.png',
  './img/icon_x128.png',
  './img/icon_x192.png',
  './img/icon_x384.png',
  './img/icon_x512.png',
  './img/icon_x1024.png',
];

function resolveScopedUrl(relPath) {
  return new URL(relPath, self.registration.scope).href;
}

function isOwnedCache(name) {
  return name.startsWith(CACHE_PREFIX) || name.startsWith(LEGACY_CACHE_PREFIX);
}

async function precacheAll() {
  const cache = await caches.open(CACHE_NAME);
  const urls = RELATIVE_ASSETS.map(resolveScopedUrl);
  let cachedCount = 0;

  // Кэшируем по одному с bypass HTTP-кэша для свежести, сообщая прогресс клиентам
  for (const url of urls) {
    try {
      const response = await fetch(new Request(url, { cache: 'reload' }));
      if (response && response.ok) {
        await cache.put(url, response.clone());
        cachedCount += 1;
      }
    } catch {
      const existing = await cache.match(url);
      if (existing) cachedCount += 1;
    }
  }

  return { cachedCount, total: urls.length };
}

async function notifyClients(payload) {
  const allClients = await self.clients.matchAll({ includeUncontrolled: true, type: 'window' });
  allClients.forEach((client) => {
    if (client.url.startsWith(self.registration.scope)) {
      client.postMessage(payload);
    }
  });
}

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(
    precacheAll().then((stats) =>
      notifyClients({ type: 'SIMILO_CACHE_STATUS', ready: stats.cachedCount === stats.total, ...stats })
    )
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) =>
        Promise.all(
          names
            .filter((name) => isOwnedCache(name) && name !== CACHE_NAME && name !== FONTS_CACHE)
            .map((name) => caches.delete(name))
        )
      )
      .then(() => self.clients.claim())
      .then(async () => {
        const cache = await caches.open(CACHE_NAME);
        const keys = await cache.keys();
        await notifyClients({
          type: 'SIMILO_CACHE_STATUS',
          ready: keys.length >= RELATIVE_ASSETS.length,
          cachedCount: keys.length,
          total: RELATIVE_ASSETS.length,
        });
      })
  );
});

self.addEventListener('message', (event) => {
  if (!event.data || typeof event.data !== 'object') return;
  if (event.data.type === 'SIMILO_CHECK_CACHE') {
    event.waitUntil(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        const urls = RELATIVE_ASSETS.map(resolveScopedUrl);
        let cachedCount = 0;
        for (const url of urls) {
          const hit = await cache.match(url, { ignoreSearch: true });
          if (hit) cachedCount += 1;
        }
        const payload = {
          type: 'SIMILO_CACHE_STATUS',
          ready: cachedCount === urls.length,
          cachedCount,
          total: urls.length,
        };
        if (event.source && typeof event.source.postMessage === 'function') {
          event.source.postMessage(payload);
        } else {
          await notifyClients(payload);
        }
      })()
    );
  }
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  const scope = self.registration.scope;

  // Кэшируем шрифты Google Fonts в собственный отдельный кэш Similo
  if (url.origin === 'https://fonts.googleapis.com' || url.origin === 'https://fonts.gstatic.com') {
    event.respondWith(
      caches.open(FONTS_CACHE).then(async (cache) => {
        const cached = await cache.match(request);
        if (cached) return cached;
        try {
          const fresh = await fetch(request);
          if (fresh && (fresh.ok || fresh.type === 'opaque')) {
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          return new Response('', { status: 204 });
        }
      })
    );
    return;
  }

  // Строгая изоляция: перехватываем ТОЛЬКО запросы внутри области нашего приложения (GitHub Pages subpath safe)
  if (!url.href.startsWith(scope)) {
    return;
  }

  const isNavigate = request.mode === 'navigate';
  const isCoreFile =
    isNavigate ||
    url.pathname.endsWith('.html') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('manifest.json');

  if (isCoreFile) {
    event.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_NAME);
        try {
          const fresh = await fetch(request);
          if (fresh && fresh.ok) {
            cache.put(request, fresh.clone());
          }
          return fresh;
        } catch {
          const cached = await cache.match(request, { ignoreSearch: true });
          if (cached) return cached;
          if (isNavigate) {
            const indexFallback =
              (await cache.match(resolveScopedUrl('./index.html'))) ||
              (await cache.match(resolveScopedUrl('./')));
            if (indexFallback) return indexFallback;
          }
          return new Response('Offline', { status: 503, statusText: 'Offline' });
        }
      })()
    );
    return;
  }

  // Изображения и звуки: Cache-First для мгновенной автономной работы
  event.respondWith(
    (async () => {
      const cache = await caches.open(CACHE_NAME);
      const cached = await cache.match(request, { ignoreSearch: true });
      if (cached) return cached;
      try {
        const fresh = await fetch(request);
        if (fresh && fresh.ok) {
          cache.put(request, fresh.clone());
        }
        return fresh;
      } catch {
        return new Response('', { status: 404 });
      }
    })()
  );
});
