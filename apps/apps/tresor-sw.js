// Tresor-App: offline nutzbar (Hotel-Check-in ohne Netz). Dokumente selbst liegen verschlüsselt in IndexedDB, nicht hier.
const CACHE='tresor-v1';
const DATEIEN=['dokumente.html','dokumente.webmanifest','tresor-192.png','tresor-512.png','../shared/config.js','../shared/shared.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(DATEIEN)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(n=>n.startsWith('tresor-')&&n!==CACHE).map(n=>caches.delete(n)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{const k=r.clone();caches.open(CACHE).then(c=>c.put(e.request,k));return r})
    .catch(()=>caches.match(e.request,{ignoreSearch:true})));
});
