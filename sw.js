/* 出去丸 · 离线缓存 */
var CACHE = 'chuquwan-v61';
var ASSETS = [
  './',
  './index.html',
  './css/app.css?v=2.19.5',
  './js/version.js?v=2.19.5',
  './js/data-demo.js?v=2.19.5',
  './js/data-wuhan.js?v=2.19.5',
  './js/store.js?v=2.19.5',
  './js/config.js?v=2.19.5',
  './js/amap-route.js?v=2.19.5',
  './js/router.js?v=2.19.5',
  './js/parse.js?v=2.19.5',
  './js/map.js?v=2.19.5',
  './js/ui.js?v=2.19.5',
  './vendor/pako.min.js',
  './vendor/leaflet/leaflet.js',
  './vendor/leaflet/leaflet.css',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './manifest.webmanifest'
];

self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(ASSETS); }).then(function () {
    return self.skipWaiting();
  }));
});

self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});

self.addEventListener('fetch', function (e) {
  var req = e.request;
  if (req.method !== 'GET') return;
  var url = new URL(req.url);
  if (url.origin !== location.origin) return;   // 地图瓦片等交给网络

  // 页面本身：网络优先，保证更新后立刻生效
  if (req.mode === 'navigate' || req.destination === 'document') {
    e.respondWith(
      fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put('./index.html', copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); })
    );
    return;
  }

  e.respondWith(
    caches.match(req).then(function (hit) {
      return hit || fetch(req).then(function (res) {
        var copy = res.clone();
        caches.open(CACHE).then(function (c) { c.put(req, copy); });
        return res;
      }).catch(function () { return caches.match('./index.html'); });
    })
  );
});
