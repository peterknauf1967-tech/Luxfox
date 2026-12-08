/* Expat-Tools: Service Worker für /apps/ (Netz zuerst, Cache als Rückfall für offline).
   Fasst nur Caches mit eigenem Präfix an. Der Tresor (dokumente.html) hat einen eigenen, engeren Service Worker. */
const PREFIX = 'expat-tools-';
const CACHE = PREFIX + 'v1';
const BASIS = '/apps/';
const DATEIEN = [BASIS, BASIS + 'manifest.webmanifest', BASIS + 'icon-192.png', BASIS + 'icon-512.png',
  BASIS + 'shared/shared.css', BASIS + 'shared/shared.js', BASIS + 'shared/config.js'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' }))))
    .then(() => self.skipWaiting())
));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== location.origin || !url.pathname.startsWith(BASIS)) return;
  e.respondWith(
    fetch(req).then(res => {
      if (res.ok) { const kopie = res.clone(); caches.open(CACHE).then(c => c.put(req, kopie)); }
      return res;
    }).catch(() => caches.match(req, { ignoreSearch: true }).then(r => r || caches.match(BASIS)))
  );
});
