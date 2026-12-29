// Cuentas de Remate: usuario, contraseña y código de recuperación. Cada cuenta vive en su propio objeto.
// La contraseña nunca llega aquí: el teléfono manda una clave derivada de ella, y de esa clave solo se guarda un resumen con sal.
import{DurableObject}from'cloudflare:workers';
const enc=new TextEncoder(),hex=b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('');
const azar=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const sha=async s=>hex(await crypto.subtle.digest('SHA-256',enc.encode(s)));
const resume=async(k,sal)=>hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(sal),iterations:10000},await crypto.subtle.importKey('raw',enc.encode(k),'PBKDF2',false,['deriveBits']),256));
const igual=(a,b)=>{if(typeof a!=='string'||typeof b!=='string'||a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0};
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';      // 32 signos que no se confunden
const codigo=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(x=>LET[x&31]).join('');
const DURA=400*864e5,MAX_SES=10,MAX_DATOS=120000,FALLOS=8,ESPERA=5*6e4;
const MAL={e:'Usuario o contraseña incorrectos'};
const CLAVES=/^remate[a-z0-9-]{0,24}$/;
function datos(d){            // solo entran las partidas del juego: { clave: [hora, texto o null] }
  if(!d||typeof d!=='object'||Array.isArray(d))return null;const o={};let n=0,t=0;
  for(const k in d){const q=d[k];if(!CLAVES.test(k)||!Array.isArray(q)||++n>12)return null;const s=q[1]===null?null:typeof q[1]==='string'?q[1]:undefined;if(s===undefined||!isFinite(q[0]))return null;t+=s?s.length:0;o[k]=[Math.min(+q[0],Date.now()+6e4),s]}
  return t>MAX_DATOS?null:o;
}

export class Cuenta extends DurableObject{
  async sesion(){const t=azar(32),a=Date.now(),s=((await this.ctx.storage.get('s'))||[]).filter(q=>a-q[1]<DURA);s.push([await sha(t),a]);await this.ctx.storage.put('s',s.slice(-MAX_SES));return t}
  async vale(t){const h=await sha(String(t||'')),s=(await this.ctx.storage.get('s'))||[];const q=s.find(q=>igual(q[0],h)&&Date.now()-q[1]<DURA);if(!q)return false;if(Date.now()-q[1]>7*864e5){q[1]=Date.now();await this.ctx.storage.put('s',s)}return true}
  async frena(){const f=await this.ctx.storage.get('f');return f&&f[0]>=FALLOS&&Date.now()-f[1]<ESPERA?{e:'Demasiados intentos. Espera cinco minutos'}:null}
  async falla(){const f=await this.ctx.storage.get('f'),v=f&&Date.now()-f[1]<ESPERA;await this.ctx.storage.put('f',[v?f[0]+1:1,Date.now()])}
  async clave(k){              // comprueba la contraseña; null si vale
    const c=await this.ctx.storage.get('c');if(!c){await resume(k,'nadie');return MAL}
    const f=await this.frena();if(f)return f;if(!igual(await resume(k,c.sal),c.k)){await this.falla();return MAL}
    await this.ctx.storage.delete('f');return null}
  async pon(k){const sal=azar(16),r=codigo();await this.ctx.storage.put('c',{sal,k:await resume(k,sal),r:await sha(r)});return r}
  async crear(k,d){
    const listo=await this.ctx.blockConcurrencyWhile(async()=>{if(await this.ctx.storage.get('c'))return null;return this.pon(k)});
    if(!listo)return{e:'Ese usuario ya existe. Prueba con otro'};
    await this.ctx.storage.put('d',{v:1,d});return{r:listo,v:1,t:await this.sesion()}}
  async entrar(k){const m=await this.clave(k);if(m)return m;return{...await this.ctx.storage.get('d'),t:await this.sesion()}}
  async recuperar(r,k){
    const c=await this.ctx.storage.get('c'),no={e:'Ese código no es de esa cuenta'};if(!c)return no;const f=await this.frena();if(f)return f;
    if(!igual(await sha(r),c.r)){await this.falla();return no}
    const n=await this.pon(k);await this.ctx.storage.delete(['s','f']);return{...await this.ctx.storage.get('d'),r:n,t:await this.sesion()}}   // sale de los demás teléfonos
  async leer(t){return await this.vale(t)?await this.ctx.storage.get('d'):{no:1}}
  async guardar(t,v,d){
    if(!await this.vale(t))return{no:1};const a=await this.ctx.storage.get('d');
    if(a.v!==v)return{choca:1,...a};                // otro teléfono guardó antes: que se junten
    const b=await this.ctx.storage.get('b');if(!b||Date.now()-b.h>864e5)await this.ctx.storage.put('b',{h:Date.now(),...a});   // copia de ayer, por si algo sale mal
    await this.ctx.storage.put('d',{v:v+1,d});return{v:v+1}}
  async salir(t){const h=await sha(String(t||'')),s=(await this.ctx.storage.get('s'))||[],q=s.filter(q=>q[0]!==h);if(q.length<s.length)await this.ctx.storage.put('s',q);return{ok:1}}
  async borrar(t,k){if(!await this.vale(t))return{no:1};const m=await this.clave(k);if(m)return m;await this.ctx.storage.deleteAll();return{ok:1}}
  // el mismo tipo de objeto cuenta los intentos por conexión; se borra solo
  async cupo(max,ms){const q=(await this.ctx.storage.get('q'))||0;if(!q)await this.ctx.storage.setAlarm(Date.now()+ms);if(q>=max)return false;await this.ctx.storage.put('q',q+1);return true}
  async alarm(){if(!await this.ctx.storage.get('c'))await this.ctx.storage.deleteAll()}
}

export const CASAS=['https://mipymero.github.io'];      // el mismo juego en otra dirección
const CAB={'content-type':'application/json; charset=utf-8','cache-control':'no-store','x-content-type-options':'nosniff'};
const galleta=v=>`remate=${v}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${v?34560000:0}`;
export async function cuentas(q,env,que){
  // desde la otra casa no viajan galletas: la llave va en el cuerpo y vuelve en la cabecera authorization
  const or=q.headers.get('Origin'),otra=CASAS.includes(or),CA=otra?{...CAB,'access-control-allow-origin':or,vary:'Origin'}:CAB;
  if(q.method==='OPTIONS'&&otra)return new Response(null,{status:204,headers:{...CA,'access-control-allow-methods':'POST','access-control-allow-headers':'content-type, authorization','access-control-max-age':'86400'}});
  const da=(o,s=200,g)=>new Response(JSON.stringify(otra&&g!==undefined?{...o,llave:g}:o),{status:s,headers:g===undefined||otra?CA:{...CA,'set-cookie':galleta(g)}});
  if(q.method!=='POST'||!/^application\/json/.test(q.headers.get('content-type')||''))return da({e:'No'},405);
  let h='';try{h=new URL(or).host}catch{}if(!otra&&h!==new URL(q.url).host)return da({e:'No'},403);
  if(+q.headers.get('content-length')>400000)return da({e:'Muy grande'},413);
  let m;try{const t=await q.text();if(t.length>300000)throw 0;m=JSON.parse(t)}catch{return da({e:'No'},400)}
  const de=n=>env.CUENTAS.get(env.CUENTAS.idFromName(n)),kv=k=>typeof k==='string'&&/^[0-9a-f]{64}$/.test(k),us=u=>typeof u==='string'&&/^[a-z0-9_]{3,16}$/.test(u);
  if(que==='crear'||que==='entrar'||que==='recuperar'){
    if(!us(m.u)||!kv(m.k))return da({e:'Revisa el usuario y la contraseña'},400);
    // un operador móvil junta a mucha gente en una misma conexión: el tope es amplio
    if(!await de((que==='crear'?'ip1:':'ip2:')+(q.headers.get('CF-Connecting-IP')||'local')).cupo(que==='crear'?40:120,36e5))return da({e:'Demasiados intentos desde tu conexión. Prueba más tarde'},429);
    const c=de('u:'+m.u);let r;
    if(que==='crear'){const d=datos(m.d);if(!d)return da({e:'No pude leer tus partidas'},400);r=await c.crear(m.k,d)}
    else if(que==='entrar')r=await c.entrar(m.k);
    else r=await c.recuperar(String(m.r||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,20),m.k);
    if(r.e)return da(r);const{t,...o}=r;return da({u:m.u,...o},200,m.u+'.'+t);
  }
  const g=otra?/^Bearer ([a-z0-9_]{3,16})\.([0-9a-f]{64})$/.exec(q.headers.get('Authorization')||''):/(?:^|;\s*)remate=([a-z0-9_]{3,16})\.([0-9a-f]{64})/.exec(q.headers.get('Cookie')||'');if(!g)return da({no:1});
  const[,u,t]=g,c=de('u:'+u);let r;
  if(que==='leer'){r=await c.leer(t);return r.no?da(r,200,''):da({u,...r},200,u+'.'+t)}
  if(que==='guardar'){const d=datos(m.d);if(!d||!Number.isInteger(m.v))return da({e:'No pude leer tus partidas'},400);if(m.u!==u)return da({no:1});r=await c.guardar(t,m.v,d);return da(r)}
  if(que==='salir')return da(await c.salir(t),200,'');
  if(que==='borrar'){if(!kv(m.k))return da(MAL);r=await c.borrar(t,m.k);return r.ok?da(r,200,''):da(r)}
  return da({e:'No existe'},404);
}
