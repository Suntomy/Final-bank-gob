/* ============================================================
   Global Pilgrim — Service Worker
   Owner: Olawale Abdul-ganiyu Adeshina · 09030277275
   Pure client-side. Caches the shell, never caches API calls.
   ============================================================ */

const VERSION = 'gp-v1.0.0';
const SHELL_CACHE = VERSION + '-shell';
const RUNTIME_CACHE = VERSION + '-runtime';

const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './css/styles.css',
  './js/core.js',
  './js/auth.js',
  './js/notify.js',
  './js/views.js',
  './js/views2.js',
  './js/modules.js',
  './js/main.js',
  './assets/owner-portrait.jpg',
  './assets/owner-portrait-2.jpg',
  './assets/owner-tin.jpg',
  './assets/icon-192.png',
  './assets/icon-512.png',
  './assets/icon-180.png',
  './assets/icon-maskable-512.png'
];

/* Hosts we must never cache — live market data, payments, geo, SMS */
const NO_CACHE = [
  'api.globalpilgrimengine.com',
  'api.nowpayments.io',
  'api.ng.termii.com',
  'api.emailjs.com',
  'ipapi.co',
  'api.qrserver.com',
  'query1.finance.yahoo.com',
  'api.binance.com',
  'api.coingecko.com',
  'www.alphavantage.co',
  'finnhub.io',
  'financialmodelingprep.com',
  'api.themoviedb.org',
  'unpkg.com',
  'cdn.jsdelivr.net',
  'fonts.googleapis.com',
  'fonts.gstatic.com'
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL).catch(() => undefined))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== SHELL_CACHE && k !== RUNTIME_CACHE)
          .map((k) => caches.delete(k))
      )
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  let url;
  try { url = new URL(req.url); } catch (e) { return; }

  /* Never intercept live data or third-party APIs */
  if (NO_CACHE.some((h) => url.hostname.includes(h))) return;

  /* Navigation: network first, fall back to cached shell (offline support) */
  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then((res) => {
          const copy = res.clone();
          caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match('./index.html').then((r) => r || caches.match(req)))
    );
    return;
  }

  /* Same-origin assets: cache first, then network, then refresh in background */
  if (url.origin === self.location.origin) {
    event.respondWith(
      caches.match(req).then((cached) => {
        const network = fetch(req)
          .then((res) => {
            if (res && res.status === 200) {
              const copy = res.clone();
              caches.open(RUNTIME_CACHE).then((c) => c.put(req, copy)).catch(() => {});
            }
            return res;
          })
          .catch(() => cached);
        return cached || network;
      })
    );
  }
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') self.skipWaiting();
  if (data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys().then((keys) => Promise.all(keys.map((k) => caches.delete(k))))
    );
  }
});

/* Periodic background ping keeps the "24/7" engine honest where supported */
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'gp-engine-tick') {
    event.waitUntil(
      self.clients.matchAll({ includeUncontrolled: true }).then((list) => {
        list.forEach((c) => c.postMessage({ type: 'ENGINE_TICK', at: Date.now() }));
      })
    );
  }
});
