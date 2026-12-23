// مع كل تحديث: زيد رقم النسخة (v2 ثم v3 ...) وعدّل الحجم إذا تغيّر كتير
var VERSION = 'v2';
var SIZE = '2 ميجا';

var CACHE = 'bq-' + VERSION;
var FILES = ['index.html', 'manifest.webmanifest', 'icon-192.png', 'apple-touch-icon.png'];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return Promise.all(FILES.map(function (f) {
      var p = c.add(new Request(f, { cache: 'reload' }));
      return f === 'index.html' ? p : p.catch(function () {});
    }));
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.map(function (k) {
      if (k.indexOf('bq-') === 0 && k !== CACHE) return caches.delete(k);
    }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('message', function (e) {
  if (e.data === 'update') self.skipWaiting();
  if (e.data === 'size' && e.ports[0]) e.ports[0].postMessage(SIZE);
});

self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  var key = e.request.mode === 'navigate' ? 'index.html' : e.request;
  e.respondWith(caches.open(CACHE).then(function (c) {
    return c.match(key, { ignoreSearch: true }).then(function (hit) {
      return hit || fetch(e.request).then(function (res) {
        if (res.ok || res.type === 'opaque') c.put(e.request, res.clone());
        return res;
      });
    });
  }));
});
