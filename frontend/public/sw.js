/*
 * ЕАУ Портал — service worker (PWA).
 *  - Тиркеменин кабыгы (index.html, JS/CSS) кэштелет: сайт интернетсиз да ачылат.
 *  - Расписание жана профиль "алгач тармак, болбосо кэш": интернет жок болсо акыркы
 *    жүктөлгөн расписание көрүнөт.
 *  - POST/PATCH/DELETE жана башка API сурамдары кэштелбейт.
 * Версияны өзгөрткөндө эски кэштер өчүрүлөт.
 */
const VERSION = 'v1';
const SHELL = `eiu-shell-${VERSION}`;
const ASSETS = `eiu-assets-${VERSION}`;
const API = 'eiu-api';
const PRECACHE = ['/', '/index.html', '/logo.png', '/icon-192.png', '/manifest.webmanifest'];
/** Интернетсиз да көрүнө турган API жооптору */
const OFFLINE_API = [/^\/api\/schedule/, /^\/api\/auth\/me$/, /^\/api\/grades\/my$/, /^\/api\/public\/home$/];

self.addEventListener('install', (event) => {
  event.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== SHELL && k !== ASSETS && k !== API).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

async function networkFirst(request, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const response = await fetch(request);
    if (response.ok) cache.put(fallbackUrl ?? request, response.clone());
    return response;
  } catch (err) {
    const cached = await cache.match(fallbackUrl ?? request);
    if (cached) return cached;
    throw err;
  }
}

async function cacheFirst(request) {
  const cache = await caches.open(ASSETS);
  const cached = await cache.match(request);
  if (cached) return cached;
  const response = await fetch(request);
  if (response.ok) cache.put(request, response.clone());
  return response;
}

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  // Барактар (SPA): алгач тармак, интернет жок болсо кэштеги index.html
  if (request.mode === 'navigate') {
    event.respondWith(networkFirst(request, SHELL, '/index.html'));
    return;
  }
  // Хештелген файлдар жана жүктөлгөн сүрөттөр эч качан өзгөрбөйт
  if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/api/uploads/')) {
    event.respondWith(cacheFirst(request));
    return;
  }
  if (OFFLINE_API.some((re) => re.test(url.pathname))) {
    event.respondWith(networkFirst(request, API));
  }
});

// Чыгып кеткенде жеке маалыматтын кэши тазаланат
self.addEventListener('message', (event) => {
  if (event.data === 'logout') event.waitUntil(caches.delete(API));
});
