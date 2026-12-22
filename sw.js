// オフライン用キャッシュ。問題やアプリを更新したら VERSION を上げる。
var VERSION = "v12";
var FILES = [
  "./", "index.html", "style.css", "app.js", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png",
  "data/chapters.js", "data/K01.js", "data/K02.js", "data/K03.js", "data/K04.js", "data/K05.js", "data/K06.js", "data/K07.js", "data/K08.js", "data/K09.js", "data/K10.js", "data/K11.js", "data/K12.js", "data/S01.js", "data/S02.js", "data/S03.js", "data/S04.js", "data/S05.js", "data/S06.js", "data/S07.js", "data/S08.js", "data/S09.js", "data/S10.js", "data/glossary.js", "data/map_shapes.js", "data/map_places.js"
];
self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(FILES); }).then(function () { return self.skipWaiting(); }));
});
self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (keys) {
    return Promise.all(keys.filter(function (k) { return k !== VERSION; }).map(function (k) { return caches.delete(k); }));
  }).then(function () { return self.clients.claim(); }));
});
// ネット優先、つながらなければキャッシュ（更新がすぐ反映され、オフラインでも動く）
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  e.respondWith(
    fetch(e.request).then(function (res) {
      var copy = res.clone();
      caches.open(VERSION).then(function (c) { c.put(e.request, copy); });
      return res;
    }).catch(function () { return caches.match(e.request, { ignoreSearch: true }); })
  );
});
