const CACHE='kakeibo-v107';
const ASSETS=['.','index.html','manifest.webmanifest','icon.svg'];
const NAV_TIMEOUT_MS=7000;
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(ASSETS)).then(()=>self.skipWaiting()));});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const req=e.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url);
  if(url.origin!==self.location.origin)return;
  const isPage=req.mode==='navigate'||url.pathname.endsWith('/')||url.pathname.endsWith('/index.html');
  if(!isPage){
    e.respondWith(caches.match(req).then(r=>r||fetch(req)));
    return;
  }
  e.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    const ctrl=new AbortController();
    const timer=setTimeout(()=>ctrl.abort(),NAV_TIMEOUT_MS);
    try{
      const res=await fetch(req,{signal:ctrl.signal,cache:'no-store'});
      clearTimeout(timer);
      if(res.ok){
        cache.put('index.html',res.clone());
        cache.put('.',res.clone());
      }
      return res;
    }catch(err){
      clearTimeout(timer);
      const cached=await cache.match('index.html')||await cache.match('.')||await caches.match(req);
      if(cached)return cached;
      throw err;
    }
  })());
});
