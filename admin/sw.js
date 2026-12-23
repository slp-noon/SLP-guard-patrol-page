// Keeps the dashboard page and its map, Excel and font files on the device, so it also opens without internet.
// Patrol data is not kept here: the page keeps it itself, encrypted with the PIN.
var CACHE = 'slpadm-v1';
var CDN = 'https://cdnjs.cloudflare.com/ajax/libs/';
var LIBS = [CDN + 'leaflet/1.9.4/leaflet.min.js', CDN + 'leaflet/1.9.4/leaflet.min.css', CDN + 'xlsx/0.18.5/xlsx.full.min.js'];
self.addEventListener('install', function (e) {
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(['./', 'icon-180.png']).then(function () { return Promise.all(LIBS.map(function (u) { return c.add(u).catch(function () {}); })); });
  }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) {
    return Promise.all(ks.filter(function (k) { return k.indexOf('slpadm-') === 0 && k !== CACHE; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return; // logins and patrol data always go to the server
  // fixed versions, so the kept file is always the right one
  if (r.url.indexOf(CDN) === 0 || /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(r.url)) {
    e.respondWith(caches.open(CACHE).then(function (c) {
      return c.match(r.url).then(function (m) { return m || fetch(r).then(function (res) { if (res.ok || res.type === 'opaque') c.put(r.url, res.clone()); return res; }); });
    }));
    return;
  }
  if (r.mode !== 'navigate') return;
  // newest page first; the kept copy when there is no answer within 4 seconds
  e.respondWith(caches.open(CACHE).then(function (c) {
    var net = fetch(r).then(function (res) { if (res.ok) c.put('./', res.clone()); return res; });
    var slow = new Promise(function (ok) { setTimeout(ok, 4000); }).then(function () { return c.match('./'); }).then(function (m) { return m || net; });
    return Promise.race([net, slow]).catch(function () { return c.match('./').then(function (m) { return m || Response.error(); }); });
  }));
});
