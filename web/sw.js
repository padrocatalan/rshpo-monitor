/* Service worker: tot es demana primer a la xarxa; si no hi ha connexió, es fa servir la darrera
   còpia desada. Així una web nova no es barreja mai amb fitxers vells. */
const VERSION = "rshpo-v12";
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
  // Primer la xarxa (revalidant, per no quedar-se amb versions velles de la web);
  // sense connexió, la darrera còpia desada.
  e.respondWith(
    fetch(e.request, { cache: "no-cache" })
      .then((r) => {
        if (r.ok) { const copy = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copy)); }
        return r;
      })
      .catch(() => caches.match(e.request, { ignoreSearch: true }).then((hit) => hit || caches.match("index.html")))
  );
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data ? e.data.text() : "" }; }
  e.waitUntil(self.registration.showNotification(d.title || "Pisos de Protecció Oficial", {
    body: d.body || "Hi ha novetats als teus municipis.",
    icon: "icons/icon-192.png",
    badge: "icons/icon-192.png",
    tag: d.tag || "pisos",
    data: { url: d.url || "./" },
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const target = new URL((e.notification.data && e.notification.data.url) || "./", self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((cs) => {
    const same = cs.find((c) => c.url.startsWith(self.registration.scope));
    if (same) return same.navigate(target).then((c) => (c || same).focus()).catch(() => same.focus());
    return self.clients.openWindow(target);
  }));
});
