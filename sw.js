const cacheName='shixu-pages-b0576cf96b8c'
const shell=['./','index.html','app.js','accounts.js','ui.css','locale.js','icons.js','Sortable.min.js','manifest.webmanifest','192.png','512.png'].map(path=>new URL(path,self.registration.scope).href)
self.addEventListener('install',event=>event.waitUntil((async()=>{
  const cache=await caches.open(cacheName)
  await cache.addAll(shell.map(url=>new Request(url,{cache:'reload'})))
  await self.skipWaiting()
})()))
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  for(const key of await caches.keys())if(key.startsWith('shixu-pages-')&&key!==cacheName)await caches.delete(key)
  await self.clients.claim()
})()))
self.addEventListener('fetch',event=>{
  if(event.request.method==='GET'&&shell.includes(event.request.url))
    event.respondWith(fetch(event.request,{cache:'no-cache'}).catch(()=>caches.match(event.request,{cacheName})))
})
