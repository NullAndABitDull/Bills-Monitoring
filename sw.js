const C='bills-v14',F=['./','index.html','app.js','manifest.json','icon.png'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(C).then(async c=>{
    for(const u of F){
      try{const res=await fetch(new Request(u,{cache:'reload'}));if(res.ok)await c.put(u,res);}catch{}
    }
  }));
});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    const keys=await caches.keys();
    await Promise.all(keys.filter(k=>k!==C).map(k=>caches.delete(k)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET')return;
  const url=new URL(e.request.url);
  const isAppShell=url.origin===self.location.origin&&(url.pathname.endsWith('/')||url.pathname.endsWith('/index.html')||url.pathname.endsWith('/app.js')||url.pathname.endsWith('/sw.js'));
  if(isAppShell){
    e.respondWith((async()=>{
      const cache=await caches.open(C);
      try{
        const fresh=await fetch(e.request);
        if(fresh.ok)cache.put(e.request,fresh.clone());
        return fresh;
      }catch{
        return (await cache.match(e.request,{ignoreSearch:true}))||Response.error();
      }
    })());
    return;
  }
  e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request)));
});
