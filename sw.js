const cacheName='crosscut-1d557bf2a350b5ff'
const assets=["./art/early.webp","./art/first.webp","./art/night.webp","./art/second.webp","./assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","./assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","./assets/index-DH39hEBL.css","./assets/index-DkWSuCdR.js","./credits.txt","./icon192.png","./icon512.png","./index.html","./manifest.webmanifest","./mark.svg"]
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
