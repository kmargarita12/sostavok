// СоставОК: офлайн-кэш оболочки приложения. Поменяйте номер версии, когда обновляете файлы.
const CACHE = "sostavok-v2";
const SHELL = ["./", "./index.html", "./zxing.min.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
// Настройки и ключ всегда берутся свежими из сети
const FRESH = ["config.json", "public-key.txt", "owner.html"];

self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // База товаров всегда берётся из сети
  if (url.hostname.endsWith("openfoodfacts.org")) return;
  if (url.origin === self.location.origin && FRESH.some(f => url.pathname.endsWith("/" + f))) return;
  // Страница: сначала сеть (чтобы обновления приходили), без сети — из кэша
  if (req.mode === "navigate") {
    e.respondWith(fetch(req).then(r => { if (r.ok) { const copy = r.clone(); caches.open(CACHE).then(c => c.put("./index.html", copy)); } return r; })
      .catch(() => caches.match("./index.html")));
    return;
  }
  // Остальное (скрипты, шрифты, иконки): из кэша, иначе из сети с сохранением
  e.respondWith(caches.match(req).then(hit => hit || fetch(req).then(r => {
    if (r.ok || r.type === "opaque") { const copy = r.clone(); caches.open(CACHE).then(c => c.put(req, copy)); }
    return r;
  })));
});
