'use strict';
const CACHE='impact-arena-car-packs-8.1.23';
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url),scope=new URL(self.registration.scope);
 if(e.request.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname+'car-packs/'))return;
 e.respondWith((async()=>{const cache=await caches.open(CACHE),found=await cache.match(e.request);if(found)return found;const response=await fetch(e.request);if(response.ok)await cache.put(e.request,response.clone());return response;})());
});
