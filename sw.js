/* Taverna Catering — service worker (app-shell cache for installability) */
const CACHE = "taverna-v1";
const SHELL = [
  "./", "./index.html", "./styles.css", "./config.js",
  "./schema.js", "./api.js", "./app.js",
  "./manifest.webmanifest", "./icons/icon.svg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(SHELL)).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  // Never cache API calls — always hit the network for live HubSpot data.
  if (url.pathname.includes("/api/")) return;
  if (e.request.method !== "GET") return;
  // Cache-first for app shell, network fallback otherwise.
  e.respondWith(
    caches.match(e.request).then((cached) => cached || fetch(e.request).then((res) => {
      const copy = res.clone();
      if (res.ok && url.origin === location.origin) caches.open(CACHE).then((c) => c.put(e.request, copy));
      return res;
    }).catch(() => cached))
  );
});
