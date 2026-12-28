// Siempre busca lo último; si no hay internet o tarda más de 4 segundos, abre lo guardado
const C='mipymero-1',FIJO=['app-192.png','app-512.png','icono.png','app.json'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(['./',...FIJO])).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('mipymero-')&&k!=C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!='GET'||u.origin!=location.origin)return;const pag=e.request.mode=='navigate';if(pag&&u.pathname!='/'&&u.pathname!='/index.html')return;const k=pag?'./':e.request;
 e.respondWith((async()=>{const c=await caches.open(C),v=await c.match(k),red=fetch(pag?new Request('./',{cache:'no-cache'}):e.request).then(r=>{if(r.ok&&r.type=='basic')c.put(k,r.clone());return r});if(!v)return red;e.waitUntil(red.catch(()=>{}));return Promise.race([red.then(r=>r.ok?r:v,()=>v),new Promise(s=>setTimeout(()=>s(v),4e3))])})())});
