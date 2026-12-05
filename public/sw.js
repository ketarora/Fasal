/* FASAL service worker — full app shell + photography runs offline once loaded. */
const VERSION = "fasal-v4";
const SHELL = [
  "/",
  "/index.html",
  "/manifest.webmanifest",
  "/icon.svg",
  "/images/fasal-logo.jpg",
  "/images/hero-bihar-field.jpg",
  "/images/crop-paddy-wheat.jpg",
  "/images/leaf-sample-blast.jpg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(VERSION)
      .then((c) => c.addAll(SHELL))
      .then(() => self.skipWaiting())
      .catch(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;

  const url = new URL(req.url);

  // Never cache the live forecast — a stale spray window is worse than none.
  if (url.hostname.includes("open-meteo.com")) return;

  // Navigations: serve the shell instantly, refresh in the background.
  if (req.mode === "navigate") {
    event.respondWith(
      caches.match("/index.html").then(
        (cached) =>
          cached ||
          fetch(req)
            .then((res) => {
              const copy = res.clone();
              caches.open(VERSION).then((c) => c.put("/index.html", copy));
              return res;
            })
            .catch(() => caches.match("/")),
      ),
    );
    return;
  }

  // Same-origin assets + fonts: cache first, then network.
  event.respondWith(
    caches.match(req).then((cached) => {
      if (cached) return cached;
      return fetch(req)
        .then((res) => {
          if (res.ok && (url.origin === location.origin || url.hostname.includes("fonts."))) {
            const copy = res.clone();
            caches.open(VERSION).then((c) => c.put(req, copy));
          }
          return res;
        })
        .catch(() => cached);
    }),
  );
});
