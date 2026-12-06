// Кэш для работы без интернета. При изменении файлов увеличь номер версии.
const V = "deutsch-v18";
const FILES = ["./", "index.html", "prefixes.html", "words.html", "conj.html", "tesha.html", "tw.html","reel.js", "cards.html", "cards-data.js", "lesson.html", "lesson-data.js", "gloss.js", "app.js", "manifest.json", "icon-192.png", "icon-512.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(V).then(c => c.addAll(FILES.map(f => new Request(f, {cache: "reload"})))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const same = new URL(req.url).origin === location.origin;
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(req, {ignoreSearch: true});
    if (same) {
      // Свои файлы: сначала сеть (чтобы обновления приходили сразу), без сети из кэша.
      try { const r = await fetch(req, {cache: "no-cache"}); if (r && r.ok) c.put(req, r.clone()); return r; }
      catch (err) { return hit || Response.error(); }
    }
    // Шрифты и прочее чужое: из кэша, а в фоне обновляем.
    const net = fetch(req).then(r => { if (r && (r.ok || r.type === "opaque")) c.put(req, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
