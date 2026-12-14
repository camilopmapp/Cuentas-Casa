// Service worker de Cuentas Casa.
// - Archivos de la app: siempre intenta la versión más nueva; sin internet usa la copia guardada.
// - Librería de Firebase (gstatic): se guarda la primera vez para poder abrir la app sin internet.
// - Los datos de Firestore no pasan por aquí.
const CACHE = "cuentas-casa-v2";
const FB = "https://www.gstatic.com/firebasejs/10.12.2/";
const BASICOS = ["./", "./index.html", "./firebase-config.js", "./manifest.webmanifest", "./icon-192.png", "./icon-512.png"];
const LIBS = ["firebase-app.js", "firebase-auth.js", "firebase-firestore.js"].map(f => FB + f);
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(async c => {
    await c.addAll(BASICOS);
    await Promise.all(LIBS.map(u => c.add(u).catch(() => {})));
  }).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== "GET") return;
  if (r.url.startsWith(FB)) {
    e.respondWith(caches.match(r).then(m => m || fetch(r).then(res => {
      if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
      return res;
    })));
    return;
  }
  if (u.origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: "no-store" }).then(res => {
    if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(r, copia)); }
    return res;
  }).catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || caches.match("./index.html"))));
});
