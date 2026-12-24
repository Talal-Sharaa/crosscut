const cacheName='crosscut-d7d8c817a4754862'
const assets=["./art/early.webp","./art/first.webp","./art/night.webp","./art/second.webp","./art/tv/s010.webp","./art/tv/s011.webp","./art/tv/s012.webp","./art/tv/s020.webp","./art/tv/s021.webp","./art/tv/s022.webp","./art/tv/s031.webp","./art/tv/s032.webp","./art/tv/s033.webp","./art/tv/s044.webp","./art/tv/t001.webp","./art/tv/t002.webp","./art/tv/t003.webp","./art/tv/t004.webp","./art/tv/t005.webp","./art/tv/t006.webp","./art/tv/t007.webp","./art/tv/t008.webp","./art/tv/t009.webp","./art/tv/t010.webp","./art/tv/t011.webp","./art/tv/t012.webp","./art/tv/t013.webp","./art/tv/t014.webp","./art/tv/t015.webp","./art/tv/t016.webp","./art/tv/t017.webp","./art/tv/t018.webp","./art/tv/t019.webp","./art/tv/t020.webp","./art/tv/t021.webp","./art/tv/t022.webp","./art/tv/t023.webp","./art/tv/t024.webp","./art/tv/t025.webp","./art/tv/t026.webp","./art/tv/t027.webp","./art/tv/t028.webp","./art/tv/t029.webp","./art/tv/t030.webp","./art/tv/t031.webp","./art/tv/t032.webp","./art/tv/x1529.webp","./art/tv/x1611.webp","./art/tv/x25948.webp","./art/tv/x4107.webp","./art/tv/x4240.webp","./art/tv/x4241.webp","./art/tv/x4243.webp","./art/tv/x4244.webp","./art/tv/x4458.webp","./art/tv/x4490.webp","./art/tv/x455.webp","./art/tv/x472.webp","./art/tv/x6393.webp","./art/tv/x77003.webp","./assets/barlow-condensed-latin-800-normal-BKzMuPgK.woff2","./assets/dm-sans-latin-wght-normal-Xz1IZZA0.woff2","./assets/index-CLFvHFj6.js","./assets/index-DqcQAR04.css","./credits.txt","./icon192.png","./icon512.png","./index.html","./manifest.webmanifest","./mark.svg"]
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
