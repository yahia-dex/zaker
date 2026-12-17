// Cache worker: instant repeat loads. Versioned assets and fonts are cache-first; lessons/questions and pages revalidate in the background; accounts and AI calls always hit the network.
var V = 'mh-geo-pilot-3';
self.addEventListener('install', function () { self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== V; }).map(function (k) { return caches.delete(k); })); }).then(function () { return self.clients.claim(); }));
});
function swr(req) {
  return caches.open(V).then(function (c) {
    return c.match(req).then(function (hit) {
      var net = fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; }).catch(function () { return hit; });
      return hit || net;
    });
  });
}
function cacheFirst(req) {
  return caches.open(V).then(function (c) {
    return c.match(req).then(function (hit) {
      return hit || fetch(req).then(function (r) { if (r && r.ok) c.put(req, r.clone()); return r; });
    });
  });
}
function netFirst(req) {
  return fetch(req).then(function (r) { if (r && r.ok) caches.open(V).then(function (c) { c.put(req, r.clone()); }); return r; }).catch(function () { return caches.match(req); });
}
self.addEventListener('fetch', function (e) {
  var r = e.request;
  if (r.method !== 'GET') return;
  var u = new URL(r.url);
  if (u.origin !== location.origin) {
    if (/(cdn\.jsdelivr\.net\/npm\/katex|\/katex\/)/.test(r.url)) e.respondWith(cacheFirst(r));
    return;
  }
  if (u.pathname.indexOf('/fonts/') === 0 || /\.(png|woff2)$/.test(u.pathname) || (/\.js$/.test(u.pathname) && (u.search.indexOf('v=') > -1 || /\/zk-\d+\./.test(u.pathname)))) return void e.respondWith(cacheFirst(r));
  if (u.pathname === '/api/lessons' || u.pathname === '/api/questions' || /\.json$/.test(u.pathname)) return void e.respondWith(swr(r));
  if (u.pathname.indexOf('/api/') === 0) return;
  if (r.mode === 'navigate' || /\.html$/.test(u.pathname) || u.pathname === '/') return void e.respondWith(netFirst(r));
});
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var url = (e.notification.data && e.notification.data.url) || '/#/start';
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (cs) {
    for (var i = 0; i < cs.length; i++) { if ('focus' in cs[i]) { cs[i].navigate(url).catch(function () {}); return cs[i].focus(); } }
    return self.clients.openWindow(url);
  }));
});
