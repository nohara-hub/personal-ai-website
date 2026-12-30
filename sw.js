// Sirf apni files cache. AI requests (POST / doosra origin) ko haath nahi lagate.
const C = "orin-v103", F = ["./", "manifest.json", "icon.svg", "icon-192.png", "icon-512.png", "icon-maskable-512.png", "apple-touch-icon.png", "guide.html", "privacy.html"];
self.addEventListener("install", e => { self.skipWaiting(); e.waitUntil(caches.open(C).then(c => Promise.allSettled(F.map(f => c.add(f))))) });
// sirf apne purane cache mitao, download hui awaaz wale cache nahi
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("orin-") && n !== C).map(n => caches.delete(n)))).then(() => clients.claim())));
self.addEventListener("fetch", e => {
  const q = e.request;
  if (q.method !== "GET" || new URL(q.url).pathname.startsWith("/api/") || new URL(q.url).origin !== location.origin) return;
  e.respondWith(fetch(q, { cache: "no-cache" }).then(r => {
    if (r.ok) { const copy = r.clone(); caches.open(C).then(c => c.put(q, copy)) }
    return r;
  }).catch(() => caches.match(q, { ignoreSearch: true })));
});
