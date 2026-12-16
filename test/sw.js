// Service Worker: App-Dateien werden lokal zwischengespeichert,
// damit das Spiel auch ohne Internet im Werkraum funktioniert.
// Schülerversion und Testversion (Unterordner /test/) haben getrennte Speicher.
const IS_TEST = new URL(self.registration.scope).pathname.endsWith('/test/');
const PREFIX = IS_TEST ? 'werkstatt-test-' : 'werkstatt-live-';
const CACHE = PREFIX + 'v3';
self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(['./', './index.html', './manifest.webmanifest', './icons/icon.svg'])).catch(() => {}));
  self.skipWaiting();
});
self.addEventListener('activate', (e) => {
  // nur eigene alte Speicher löschen (und die der ersten Versionen), nie den der anderen Ausgabe
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys
    .filter((k) => k !== CACHE && (k.startsWith(PREFIX) || (!IS_TEST && k.startsWith('werkstatt-abenteuer-'))))
    .map((k) => caches.delete(k)))));
  self.clients.claim();
});
self.addEventListener('fetch', (e) => {
  const req = e.request;
  const url = new URL(req.url);
  // nur eigene Dateien, keine fremden Server
  if (req.method !== 'GET' || url.origin !== self.location.origin) return;
  // Die Schülerversion mischt sich nicht in die Testversion ein
  if (!IS_TEST && url.pathname.includes('/test/')) return;
  e.respondWith(
    caches.match(req, { cacheName: CACHE }).then((hit) => {
      const net = fetch(req).then((res) => {
        if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); }
        return res;
      }).catch(() => hit);
      return hit || net;
    })
  );
});
