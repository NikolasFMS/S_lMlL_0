const CACHE_NAME = 'SimiloV4';
const URLS_TO_CACHE = [
    'index.html',
    'styles.css',
    'script.js',
    'manifest.json',
    'sound/click.mp3',
    'sound/drop.mp3',

    // Карты и рубашки
    'img/deck/animals.jpg',
    'img/deck/wildanimals.jpg',
    'img/deck/fables.jpg',
    'img/deck/history.jpg',
    'img/deck/myths.jpg',
    'img/deck/spookies.jpg',
    'img/deck/hogwarts.jpg',
    'img/deck/tvary.jpg',
    'img/deck/starWars.jpg',
    'img/deck/marveldc.jpg',
    'img/back/animals.jpg',
    'img/back/wildanimals.jpg',
    'img/back/fables.jpg',
    'img/back/history.jpg',
    'img/back/myths.jpg',
    'img/back/spookies.jpg',
    'img/back/hogwarts.jpg',
    'img/back/tvary.jpg',
    'img/back/starWars.jpg',
    'img/back/marveldc.jpg',

    // Иконки
    'img/favicon.ico',
    'img/icon_x48.png',
    'img/icon_x72.png',
    'img/icon_x96.png',
    'img/icon_x128.png',
    'img/icon_x192.png',
    'img/icon_x384.png',
    'img/icon_x512.png',
    'img/icon_x1024.png',
];

self.addEventListener('install', (event) => {
    self.skipWaiting();
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => cache.addAll(URLS_TO_CACHE))
    );
});

self.addEventListener('fetch', (event) => {
    const url = new URL(event.request.url);
    const isAppShell =
        event.request.mode === 'navigate' ||
        url.pathname.endsWith('.html') ||
        url.pathname.endsWith('.css') ||
        url.pathname.endsWith('.js');

    if (isAppShell) {
        event.respondWith(
            fetch(event.request)
                .then((response) => {
                    const copy = response.clone();
                    caches.open(CACHE_NAME).then((cache) => cache.put(event.request, copy));
                    return response;
                })
                .catch(() => caches.match(event.request))
        );
        return;
    }

    event.respondWith(
        caches.match(event.request).then((cached) => cached || fetch(event.request))
    );
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((names) =>
                Promise.all(names.filter((name) => name !== CACHE_NAME).map((name) => caches.delete(name)))
            )
            .then(() => self.clients.claim())
    );
});
