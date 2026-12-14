"use strict";

// Offline-first service worker: precache the shell, then serve fresh copies
// when the network is available and fall back to the cache when it is not.
// Bump the version whenever the app changes to force a cache refresh.
// keep in sync with APP_VERSION in index.html
const CACHE = "pacman-v16";
const ASSETS = [
  ".",
  "index.html",
  "manifest.webmanifest",
  "icon-192.png",
  "icon-512.png",
];

self.addEventListener("install", (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("fetch", (e) => {
  if (e.request.method !== "GET") return;
  // network-first: always try to serve the freshest copy so updates reach
  // players; fall back to the cache when offline. cache: "no-cache" forces
  // revalidation with the server so a stale HTTP-cache entry can't shadow
  // the deployed version (the SW cache below still serves offline copies).
  e.respondWith(
    fetch(e.request, { cache: "no-cache" }).then((res) => {
      if (res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(e.request, copy));
      }
      return res;
    }).catch(() => caches.match(e.request).then((hit) => hit || caches.match("index.html")))
  );
});