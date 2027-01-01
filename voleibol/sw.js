/* Guarda el juego en el teléfono para abrirlo sin internet. Con internet manda siempre lo nuevo.
   La página se guarda la última, cuando ya está todo lo que pide: nunca queda mezclada una versión con otra. */
const C='remate',BASE=new URL('./',self.location).href,DIBUJOS=['llega','ruego','capitan','bruno','p-nico','p-damian','p-bruno','p-victor','p-rocio','p-marlon','p-beto','c-nico','c-damian','c-bruno','c-victor'],
  FIJOS=['intro_rl.js','app.webmanifest','icono-180.png','icono-192.png','icono-512.png',...DIBUJOS.map(k=>'dibujos/'+k+'.webp')];
let fila=Promise.resolve();
const guarda=html=>fila=fila.catch(()=>{}).then(async()=>{
  const c=await caches.open(C),v=await c.match(BASE);if(v&&await v.text()===html)return;
  const j=(/juego\.js(\?v=\w+)?/.exec(html)||[])[0];if(!j)return;
  const nuevos=new Map(),baja=async n=>{const u=BASE+n,ya=n.includes('?v=')&&await c.match(u);if(ya)return ya;const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw Error(n);nuevos.set(u,r.clone());return r};
  const t=await(await baja(j)).clone().text(),mas=[...new Set(t.match(/\b(tres|qr)\.js(\?v=\w+)?/g)||[])].filter(n=>!j.includes('?v=')||n.includes('?v='));
  await Promise.all([...mas,...FIJOS].map(baja));
  for(const[u,r]of nuevos)await c.put(u,r);
  await c.put(BASE,new Response(html,{headers:{'content-type':'text/html; charset=utf-8'}}));
  const vale=new Set([BASE,...[j,...mas,...FIJOS].map(n=>BASE+n)]);for(const q of await c.keys())if(!vale.has(q.url))await c.delete(q);
});
self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(fetch(BASE,{cache:'no-cache'}).then(r=>r.ok?r.text():Promise.reject(Error('página'))).then(guarda))});
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
const plazo=(p,ms)=>Promise.race([p,new Promise((_,n)=>setTimeout(()=>n(Error('tarde')),ms))]);
self.addEventListener('fetch',e=>{
  const q=e.request,u=new URL(q.url);if(q.method!=='GET'||!u.href.startsWith(BASE))return;const n=u.href.slice(BASE.length).split(/[?#]/)[0];
  if(q.mode==='navigate'){if(n&&n!=='index.html')return;
    e.respondWith((async()=>{const v=await(await caches.open(C)).match(BASE);if(v&&!self.navigator.onLine)return v;const red=fetch(q);
      e.waitUntil(red.then(async r=>{if(r.ok){const t=await r.clone().text();if(t.includes('id="onl"'))await guarda(t)}}).catch(()=>{}));
      if(!v)return red;
      try{const r=await plazo(red,3500);return r.ok?r.clone():v}catch{return v}})());return}
  if(!/^(juego|tres|qr)\.js$/.test(n)&&!FIJOS.includes(n))return;
  e.respondWith((async()=>{const c=await caches.open(C),v=await c.match(q.url.split('#')[0]);if(v&&(u.search||FIJOS.includes(n)))return v;
    const red=fetch(q);if(!v)return red;try{const r=await plazo(red,6000);return r.ok?r:v}catch{return v}})());
});
