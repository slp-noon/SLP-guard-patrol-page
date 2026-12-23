// Keeps the guard page and its scanner files on the phone, so the page also opens without signal.
var CACHE = 'slpp-v1.2';
var LIBS = ['https://unpkg.com/html5-qrcode@2.3.8/html5-qrcode.min.js', 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(['./'].concat(LIBS)); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('slpp-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return; // scans and logins always go to the server
  if (LIBS.indexOf(r.url) >= 0) { e.respondWith(caches.match(r.url).then(function (m) { return m || fetch(r); })); return; }
  if (r.mode !== 'navigate' || r.url.indexOf(self.registration.scope + 'admin') === 0) return; // the dashboard has its own helper
  // newest page first; the kept copy when there is no answer within 5 seconds
  e.respondWith(caches.open(CACHE).then(function (c) {
    var net = fetch(r).then(function (res) { if (res.ok) c.put('./', res.clone()); return res; });
    var slow = new Promise(function (ok) { setTimeout(ok, 5000); }).then(function () { return c.match('./'); }).then(function (m) { return m || net; });
    return Promise.race([net, slow]).catch(function () { return c.match('./').then(function (m) { return m || Response.error(); }); });
  }));
});
