// Salas en línea de Remate. Solo reenvía mensajes: quien crea la sala simula el partido.
// Hay un objeto Sala por código, y uno más ("vestibulo") con la lista de salas abiertas.
import PAGINA from './pagina.txt';
import JUEGO from './juego.txt';
import INTRO from './intro.txt';   // la intro de la marca
import QR from './qr.txt';   // los códigos de la partida sin internet
import SW from './sw.txt';   // guarda el juego en el teléfono
import TRES from './tres.txt';   // la versión en 3D (/3d)
import MANIF from './manifiesto.txt';   // nombre y carátula al guardar el juego en la pantalla de inicio
import I180 from './i180.bin';
import I192 from './i192.bin';
import I512 from './i512.bin';
import IM512 from './im512.bin';
import FOTO from './compartir.bin';   // la foto que sale al compartir el enlace
import D_LLEGA from './d-llega.bin';
import D_RUEGO from './d-ruego.bin';
import D_CAPI from './d-capitan.bin';
import D_BRUNO from './d-bruno.bin';
import D_P_NICO from './d-p-nico.bin';
import D_P_DAMIAN from './d-p-damian.bin';
import D_P_BRUNO from './d-p-bruno.bin';
import D_P_VICTOR from './d-p-victor.bin';
import D_P_ROCIO from './d-p-rocio.bin';
import D_P_MARLON from './d-p-marlon.bin';
import D_P_BETO from './d-p-beto.bin';
import D_C_NICO from './d-c-nico.bin';
import D_C_DAMIAN from './d-c-damian.bin';
import D_C_BRUNO from './d-c-bruno.bin';
import D_C_VICTOR from './d-c-victor.bin';
const DIBU={'/dibujos/llega.webp':D_LLEGA,'/dibujos/ruego.webp':D_RUEGO,'/dibujos/capitan.webp':D_CAPI,'/dibujos/bruno.webp':D_BRUNO,'/dibujos/p-nico.webp':D_P_NICO,'/dibujos/p-damian.webp':D_P_DAMIAN,'/dibujos/p-bruno.webp':D_P_BRUNO,'/dibujos/p-victor.webp':D_P_VICTOR,'/dibujos/p-rocio.webp':D_P_ROCIO,'/dibujos/p-marlon.webp':D_P_MARLON,'/dibujos/p-beto.webp':D_P_BETO,'/dibujos/c-nico.webp':D_C_NICO,'/dibujos/c-damian.webp':D_C_DAMIAN,'/dibujos/c-bruno.webp':D_C_BRUNO,'/dibujos/c-victor.webp':D_C_VICTOR};      // los dibujos de la historia
import{Cuenta,cuentas,CASAS}from'./cuentas.js';
const ICO={'/icono-180.png':I180,'/icono-192.png':I192,'/icono-512.png':I512,'/icono-m512.png':IM512,'/apple-touch-icon.png':I180,'/apple-touch-icon-precomposed.png':I180,'/favicon.ico':I192};
export{Cuenta};
const CAB={'cache-control':'no-cache','x-content-type-options':'nosniff'};
const MAX_GENTE=14,MAX_MSG=8192,VIVE=25000;
export default{
  async fetch(q,env){
    const u=new URL(q.url),p=u.pathname.replace(/^\/voleibol(?=\/)/,'');
    if(p==='/salas')return env.SALAS.get(env.SALAS.idFromName('vestibulo')).fetch('https://x/lista').then(r=>{const o=q.headers.get('Origin');if(!CASAS.includes(o))return r;r=new Response(r.body,r);r.headers.set('access-control-allow-origin',o);r.headers.set('vary','Origin');return r});
    const cu=/^\/cuenta\/([a-z]+)$/.exec(p);if(cu)return cuentas(q,env,cu[1]);
    const m=/^\/sala\/([A-Z]{4})$/.exec(p);
    if(m){
      if(q.headers.get('Upgrade')!=='websocket')return new Response('Falta websocket',{status:426});
      const o=q.headers.get('Origin');if(o&&!CASAS.includes(o)&&new URL(o).host!==u.host)return new Response('Origen no permitido',{status:403});
      return env.SALAS.get(env.SALAS.idFromName('sala-'+m[1])).fetch(q);
    }
    if(p==='/'||p==='/index.html'||p==='/3d')return new Response(PAGINA,{headers:{...CAB,'content-type':'text/html; charset=utf-8'}});
    if(p==='/3d/')return Response.redirect(u.origin+'/3d'+u.search,302);
    if(p==='/tres.js'){let h=0;for(let i=0;i<TRES.length;i+=7)h=h*31+TRES.charCodeAt(i)|0;const et='W/"'+TRES.length+'-'+(h>>>0)+'"',c={...CAB,etag:et,'content-type':'text/javascript; charset=utf-8'};return q.headers.get('if-none-match')===et?new Response(null,{status:304,headers:c}):new Response(TRES,{headers:c})}
    if(p==='/juego.js')return new Response(JUEGO,{headers:{...CAB,'content-type':'text/javascript; charset=utf-8'}});
    if(p==='/qr.js'||p==='/sw.js')return new Response(p==='/qr.js'?QR:SW,{headers:{...CAB,'content-type':'text/javascript; charset=utf-8'}});
    if(p==='/intro_rl.js')return new Response(INTRO,{headers:{...CAB,'content-type':'text/javascript; charset=utf-8'}});
    if(p==='/app.webmanifest')return new Response(MANIF,{headers:{...CAB,'content-type':'application/manifest+json; charset=utf-8'}});
    if(Object.hasOwn(DIBU,p))return new Response(DIBU[p],{headers:{...CAB,'cache-control':'public, max-age=86400','content-type':'image/webp'}});
    if(p==='/compartir.jpg')return new Response(FOTO,{headers:{...CAB,'cache-control':'public, max-age=3600','content-type':'image/jpeg'}});
    if(Object.hasOwn(ICO,p))return new Response(ICO[p],{headers:{...CAB,'cache-control':'public, max-age=3600','content-type':'image/png'}});
    return new Response('No existe',{status:404});
  }
};
export class Sala{
  constructor(ctx,env){this.ctx=ctx;this.env=env;this.v=new Map();ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('ping','pong'))}
  async fetch(q){
    const u=new URL(q.url);
    if(u.pathname==='/lista'){const t=Date.now();return Response.json([...this.v.values()].filter(s=>t-s.t<VIVE).map(({t,...s})=>s).slice(0,30),{headers:{'cache-control':'no-store'}})}
    if(u.pathname==='/anota'){const s=await q.json();if(s.quita)this.v.delete(s.c);else if(this.v.size<500)this.v.set(s.c,{...s,t:Date.now()});return new Response()}
    const id=(u.searchParams.get('id')||'').replace(/[^a-z0-9]/g,'').slice(0,12),host=u.searchParams.has('host'),[c,s]=Object.values(new WebSocketPair());
    const cod=u.pathname.slice(-4),no=e=>{s.accept();s.send('!error|'+e);s.close(1000,'no');return new Response(null,{status:101,webSocket:c})};
    if(!id)return no('Falta el jugador');
    const jefe=this.ctx.getWebSockets('jefe')[0],suyo=jefe&&jefe.deserializeAttachment().id===id;
    if(host&&jefe&&!suyo)return no('Ese código ya está en uso. Crea otra sala');
    if(host&&!jefe){const g=await this.ctx.storage.get('espera');if(g&&g!==id)return no('Ese código ya está en uso. Crea otra sala');if(g){await this.ctx.storage.deleteAlarm();await this.ctx.storage.delete('espera')}}
    if(!host&&!jefe)return no('No encuentro esa sala');
    if(!host&&this.ctx.getWebSockets().length>=MAX_GENTE)return no('La sala está llena');
    for(const w of this.ctx.getWebSockets('id-'+id)){w.serializeAttachment({viejo:1});w.close(1000,'otra')}
    this.ctx.acceptWebSocket(s,[host?'jefe':'gente','id-'+id]);s.serializeAttachment({id,host,cod});
    return new Response(null,{status:101,webSocket:c});
  }
  async webSocketMessage(w,m){
    if(typeof m!=='string'||m.length>MAX_MSG)return;const a=w.deserializeAttachment();if(!a||a.viejo)return;
    if(a.host){
      if(m.startsWith('!pub|')){let s=null;try{s=JSON.parse(m.slice(5))}catch{return}return this.anota(a.cod,s)}
      if(m[0]==='@'){const i=m.indexOf('|');for(const q of this.ctx.getWebSockets('id-'+m.slice(1,i)))try{q.send(m.slice(i+1))}catch{}return}   // para uno solo
      for(const q of this.ctx.getWebSockets('gente'))try{q.send(m)}catch{}
    }else{const j=this.ctx.getWebSockets('jefe').find(q=>!q.deserializeAttachment().viejo);if(j)try{j.send(a.id+'|'+m)}catch{}}
  }
  anota(c,s){
    const d=s?{c,fmt:String(s.fmt).slice(0,8),n:String(s.n||'').slice(0,12),l:s.l|0}:{c,quita:1};
    return this.env.SALAS.get(this.env.SALAS.idFromName('vestibulo')).fetch('https://x/anota',{method:'POST',body:JSON.stringify(d)});
  }
  async cierraSala(cod){for(const q of this.ctx.getWebSockets('gente'))try{q.send('!error|Se fue quien creó la sala');q.close(1000,'fin')}catch{}await this.anota(cod,null)}
  async alarm(){await this.ctx.storage.deleteAll();if(!this.ctx.getWebSockets('jefe').some(q=>!q.deserializeAttachment().viejo)){const g=this.ctx.getWebSockets('gente')[0];if(g)await this.cierraSala(g.deserializeAttachment().cod)}}
  async webSocketClose(w,code){
    try{w.close(1000,'fin')}catch{}              // sin contestar el cierre, el teléfono tarda en enterarse
    const a=w.deserializeAttachment();if(!a||a.viejo)return;w.serializeAttachment({viejo:1});
    if(a.host){if(code===4000)await this.cierraSala(a.cod);else{await this.anota(a.cod,null);await this.ctx.storage.put('espera',a.id);await this.ctx.storage.setAlarm(Date.now()+12000)}}   // un corte corto no acaba el partido
    else for(const j of this.ctx.getWebSockets('jefe'))try{j.send('!sale|'+a.id+(code===4000?'|1':''))}catch{}
  }
  webSocketError(w){return this.webSocketClose(w,1006)}
}
