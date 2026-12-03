/* Euro-Baht-Rechner NEU: Service Worker nur für /app-neu/.
   Fasst ausschließlich Caches mit eigenem Präfix an (alte App: "fx-app-..."). */
const PREFIX = 'rechner-neu-';
const CACHE = PREFIX + 'v1';
const BASIS = '/app-neu/';
const DATEIEN = [BASIS, BASIS + 'manifest.json', BASIS + 'icon-192.png', BASIS + 'icon-512.png'];

const fuelle = async () => {
  const c = await caches.open(CACHE);
  await c.addAll(DATEIEN.map(u => new Request(u, { cache: 'reload' })));
};
// Der Service Worker der alten App löscht beim Aktivieren fremde Caches. Dann hier neu füllen.
const ergaenze = async () => {
  const c = await caches.open(CACHE);
  for (const u of DATEIEN) if (!(await c.match(u))) return fuelle();
};

self.addEventListener('install', e => e.waitUntil(fuelle().then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith(PREFIX) && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())
));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  // Kurs-Abfragen und alles außerhalb von /app-neu/ gehen unverändert ins Netz
  if (e.request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith(BASIS)) return;

  if (e.request.mode === 'navigate') {
    // Netz zuerst (immer neueste Fassung), nach 4 s oder offline aus dem Cache
    const netz = fetch(e.request).then(async res => {
      if (res.ok && url.pathname === BASIS) await (await caches.open(CACHE)).put(BASIS, res.clone());
      return res;
    });
    const ausCache = async () => (await caches.open(CACHE)).match(BASIS);
    const zeit = new Promise(r => setTimeout(r, 4000)).then(ausCache);
    e.respondWith(
      Promise.race([netz, zeit]).then(r => r || netz).catch(async () => (await ausCache()) || Response.error())
    );
    e.waitUntil(netz.then(ergaenze).catch(() => {}));
    return;
  }
  e.respondWith(caches.open(CACHE).then(c => c.match(e.request)).then(r => r || fetch(e.request)));
});
