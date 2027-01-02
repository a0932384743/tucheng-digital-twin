const cacheName='tucheng-metro-v3';
const local=file=>new URL(file,self.registration.scope).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(['stations.html','station.html','taiwan-stations.js','maskable.png','metro192.png','metro512.png','metro.webmanifest','metro-ui.js','guide-live.js'])).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(Promise.all([self.clients.claim(),caches.delete('tucheng-metro-v1'),caches.delete('tucheng-metro-v2')])));
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||!r.url.startsWith(self.registration.scope))return;
 const file=r.url.slice(self.registration.scope.length).split('?')[0];
 const guide=/^station(s|-[a-z0-9]+)?\.html$/.test(file);
 if(!guide&&!['taiwan-stations.js','metro192.png','metro512.png','metro.webmanifest','metro-ui.js','guide-live.js'].includes(file)){
   if(r.mode==='navigate')e.respondWith(fetch(r).catch(()=>caches.match(local('stations.html'))));
   return;
 }
 e.respondWith((async()=>{
   const c=await caches.open(cacheName);
   try{
     const res=await fetch(r,{cache:'no-cache'});
     if(res.ok)await c.put(local(file),res.clone()).catch(()=>{});
     return res;
   }catch{return await c.match(local(file))||(guide?await c.match(local('stations.html')):Response.error())}
 })());
});
