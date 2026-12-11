const CACHE='skyflow-v2.2-final-20261211';
const ROOT=new URL('./',self.location.href).href;
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('skyflow-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(ROOT)||new URL(e.request.url).pathname.startsWith(new URL('preview/',ROOT).pathname))return;
 if(e.request.mode!=='navigate')return;
 e.respondWith((async()=>{const c=await caches.open(CACHE);try{const r=await fetch(e.request,{cache:'no-cache'});if(r.ok)await c.put(e.request,r.clone());return r}catch(err){const r=await c.match(e.request);if(r)return r;throw err}})());
});
