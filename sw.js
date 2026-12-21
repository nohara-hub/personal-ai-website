// Sirf apni files cache hoti hain. AI wali requests ko haath nahi lagate.
const C = "dost-v2", F = ["./","index.html","manifest.json","icon-192.png","icon-512.png"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => c.addAll(F))) });
self.addEventListener("activate", e => e.waitUntil(clients.claim()));
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).origin !== location.origin) return;
  e.respondWith(fetch(q).then(r => {
    if (r.ok){ const copy = r.clone(); caches.open(C).then(c => c.put(q, copy)) }
    return r;
  }).catch(() => caches.match(q, {ignoreSearch:true})));
});
