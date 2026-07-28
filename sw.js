/* Service Worker — Kasir Toko (hanya untuk hosting statis spt GitHub Pages) */
const CACHE = 'kasir-toko-v4';
const SHELL = [
  './',
  './index.html',
  './manifest.json',
  './icon.svg',
  'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap',
  'https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js',
  'https://cdn.jsdelivr.net/npm/chart.js@4.4.1/dist/chart.umd.min.js'
];

self.addEventListener('install', function (e) {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(function (c) {
    // cache satu per satu supaya satu URL gagal tidak membatalkan semuanya
    return Promise.all(SHELL.map(function (u) { return c.add(u).catch(function () {}); }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  const req = e.request;
  if (req.method !== 'GET') return; // POST (API) selalu ke jaringan

  const url = new URL(req.url);
  // API Apps Script / Drive: selalu jaringan (jangan di-cache)
  if (url.hostname.indexOf('script.google.com') > -1 || url.hostname.indexOf('googleusercontent') > -1 ||
      url.hostname.indexOf('drive.google.com') > -1) {
    return;
  }

  // App shell & aset statis: cache-first, lalu update di belakang layar
  e.respondWith(
    caches.match(req).then(function (hit) {
      const net = fetch(req).then(function (res) {
        if (res && res.status === 200) {
          const copy = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copy); });
        }
        return res;
      }).catch(function () { return hit; });
      return hit || net;
    })
  );
});
