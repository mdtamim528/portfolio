/* Scan Look PWA service worker — scan-pwa-install-20270102 */
var CACHE = 'scan-look-v1-20270102';
var CORE = [
  '/scan',
  '/scan.webmanifest',
  '/theme.js',
  '/icons/scan-192.png',
  '/icons/scan-512.png',
  '/icons/icon-192.png',
  '/favicon.svg'
];
var CDN = [
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js'
];

self.addEventListener('install', function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) {
      // Cache each file on its own so one missing file cannot fail the rest.
      return Promise.all(CORE.concat(CDN).map(function (u) {
        return c.add(u).catch(function () {});
      }));
    }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) {
        return k === CACHE ? null : caches.delete(k);
      }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  var sameOrigin = url.origin === self.location.origin;
  var isScanPage = sameOrigin && (url.pathname === '/scan' || url.pathname === '/scan.html');
  var isCdnLib = CDN.indexOf(req.url) !== -1;

  if (isScanPage) {
    // Network first so updates land, cache fallback for offline.
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('/scan', copy); });
        return res;
      }).catch(function () {
        return caches.match('/scan', { ignoreSearch: true });
      })
    );
    return;
  }

  if (sameOrigin || isCdnLib) {
    // Cache first, then network (and remember it for next time).
    e.respondWith(
      caches.match(req, { ignoreSearch: sameOrigin }).then(function (hit) {
        if (hit) return hit;
        return fetch(req).then(function (res) {
          if (res && (res.ok || res.type === 'opaque')) {
            var copy = res.clone();
            caches.open(CACHE).then(function (c) { c.put(req, copy); });
          }
          return res;
        });
      })
    );
  }
});
