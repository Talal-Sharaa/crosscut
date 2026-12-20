const cacheName='crosscut-CONTENT_DIGEST'
const assets=PRECACHE_LIST
self.addEventListener('install',event=>event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(assets))))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 for(const key of await caches.keys())if(key.startsWith('crosscut-')&&key!==cacheName)await caches.delete(key)
 await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
 const req=event.request
 if(req.method!=='GET'||!req.url.startsWith(self.registration.scope))return
 event.respondWith((async()=>{
  const cache=await caches.open(cacheName)
  const match=await cache.match(req.mode==='navigate'?'./index.html':req,{ignoreSearch:true})
  return match||fetch(req)
 })())
})
