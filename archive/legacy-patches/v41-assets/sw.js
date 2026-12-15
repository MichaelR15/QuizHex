/* Only the public offline page is cached. Never cache authenticated responses or room state. */
const CACHE='quizhex-offline-v41';
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.add('/offline.html')).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('quizhex-offline-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{if(e.request.mode!=='navigate'||e.request.method!=='GET'||new URL(e.request.url).origin!==self.location.origin||new URL(e.request.url).pathname.startsWith('/api/'))return;e.respondWith(fetch(e.request).catch(async()=>await caches.match('/offline.html',{cacheName:CACHE})||new Response('QuizHex is offline. Please reconnect.',{status:503,headers:{'Content-Type':'text/plain'}})))});
