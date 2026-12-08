/* Service worker: la closca de l'app es serveix des de la memòria cau;
   les dades i els canals, primer de la xarxa (si no hi ha connexió, la darrera còpia). */
const VERSION = "rshpo-v4";
const SHELL = ["./", "index.html", "style.css", "app.js", "config.js", "icon.svg", "icons/icon-192.png", "icons/apple-touch-icon.png", "manifest.webmanifest"];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (e.request.method !== "GET" || url.origin !== location.origin) return;
  const isData = url.pathname.includes("/data/") || url.pathname.includes("/feeds/");
  if (isData) {
    e.respondWith(
      fetch(e.request)
        .then((r) => {
          const copy = r.clone();
          caches.open(VERSION).then((c) => c.put(e.request, copy));
          return r;
        })
        .catch(() => caches.match(e.request))
    );
  } else {
    // Respon amb la còpia desada i l'actualitza en segon pla.
    e.respondWith(
      caches.match(e.request).then((hit) => {
        const net = fetch(e.request)
          .then((r) => {
            if (r.ok) caches.open(VERSION).then((c) => c.put(e.request, r.clone()));
            return r;
          })
          .catch(() => hit);
        return hit || net;
      })
    );
  }
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil(self.clients.matchAll({ type: "window" }).then((cs) => (cs[0] ? cs[0].focus() : self.clients.openWindow("./"))));
});
