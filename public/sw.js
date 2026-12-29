const ver = "cc-3.2.1";
self.oninstall = (e) =>
  e.waitUntil(
    caches
      .open(ver)
      .then((c) =>
        c.addAll([
          "/",
          "/app.js",
          "/app.css",
          "/logo.svg",
          "/valley.webp",
          "/manifest.webmanifest",
        ]),
      )
      .then(() => self.skipWaiting()),
  );
self.onactivate = (e) =>
  e.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== ver).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
self.onfetch = (e) => {
  let u = new URL(e.request.url);
  if (
    u.origin !== location.origin ||
    u.pathname.startsWith("/api/") ||
    e.request.method !== "GET"
  )
    return;
  e.respondWith(
    fetch(e.request)
      .then((r) => {
        if (r.ok) caches.open(ver).then((c) => c.put(e.request, r.clone()));
        return r;
      })
      .catch(() => caches.match(e.request)),
  );
};
