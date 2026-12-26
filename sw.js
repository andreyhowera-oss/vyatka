const root = new URL('./', self.location.href);
const prefix = 'vyatka:' + root.pathname + ':';
const cacheName = prefix + '1.6.1';
const assets = ["people.js","avatars-vyatka.jpg","animals-1.jpg","animals-2.jpg","animals-3.jpg","animals-4.jpg","./","spasibo.html","spasibo.css","spasibo.js","alyabysh-karavay.jpg","app.js","bakhary-lapti.jpg","baraluzhina-luzha.jpg","beremya-drov.jpg","course.js","derevnya.html","deystviya.html","gomonok-koshelek.jpg","gorokhovitsa-sup.jpg","gubnitsa-gribnoy-sup.jpg","icon-180.png","icon-192.png","icon-512.png","icons.js","install.js","izgorod.jpg","khrenoder.jpg","kislenka-shchavel.jpg","kolotun-moroz.jpg","krasnogolovik-podosinovik.jpg","lisaped-velosiped.jpg","lisenok-dymkovo.jpg","lisenok-grustit.jpg","lisenok-raduetsya.jpg","logo.svg","lyudi-i-kharakter.html","manifest.webmanifest","mizgir-pauk.jpg","obabok-podberezovik.jpg","obutki-sapogi.jpg","paut-slepen.jpg","permeni-pelmeni.jpg","popleskunchiki-dozhdi.jpg","portki-shtany.jpg","potka-ptitsa.jpg","priroda-i-pogoda.html","prometok-seno.jpg","razgovor.html","silki-tsyplyata.jpg","slovar.css","slovar.html","sokhach-los.jpg","style.css","teneta-pautina.jpg","ukhobotye-odezhda.jpg","veres-mozhzhevelnik.jpg","veshchi-i-eda.html","vichka-vetka.jpg","vyatskaya-rech.html","vyodro-pogoda.jpg","vyrazheniya.html","zharekha-griby.jpg"];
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
