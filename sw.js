const C='bills-v8',F=['./','index.html','app.js','manifest.json','icon.png'];
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))))});
self.addEventListener('activate',e=>e.waitUntil(Promise.all(['bills-v1','bills-v2','bills-v3','bills-v4','bills-v5','bills-v6','bills-v7'].map(k=>caches.delete(k)))));
self.addEventListener('fetch',e=>e.respondWith(caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true})).then(r=>r||fetch(e.request))));
