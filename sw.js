/* Forja de Mundos: funciona sin internet una vez instalada */
const V = 'forja-v5';
const SHELL = ['./', 'index.html', 'style.css', 'core.js', 'art.js', 'features.js', 'seed.js', 'home.js', 'wiki.js', 'write.js', 'graph.js', 'tree.js', 'timeline.js', 'board.js', 'plot.js', 'map.js', 'app.js', 'manifest.json', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(V).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const cacheable = u.origin === location.origin || /fonts\.(googleapis|gstatic)\.com|cdnjs\.cloudflare\.com/.test(u.host);
  if (!cacheable) return;
  // primero la copia guardada (rápido y sin internet); se actualiza en segundo plano
  e.respondWith(caches.open(V).then(async c => {
    const hit = await c.match(e.request, {ignoreSearch: u.origin === location.origin});
    const net = fetch(e.request).then(r => { if (r.ok || r.type === 'opaque') c.put(e.request, r.clone()); return r; }).catch(() => hit);
    return hit || net;
  }));
});
