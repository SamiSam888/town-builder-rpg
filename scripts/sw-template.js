// Build replaces the two placeholders with a content-hashed, scope-relative
// release manifest. No save data is stored or deleted by the worker.
const CACHE='hearthwood-pwa-__VERSION__';
const FILES=__PRECACHE__;
const scoped=path=>new URL(path,self.registration.scope).href;
const shell=scoped('./index.html');
self.addEventListener('install',event=>{
  event.waitUntil((async()=>{const cache=await caches.open(CACHE);await cache.addAll(FILES.map(scoped));await self.skipWaiting();})());
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(k=>k.startsWith('hearthwood-pwa-')&&k!==CACHE).map(k=>caches.delete(k)));await self.clients.claim();})());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url=new URL(event.request.url);
  const scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  if(event.request.mode==='navigate'){
    event.respondWith((async()=>{
      try{const response=await fetch(event.request);if(response.ok)return response;}catch{}
      return (await caches.match(shell))||Response.error();
    })());return;
  }
  event.respondWith((async()=>{
    const cached=await caches.match(event.request,{ignoreSearch:true});if(cached)return cached;
    return fetch(event.request);
  })());
});
