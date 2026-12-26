const C='tm-v10',B='tm-brand';
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./','index.html','manifest.json','auth-layer.js','firebase-config.js','icon-192.png'])).catch(()=>{}));self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil(Promise.all([caches.keys().then(k=>Promise.all(k.filter(x=>x!=C&&x!=B).map(x=>caches.delete(x)))),self.clients.claim()])));
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!='GET')return;const u=new URL(r.url);if(u.origin!=location.origin)return;
  if(/\/brand-[^/]*$/.test(u.pathname)){e.respondWith(caches.open(B).then(c=>c.match(u.origin+u.pathname)).then(m=>m||new Response('',{status:404})));return}
  e.respondWith(fetch(r).then(x=>{if(x.ok){const c=x.clone();caches.open(C).then(k=>k.put(r,c))}return x}).catch(()=>caches.match(r)))});
