const root = new URL('./', self.location.href);
const prefix = 'vyatka:' + root.pathname + ':';
const cacheName = prefix + '1.1.0';
const assets = ['./','app.js','course.js','icons.js','style.css','logo.svg','foxsheet.png','cardssheet.png','moresheet.png','icon-192.png','icon-180.png','icon-512.png','manifest.webmanifest','install.js'];
const paths = assets.map(path=>new URL(path,root).href);
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(cacheName).then(cache=>cache.addAll(paths.map(url=>new Request(url,{cache:'reload'})))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith(prefix)&&k!==cacheName)await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',event=>{
  if(event.request.method!=='GET')return;
  const url = new URL(event.request.url);
  if(url.origin!==root.origin)return;
  url.search='';
  if(url.href===root.href+'index.html')url.href=root.href;
  if(!paths.includes(url.href))return;
  event.respondWith((async()=>{
    const cache=await caches.open(cacheName);
    const cached=await cache.match(url.href);
    if(cached)return cached;
    const response=await fetch(event.request);
    if(response.ok)await cache.put(url.href,response.clone());
    return response;
  })());
});
