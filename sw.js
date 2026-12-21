const prefix='motiontrace-'+self.registration.scope,cacheName=prefix+'-v__REVISION__';
const paths=['index.html','manifest.webmanifest','180.png','192.png','512.png'].map(f=>new URL(f,self.registration.scope).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(paths.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith(prefix+'-v')&&k!==cacheName)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const url=e.request.url===self.registration.scope?paths[0]:e.request.url;
 if(e.request.method==='GET'&&paths.includes(url))e.respondWith(caches.open(cacheName).then(async c=>await c.match(url)||fetch(e.request)))
});
