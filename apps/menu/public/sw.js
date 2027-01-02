// Tablewise app: keeps the app's own files on the phone and shows a friendly page when there's no connection.
// The POS and kitchen screens are also kept, so a till that loses Wi-Fi can still reload; orders and payments
// taken offline wait on the device (IndexedDB) and are sent when the connection is back. Live data is never cached.
const CACHE = "menu-v2";
const OFFLINE = "/offline.html";
const STAFF_PAGE = /^\/venue\/[0-9a-f-]{36}\/(pos|kitchen)\/?$/;
self.addEventListener("install", (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll([OFFLINE, "/icons/icon-192.png"])).then(() => self.skipWaiting())); });
self.addEventListener("activate", (e) => { e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== location.origin) return;
  // build files never change once published: serve them from the phone
  if (url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/icons/")) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => { if (res.ok) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(req, copy)); } return res; })));
    return;
  }
  if (req.mode !== "navigate") return;
  // POS and kitchen: the network first, the last good copy when offline
  if (STAFF_PAGE.test(url.pathname)) {
    e.respondWith(fetch(req).then((res) => {
      if (res.ok && !res.redirected) { const copy = res.clone(); caches.open(CACHE).then((c) => c.put(url.pathname, copy)); }
      return res;
    }).catch(() => caches.match(url.pathname).then((hit) => hit || caches.match(OFFLINE))));
    return;
  }
  // other pages: always the network; the offline page only when there's no connection at all
  e.respondWith(fetch(req).catch(() => caches.match(OFFLINE)));
});
