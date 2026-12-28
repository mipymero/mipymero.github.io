'use strict';
{
/* Unidades: metros y segundos. x = largo de la cancha (la net está en x=0), y = ancho, z = altura.
   Cada equipo usa coordenadas propias: lx = distancia a la net, ly = hacia su izquierda mirando a la net. */
const G=9.81,R=.105,NET=2.43,NB=1.43,W=4.5,L=9,H=1/240;
const $=i=>document.getElementById(i),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/.75;
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Física de la pelota ---------- */
const onda={y:0,z:0,a:0,t:0};
function paso(b,h){           // devuelve 'net' | 'cinta' | 'antena' | 'piso' | null
  const v=hyp(b.vx,b.vy,b.vz),k=.02*v,m=.0075;
  let ax=-k*b.vx+m*(b.wy*b.vz),ay=-k*b.vy-m*(b.wx*b.vz),az=-G-k*b.vz+m*(b.wx*b.vy-b.wy*b.vx);
  if(b.flo){ay+=b.flo*Math.sin(b.t*6+b.fa);az+=b.flo*.5*Math.sin(b.t*8+b.fa*2)}
  const sx=b.x<0?-1:1;
  b.vx+=ax*h;b.vy+=ay*h;b.vz+=az*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;b.t+=h;
  let ev=null;
  const cruza=(b.x<0?-1:1)!==sx;
  if(Math.abs(b.x)<R||cruza){
    if(Math.abs(Math.abs(b.y)-W)<R&&b.z>NB&&b.z<NET+.8)return'antena';
    if(Math.abs(b.y)<4.75&&b.z>NB&&b.z<NET+R){
      if(b.z<NET){             // malla: frena casi todo y cae
        b.x=sx*(R+.002);
        if(b.vx*sx<0){const g=Math.abs(b.vx);b.vx*=-.13;b.vy*=.55;b.vz*=.6;b.wx=b.wy=0;b.flo=0;ev='net';b.golpe=g}
      }else{                   // cinta: rebote sobre el borde
        const d=hyp(b.x,b.z-NET)||1e-4;
        if(d<R){const nx=b.x/d,nz=(b.z-NET)/d,vn=b.vx*nx+b.vz*nz;
          b.x=nx*R;b.z=NET+nz*R;
          if(vn<0){b.vx-=1.35*vn*nx;b.vz-=1.35*vn*nz;b.vx*=.82;b.vy*=.85;b.wx=b.wy=0;b.flo=0;ev='cinta';b.golpe=-vn}}
      }
    }
  }
  if(b.z<R){b.z=R;b.vz=Math.abs(b.vz)*.6;b.vx*=.78;b.vy*=.78;b.wx*=.4;b.wy*=.4;b.flo=0;return'piso'}
  return ev;
}
function predecir(b0){
  const b={...b0},c=[];let cruce=null,t=0;const s0=b.x<0?-1:1;
  for(let i=0;i<1100;i++){
    const e=paso(b,H);t+=H;
    if(cruce===null&&(b.x<0?-1:1)!==s0)cruce={t,y:b.y,z:b.z};
    if(i%2)c.push({t,x:b.x,y:b.y,z:b.z,vz:b.vz});
    if(e==='piso'||e==='antena')break;
  }
  return{c,cruce,cae:{x:b.x,y:b.y,t},t0:0};
}
function libre(p,v,sp,z){      // vuelo sin net, hasta bajar a la altura z
  const b={...p,...v,...sp,t:0};let zn=null;const s0=b.x<0?-1:1;
  for(let i=0;i<1100;i++){
    const k=.02*hyp(b.vx,b.vy,b.vz),m=.0075;
    const ax=-k*b.vx+m*b.wy*b.vz,ay=-k*b.vy-m*b.wx*b.vz,az=-G-k*b.vz+m*(b.wx*b.vy-b.wy*b.vx);
    b.vx+=ax*H;b.vy+=ay*H;b.vz+=az*H;b.x+=b.vx*H;b.y+=b.vy*H;b.z+=b.vz*H;b.t+=H;
    if(zn===null&&(b.x<0?-1:1)!==s0)zn=b.z;
    if(b.vz<0&&b.z<=z)break;
  }
  return{x:b.x,y:b.y,t:b.t,zn};
}
const SP0={wx:0,wy:0};
function globo(p,q,ap){        // lanzamiento en arco con altura máxima ap
  ap=Math.max(ap,p.z+.15,q.z+.1);
  const vz=Math.sqrt(2*G*(ap-p.z))*1.015,T=vz/G+Math.sqrt(2*(ap-q.z)/G);
  let tx=q.x,ty=q.y,v;
  for(let i=0;i<5;i++){v={vx:(tx-p.x)/T,vy:(ty-p.y)/T,vz};const f=libre(p,v,SP0,q.z);tx+=q.x-f.x;ty+=q.y-f.y}
  return{...v,...SP0,flo:0};
}
function recto(p,q,vel,gi,margen){ // golpe tenso con efecto; baja la velocidad hasta librar la net
  const dx=q.x-p.x,dy=q.y-p.y,d=hyp(dx,dy),sp={wx:-dy/d*gi,wy:dx/d*gi};
  let T=d/vel,v;
  for(let n=0;n<26;n++){
    let tx=q.x,ty=q.y,tz=q.z,f;
    for(let i=0;i<4;i++){
      v={vx:(tx-p.x)/T,vy:(ty-p.y)/T,vz:(tz-p.z+.5*G*T*T)/T};f=libre(p,v,sp,R);
      const e=hyp(f.x-p.x,f.y-p.y)-d;tx+=q.x-f.x;ty+=q.y-f.y;if(i<2)tz-=e*.12;
    }
    if(f.zn===null||f.zn>=NET+R+margen)break;
    T*=1.07;
  }
  return{...v,...sp,flo:0};
}

/* ---------- Equipos ---------- */
const PIEL=['#f2c39b','#d99a6c','#a86b42','#7a4a2c'];
// nombre, número, estatura, piel, pelo, color de pelo, ataque, defensa, colocación, saque
const mk=(rol,n,num,h,pi,est,pc,atk,def,col,saq)=>({rol,n,num,h,piel:PIEL[pi],est,pc,atk,def,col,saq});
const EQ=[
 {nom:'Tocororos',cam:'#1f5fd0',sho:'#ffffff',lib:'#e2263c',j:[
  mk('COL','Yadiel',7,1.84,1,0,'#2a1c22',.6,.68,.93,.7),mk('LAT','Osmany',11,1.90,2,1,'#e06b1c',.88,.8,.6,.8),mk('CEN','Leandro',4,2.02,3,2,'#17131a',.85,.5,.5,.55),
  mk('OPU','Reinier',9,1.96,0,3,'#5b3a24',.95,.58,.5,.9),mk('LAT','Maikel',14,1.88,1,4,'#17131a',.82,.84,.6,.72),mk('CEN','Darién',18,2.00,0,5,'#d8b04a',.82,.5,.5,.6),mk('LIB','Nelsito',3,1.70,2,6,'#17131a',.3,.95,.72,.3)]},
 {nom:'Caimanes',cam:'#0f8a55',sho:'#123c2c',lib:'#ffd23c',j:[
  mk('COL','Ernesto',2,1.86,0,4,'#8a8f98',.6,.68,.9,.7),mk('LAT','Yunior',8,1.93,3,2,'#17131a',.88,.78,.6,.82),mk('CEN','Abel',15,2.05,1,0,'#3a2230',.86,.5,.5,.55),
  mk('OPU','Kevin',10,1.98,2,5,'#e8e2d2',.95,.56,.5,.9),mk('LAT','Lázaro',5,1.89,0,1,'#7a1f2b',.82,.82,.6,.75),mk('CEN','Saúl',13,2.01,2,3,'#17131a',.83,.5,.5,.6),mk('LIB','Tito',1,1.72,1,6,'#6b3d1e',.3,.93,.7,.3)]}];
// recepción por rotación, según la zona donde está el colocador; índice = zona 1..6 → [lx,ly]
const RECEP={
 1:[[7.8,-3.9],[6,-2.8],[2,1.4],[3,3.7],[6.2,2.9],[6.7,0]],
 2:[[6.2,-2.9],[1,-2],[6,2.7],[1.4,3.9],[8,3.6],[6.6,0]],
 3:[[6.2,-2.9],[1.4,-2.6],[1,.4],[6,2.9],[6.7,.6],[8.2,-.8]],
 4:[[8,-3.8],[6,-2.9],[1.2,2.4],[.8,3.6],[6.2,2.9],[6.7,0]],
 5:[[6.2,-2.9],[1.6,-3.7],[6,2.6],[1,3.9],[2.2,3.6],[6.6,0]],
 6:[[6.2,-2.9],[1.5,-3.6],[2,-1],[6,2.9],[6.7,.7],[3.2,-.6]]};
const DIF=[{hab:.2,reac:.36,asis:1.05},{hab:.5,reac:.25,asis:.95},{hab:.8,reac:.17,asis:0}];
const NOMROL={COL:'Colocador',LAT:'Lateral',CEN:'Central',OPU:'Opuesto',LIB:'Líbero'};

const S={modo:'demo',t:0,dif:1,largo:0,eq:[],hist:[],esc:1};
const b={x:0,y:0,z:1,vx:0,vy:0,vz:0,wx:0,wy:0,flo:0,fa:0,t:0,rot:0,en:null};
// Palanca en ejes de la cancha y cuatro botones. Cada botón conserva su sitio y cambia de acción según quién tiene la pelota:
//   a: Recibir (saque normal) · b: Colocar / Finta · c: Tirarse / Saltar (saque flotante) · d: Bloquear / Rematar (saque remate)
// p* = momento en que se pulsó
let pref={dif:1,largo:0,mudo:false,ligero:false};try{Object.assign(pref,JSON.parse(localStorage.getItem('remate6x6')||'{}'))}catch{}
const inp={x:0,y:0,a:false,b:false,c:false,d:false,pa:-9,pb:-9,pc:-9,pd:-9};
let ra=null,plan=null,pred=null,ctl=null;
const mira={x:6,y:0};

function nuevo(demo){
  S.modo=demo?'demo':'juego';S.t=0;S.set=1;S.hist=[];S.cnt=S.cnt||{};S.fin=false;
  S.eq=EQ.map((e,i)=>{
    const s=i?1:-1;
    const js=e.j.map((q,k)=>({...q,i:k,s,x:s*(4+k*.6),y:6,z:0,vx:0,vy:0,vz:0,tx:0,ty:0,cara:s<0?0:Math.PI,aire:false,esp:0,caido:0,pose:'listo',pt:0,fase:rnd(6),J:null,
      vel:q.rol==='LIB'?5.9:q.rol==='CEN'?5:5.4,alc:q.h*1.27,sal:q.rol==='LIB'?.5:.72+q.atk*.2,est2:{r:0,b:0,a:0,d:0},mano:null}));
    return{...e,i,s,j:js,orden:[0,1,2,3,4,5],pts:0,sets:0,humano:!demo&&!i};
  });
  S.saca=demo?rnd()<.5?0:1:rnd()<.5?0:1;S.saca0=S.saca;
  formar();
}
const otro=e=>S.eq[1-e.i];
const meta=()=>S.largo===2&&S.set<3?25:S.largo===1?25:15;
// Zona 1..6 → jugador. El líbero entra por el central zaguero, salvo cuando a ese central le toca sacar.
function enCancha(e){
  const r=e.orden.map(i=>e.j[i]);
  [0,4,5].forEach(z=>{if(r[z].rol==='CEN'&&!(z===0&&S.saca===e.i))r[z]=e.j[6]});
  return r;
}
const delantero=(e,p)=>{const z=e.zon.indexOf(p);return z>=1&&z<=3};
const ir=(e,p,lx,ly)=>{p.tx=e.s*lx;p.ty=-e.s*ly};
const lxy=(e,o)=>({lx:e.s*o.x,ly:-e.s*o.y});
function base(e,p){           // puesto especializado, ya cambiado de lugar tras el saque
  const f=delantero(e,p),r=p.rol;
  if(f)return r==='LAT'?[.75,3]:r==='CEN'?[.75,0]:[.75,-3];
  return r==='LAT'?[7.2,0]:(r==='LIB'||r==='CEN')?[6,2.9]:[6,-2.9];
}
function formar(){            // orden legal antes del saque
  S.eq.forEach(e=>{
    e.zon=enCancha(e);
    e.j.forEach(p=>{p.caido=0;p.saltaA=0;p.fijo=false;p.pose='listo';if(!e.zon.includes(p)){p.tx=e.s*(2+p.i*.35);p.ty=7.6}});
    if(S.saca===e.i)[[9.5,-2.6],[1,-3],[1,0],[1,3],[6,2.9],[7,0]].forEach((q,z)=>ir(e,e.zon[z],...q));
    else{const c=e.zon.findIndex(p=>p.rol==='COL')+1;RECEP[c].forEach((q,z)=>ir(e,e.zon[z],...q))}
  });
  const e=S.eq[S.saca],p=e.zon[0];
  ra={fase:'pre',t0:S.t,saq:p,toq:[0,0],ult:null,ofe:null,golpes:0};
  plan=null;pred=null;b.en=p;ctl=null;
  if(e.humano)ctl=p;
  mira.x=-e.s*6.5;mira.y=0;
  hudMarca();guardaPartido();
}

/* ---------- Jugadas ---------- */
const spin0=()=>{b.wx=b.wy=0;b.flo=0};
function lanza(v){Object.assign(b,v);b.t=0;b.en=null}
function toca(e,p,tipo){
  const o=1-e.i;
  if(tipo==='bloqueo'){ra.toq=[0,0]}else{ra.toq[e.i]++;ra.toq[o]=0}
  ra.ult={e,p,tipo};ra.golpes++;S.cnt[tipo]=(S.cnt[tipo]||0)+1;
  if(['saque','remate','finta'].includes(tipo)){ra.ofe={e,p,tipo};ra.blq=null}else if(tipo==='bloqueo')ra.blq={e,p,tipo};
  p.tg=S.t;
}
function saltar(p,h,dx=0,dy=0){if(p.aire||p.caido>0)return;p.aire=true;p.vz=Math.sqrt(2*G*h);p.hs=h;p.vx=dx;p.vy=dy;p.z=.001;son('salto')}
const tSube=h=>Math.sqrt(2*h/G);

function sacar(tipo,fz){
  const e=S.eq[S.saca],p=ra.saq;ra.fase='lanza';ra.tipo=tipo;ra.fz=fz;ra.mira={...mira};
  const salto=tipo==='salto',lx=salto?9:9.35,z=p.alc+(salto?p.sal*.92:-.02);ra.carga=null;
  b.x=p.x-e.s*.25;b.y=p.y;b.z=1.5;
  ra.con={x:e.s*lx,y:p.y,z};
  lanza(globo(b,ra.con,salto?6:tipo==='flota'?2.75:3.2));
  const f=libre(b,b,SP0,z);ra.tc=S.t+f.t;
  p.pose='alza';p.pt=S.t;
  if(salto){ra.tj=ra.tc-tSube(p.sal)*.9;p.tx=e.s*9.75;p.ty=p.y}else{p.tx=e.s*9.6;p.ty=p.y;ra.tj=null}
}
function golpeSaque(){
  const e=S.eq[S.saca],p=ra.saq,salto=ra.tipo==='salto',flota=ra.tipo==='flota',f=ra.fz;
  const des=Math.max(0,Math.abs(f-.855)-(salto||flota?.075:.14)),err=(salto?.5:flota?.75:.15)+des*(salto?3.4:2)+(1-p.saq)*(salto||flota?.7:.35);
  const q={x:ra.mira.x+gauss()*err-e.s*Math.max(0,f-.93)*(salto?26:16),y:ra.mira.y+gauss()*err*.8,z:R};
  let v;
  if(salto)v=recto(b,q,lerp(12,22.5,clamp(f,0,.95)),24,f<.5?rnd(-.35,.2):rnd(.02,.2));
  else if(flota){            // golpe seco, sin giro: la pelota va temblando y cambia de rumbo
    v=recto(b,q,lerp(10,15.5,f),0,f<.45?rnd(-.35,.25):.2);v.flo=8;b.fa=rnd(6.28)}
  else v=recto(b,q,lerp(9.5,13.5,f),7,f<.4?rnd(-.35,.25):.25);
  lanza(v);toca(e,p,'saque');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.09};p.pose='pega';p.pt=S.t;
  ra.fase='juego';son(salto?'remate':'golpe');if(salto)impacto(b,.5);
  p.esp=.15;S.eq.forEach(q=>acomoda(q));trasToque();
}
function acomoda(e){e.zon.forEach(p=>{if(!p.aire)p.fijo=false;if(p===ctl&&e.humano&&ra.def==='rec'&&S.t-(p.mx||-9)<3)return;ir(e,p,...base(e,p))})}

function trasToque(){pred=predecir(b);pred.t0=S.t;planear()}

function buscaRecibidor(e,opt={}){
  let mejor=null;const now=S.t-pred.t0,saque=ra.ult.tipo==='saque';
  for(const p of e.zon){
    if(p===ra.ult.p&&ra.ult.tipo!=='bloqueo')continue;
    if(opt.no===p)continue;
    const w=Math.max(p.esp,p.caido)+(p.aire?.35:0);
    let cand=null;
    for(let i=0;i<pred.c.length;i+=3){
      const c=pred.c[i],dt=c.t-now;if(dt<0||c.x*e.s<.02||c.z>1.15||c.z<.22)continue;
      if(c.vz>0)continue;
      const d=hyp(c.x-p.x,c.y-p.y),hol=dt-w-Math.max(0,d-.55)/p.vel;
      const val=Math.min(hol,.15)*6-Math.abs(c.z-.85)*.5;
      if(!cand||val>cand.val)cand={val,c,hol,d};
    }
    if(!cand)continue;
    let v=cand.val*2-cand.d*.12;
    if(p.rol==='LIB')v+=.35;if(p.rol==='LAT')v+=.2;
    if(p.rol==='COL')v-=saque?3:.7;if(p.rol==='CEN')v-=saque?2.5:.3;if(p.rol==='OPU'&&saque)v-=1.5;
    if(!mejor||v>mejor.v)mejor={v,p,...cand};
  }
  return mejor;
}
function buscaPase(e){        // segundo toque: el colocador si llega; si no, el que mejor pueda
  const now=S.t-pred.t0;let mejor=null;
  for(const p of e.zon){
    if(p===ra.ult.p&&ra.ult.tipo!=='bloqueo')continue;
    const w=Math.max(p.esp,p.caido)+(p.aire?.3:0),za=p.h*1.17;let cand=null;
    for(let i=0;i<pred.c.length;i+=3){
      const c=pred.c[i],dt=c.t-now;if(dt<0||c.vz>0||c.x*e.s<.05||c.z>za||c.z<.3)continue;
      const hol=dt-w-Math.max(0,hyp(c.x-p.x,c.y-p.y)-.45)/p.vel;
      const val=Math.min(hol,.08)*8-Math.abs(c.z-za)*.6;
      if(!cand||val>cand.val)cand={val,c,hol};
    }
    if(!cand)continue;
    const v=cand.val+(p.rol==='COL'?2.2:p.rol==='LIB'?.4:p.rol==='OPU'?.3:0)-(p.aire?1:0);
    if(!mejor||v>mejor.v)mejor={v,p,...cand};
  }
  return mejor;
}
function planear(){
  // le toca al equipo en cuyo campo va a quedar la pelota
  plan=null;const e=S.eq[(b.x<0?0:1)^(pred.cruce?1:0)];
  const n=ra.toq[e.i];
  if(n>=3){return}
  // quien no tiene la pelota se prepara para defender
  const D=otro(e);
  if(n===0){
    const m=buscaRecibidor(e);
    if(m){
      const c=pred.cae,fu=Math.max(Math.abs(c.x)-L,Math.abs(c.y)-W)-R,ajena=ra.ult.e!==e;
      const fuera=ajena&&fu>0;
      if(!(fuera&&!e.humano&&fu>.12&&rnd()<.55+hab(e)*.4))
        plan={tipo:'recibe',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,fuera:fuera&&e.humano};
    }
    if(plan){preparaAtaque(e,plan.p);if(ra.golpes>1)voz(plan.p,'¡Mía!')}
    if(e.zon.some(p=>p.aire))e.zon.forEach(p=>p.fijo=p.aire);
  }else if(n===1){
    const m=buscaPase(e);
    if(m){plan={tipo:'pase',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<m.p.h*.95};
      preparaAtaque(e,m.p);plan.op=opciones(e,plan);
      const k=Object.keys(plan.op);plan.eleg=plan.op[4]?'4':k[0];plan.arma=!(inp.x||inp.y)}
    acomoda(D);
  }else{
    const m=buscaRecibidor(e);
    if(m)plan={tipo:'manda',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z};
    acomoda(D);
  }
  control();
}
const hab=e=>S.modo==='demo'?.68:e.i===0?.66:DIF[S.dif].hab,reac=e=>S.modo==='demo'?.2:e.i===0?.16:DIF[S.dif].reac;
function preparaAtaque(e,ocup){
  for(const p of e.zon){
    if(p===ocup)continue;
    const f=delantero(e,p);
    if(p.rol==='COL')ir(e,p,.95,-.7);
    else if(p.rol==='LAT')f?ir(e,p,4,4.3):ir(e,p,6,.2);
    else if(p.rol==='CEN')f?ir(e,p,2.9,.7):ir(e,p,6,2.6);
    else if(p.rol==='OPU')f?ir(e,p,4,-4):ir(e,p,6.2,-3.2);
    else ir(e,p,5.6,2.4);
  }
}
function opciones(e,pl){
  const o={},{lx}=lxy(e,pl);
  for(const p of e.zon){
    if(p===pl.p||p.rol==='LIB'||p.rol==='COL'||p.caido>.3)continue;
    const f=delantero(e,p);
    if(p.rol==='LAT')o[f?4:6]=p;
    if(p.rol==='OPU')o[2]=p;
    if(p.rol==='CEN'&&f&&lx<2.6&&!pl.bajo&&pl.p.rol==='COL')o[3]=p;
  }
  if(pl.bajo||lx>4.5)delete o[6];
  return o;
}
const rivalTiene=()=>ra.fase==='juego'&&!(plan&&plan.e.humano);
function conjunto(){          // qué grupo de botones toca
  if(ra.fase==='pre'||ra.fase==='saque')return S.saca===0?'saque':'def';
  return ra.fase==='juego'&&plan&&plan.e.humano&&ra.toq[0]>0?'atq':'def';
}
function baja(k){
  inp[k]=true;inp['p'+k]=S.t;if(ra.fase!=='juego'||conjunto()!=='def')return;
  if(rivalTiene()&&(k==='a'||k==='d')){const m=k==='a'?'rec':'blq';if(ra.def!==m){ra.def=m;control()}}
  if(k==='c')tirarse(ctl);
}
function sube(k){
  const antes=inp[k];inp[k]=false;
  if(k==='d'&&antes&&ra.fase==='juego'&&rivalTiene()&&ra.def!=='rec')saltaBloqueo(ctl,S.t-inp.pd);
}
function tirarse(p){          // plancha hacia la pelota si está cerca; si no, hacia donde apunta la palanca
  if(!p||p.aire||p.caido>0)return;const e=S.eq[0];
  let dx=Math.cos(p.cara),dy=Math.sin(p.cara),v=5.5;const n=hyp(inp.x,inp.y);if(n>.2){dx=inp.x/n;dy=inp.y/n}
  if(plan&&plan.p===p&&plan.e===e){const X=plan.x-p.x,Y=plan.y-p.y,d=hyp(X,Y);
    if(d<3.1&&(n<.2||(X*dx+Y*dy)/(d||1)>.2)){dx=X/(d||1);dy=Y/(d||1);v=Math.min(7.2,Math.max(0,d-.45)/clamp(plan.t-S.t,.12,.4))}plan.zam=true}
  p.esp=0;p.caido=.95;p.pose='plancha';p.pt=S.t;p.dvx=dx*v;p.dvy=dy*v;if(n>.2||v>.5)p.cara=Math.atan2(dy,dx);son('salto');
}
function saltaBloqueo(p,carga){ // más tiempo apretado = salto más alto
  const e=S.eq[0];if(!p||p.aire||p.caido>0||!delantero(e,p)||Math.abs(p.x)>1.5)return;
  saltar(p,lerp(.34,.7,clamp(carga/.28,0,1)),(e.s*.46-p.x)*1.5,0);p.pose='bloquea';p.pt=S.t;p.saltaA=1e9;
}
function control(){           // qué jugador maneja la persona
  const e=S.eq[0];if(!e.humano){ctl=null;return}
  if(plan&&plan.e===e){ctl=plan.p;return}
  if(ra.def!=='rec'&&plan&&plan.tipo==='ataque'){ctl=e.zon.filter(p=>e.blq&&e.blq.includes(p))[0]||ctl;return}
  if(ra.def==='rec'){       // la persona eligió cuidar el fondo
    if(ctl&&e.zon.includes(ctl)&&!delantero(e,ctl)&&ctl.rol!=='COL')return;
    ctl=e.zon.find(p=>p.rol==='LIB')||e.zon.find(p=>!delantero(e,p)&&p.rol!=='COL')||ctl;return}
  const d=e.zon.filter(p=>delantero(e,p)&&!p.aire);
  ctl=d.find(p=>p.rol==='CEN')||d[0]||ctl;
}

/* calidad 0..1 → destino del primer toque */
function recibir(p,cal,zam){
  const e=plan.e,manda=plan.tipo==='manda',v=hyp(b.vx,b.vy,b.vz);
  toca(e,p,'recibe');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.12};p.pose=zam?'plancha':'recibe';p.pt=S.t;p.est2.d++;
  spin0();son(v>12?'remate':'golpe',.6);
  if(manda){lanza(globo(b,{x:-e.s*rnd(5.5,8),y:rnd(-3,3)+gauss()*(1-cal),z:R},rnd(4,5)))}
  else if(cal<.14){           // se le va
    const a=Math.atan2(b.vy,b.vx)+gauss()*.9,d=rnd(3.5,7);lanza(globo(b,{x:b.x+Math.cos(a)*d,y:b.y+Math.sin(a)*d,z:.3},rnd(2.6,4.4)));voz(p,'¡Ay!');
  }else{
    const er=lerp(2.6,.15,clamp(cal,0,1)),m={x:e.s*Math.max(.35,1+gauss()*er*.55+(1-cal)*1.3),y:-e.s*(-.7)+gauss()*er,z:2.1};
    m.y=clamp(m.y,-5.5,5.5);if(cal<.3&&rnd()<.3)m.x=-e.s*rnd(.5,3);
    lanza(globo(b,m,lerp(3.4,4.9,clamp(cal+.15,0,1))));
  }
  trasToque();
}
function colocar(p,op,pr=1){
  const e=plan.e,h=plan.op[op],bajo=plan.bajo;
  if(!h){plan.tipo='manda';recibir(p,.5,false);return}
  toca(e,p,'pase');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.12};p.pose=bajo?'recibe':'coloca';p.pt=S.t;son('pase');
  const col=p.col*(bajo?.72:1),er=pr*lerp(1,.1,col)*(1+hyp(p.vx,p.vy)*.06),ch=h.alc+h.sal*.93,tr=!delantero(e,h);
  let lx,ly,ap;const me=lxy(e,b);
  if(op==='4'){lx=.95;ly=3.9;ap=ch+1.65}
  else if(op==='3'){lx=.85;ly=clamp(me.ly+1.3,-2.5,3);ap=ch+.32}
  else if(op==='2'){lx=tr?2.5:.95;ly=-3.7;ap=ch+1.4}
  else{lx=2.6;ly=.2;ap=ch+1.3}
  lx=Math.max(.45,lx+gauss()*er*.35);ly+=gauss()*er*.8;
  const q={x:e.s*lx,y:-e.s*ly,z:ch};
  spin0();lanza(globo(b,q,ap));
  pred=predecir(b);pred.t0=S.t;
  const c=pred.c.find(c=>c.vz<0&&c.z<=ch)||pred.c[0];
  plan={tipo:'ataque',e,p:h,op,t:S.t+c.t,x:c.x,y:c.y,z:ch,tj:S.t+c.t-tSube(h.sal)*.86,tras:tr};
  const el=lxy(e,c);h.fijo=false;h.ax=e.s*(el.lx+(tr?.95:.55));h.ay=c.y;
  if(tr)h.ax=e.s*Math.max(3.12,Math.abs(h.ax));
  plan.ruido=gauss()*lerp(.09,.02,hab(e));
  voz(h,op==='3'?'¡Rápida!':'¡Aquí!');
  // cobertura del remate y bloqueo contrario
  for(const q of e.zon)if(q!==h&&!q.aire){const bs=base(e,q);delantero(e,q)?ir(e,q,2.2,lerp(bs[1],el.ly,.6)):ir(e,q,lerp(bs[0],4,.5),lerp(bs[1],el.ly,.45))}
  armaBloqueo(otro(e));
  mira.x=-e.s*6.6;mira.y=clamp(-c.y*.5,-3,3);control();
}
function armaBloqueo(D){
  acomoda(D);const y=plan.y,h=hab(D);
  const f=D.zon.filter(p=>delantero(D,p)&&!p.aire).sort((a,c)=>Math.abs(a.y-y)-Math.abs(c.y-y)+(a.rol==='CEN'?-.4:0)-(c.rol==='CEN'?-.4:0));
  const doble=f.length>1&&(plan.op!=='3'||rnd()<.25);
  D.blq=f.slice(0,doble?2:1);
  D.blq.forEach((p,i)=>{
    const lado=i?(Math.sign(D.blq[1].y-D.blq[0].y)||1)*.72:0,er=gauss()*lerp(.5,.12,h);
    p.tx=D.s*.48;p.ty=clamp(y+lado+er,-4.2,4.2);
    p.esp=Math.max(p.esp,lerp(.3,.06,h));
    p.saltaA=plan.t-tSube(.6)*.72+gauss()*lerp(.13,.035,h)+(plan.tras?.1:0);
    p.noSalta=rnd()>lerp(.6,.95,h);
  });
  f.slice(D.blq.length).forEach(p=>ir(D,p,3.4,lxy(D,{x:0,y}).ly*.55));
}
function rematar(p,finta){
  const e=plan.e,o=otro(e),alto=clamp((p.z||0)/p.sal,0,1),parado=!p.aire,hu=e.humano;
  let q={x:mira.x,y:mira.y,z:R};
  if(!hu){                    // la máquina busca el hueco
    let mj=-9;for(let i=0;i<10;i++){const c={x:o.s*rnd(3.2,8.8),y:rnd(-4.35,4.35)};let d=9;o.zon.forEach(k=>{d=Math.min(d,hyp(k.x-c.x,k.y-c.y))});const v=d+rnd(5)*(1-hab(e));if(v>mj){mj=v;q={...c,z:R}}}
    finta=!parado&&rnd()<.1;
  }
  const cal=parado?0:hu&&!plan.dos&&!finta?alto*.93:alto;   // saltar y pegar por separado da más potencia
  toca(e,p,finta?'finta':'remate');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.1};p.pose='pega';p.pt=S.t;p.est2.i=(p.est2.i||0)+1;
  if(finta){const d={x:o.s*(hu?clamp(Math.abs(q.x)*.45,1.6,4):rnd(1.8,3.6)),y:clamp(b.y+(hu?clamp(q.y-b.y,-2.5,2.5):rnd(-2,2)),-4.2,4.2),z:R};lanza(globo(b,d,Math.max(b.z+.35,3.25)));son('pase')}
  else if(parado){lanza(globo(b,{x:q.x+gauss()*.8,y:q.y+gauss()*.8,z:R},rnd(3.3,3.9)));son('golpe')}
  else{
    const er=lerp(1.6,.42,cal)*lerp(1.35,.8,p.atk)*(hu?.9:lerp(1.7,.95,hab(e)));
    q.x+=gauss()*er*.8;q.y+=gauss()*er*.7;
    lanza(recto(b,q,lerp(12,hu&&plan.dos?26:24.5,cal*cal)*lerp(.88,1.06,p.atk),22,cal>.85?rnd(-.015,.12):rnd(-.15,.12)));
    son('remate');impacto(b,cal);
    if(cal>.9){if(hu)cartel('¡Perfecto!')}
    else if(hu)cartel(cal>.72?'Bien':S.t<plan.t-.03||p.vz<0?'Temprano':'Tarde');
  }
  // reacción de la defensa
  const D=otro(e);D.zon.forEach(k=>{if(!k.aire)k.esp=Math.max(k.esp,(reac(D)+(hu&&cal>.9&&!finta?.09:0))*rnd(.8,1.4))});
  trasToque();
}
function bloquea(){           // manos contra pelota, al cruzar la net
  const u=ra.ult;if(!u||!['remate','finta','manda','recibe'].includes(u.tipo)||ra.blqHecho===ra.golpes)return;
  const D=otro(u.e);if(b.x*D.s<-.42||b.x*D.s>.45||b.vx*D.s<=0)return;
  for(const p of D.zon){
    if(!p.aire||p.pose!=='bloquea'||Math.abs(p.x)>1.1)continue;
    const top=p.alc+.06+p.z,dy=b.y-p.y,an=.26+R;
    if(Math.abs(dy)>an||b.z>top+R||b.z<top-.95||b.z<NET-.1)continue;
    const bo=Math.abs(dy)/an,al=top-b.z;
    toca(D,p,'bloqueo');ra.blqHecho=ra.golpes;son('bloqueo');b.wx=b.wy=0;
    const vx=b.vx;
    if(al<.12){b.vx=vx*.28;b.vy=b.vy*.4+gauss();b.vz=rnd(3.6,5.6);voz(p,'¡Toque!')}
    else if(bo>.74){b.vx=vx*rnd(-.15,.35);b.vy=Math.sign(dy)*rnd(3,6);b.vz=rnd(.5,3)}
    else{b.x=D.s*-.12*1;b.vx=-vx*rnd(.12,.36);b.vy=b.vy*.3+dy*3;b.vz=-rnd(2,6);impacto(b,.9);onoma(b,'¡TOC!');u.e.zon.forEach(k=>{k.esp=Math.max(k.esp,rnd(.2,.55))})}
    b.t=0;D.zon.concat(u.e.zon).forEach(k=>{k.esp=Math.max(k.esp,.1)});
    trasToque();return;
  }
}

/* ---------- Fin de jugada, rotación y sets ---------- */
function punto(gana,texto){
  if(ra.fase!=='juego')return;
  ra.fase='muerta';ra.tf=S.t;plan=null;
  const per=otro(gana),of=ra.blq&&ra.blq.e===gana?ra.blq:ra.ofe;let sub='';
  if(of&&of.e===gana){
    const dir=ra.toq[per.i]<=1;
    if(of.tipo==='saque'&&dir){texto='¡As de saque!';of.p.est2.a++;sub=of.p.n}
    else if(of.tipo==='bloqueo'&&dir){texto='¡Bloqueo!';of.p.est2.b++;sub=of.p.n}
    else if((of.tipo==='remate'||of.tipo==='finta')&&dir){if(ra.ult.tipo==='bloqueo')texto=Math.abs(b.y)>W+R||Math.abs(b.x)>L+R?'¡Bloqueo y fuera!':'¡Punto de remate!';else texto=of.tipo==='finta'?'¡Finta!':'¡Punto de remate!';of.p.est2.r++;sub=of.p.n}
  }
  ra.txt=texto;gana.pts++;S.hist.push({g:gana.i,s:S.saca,txt:texto,n:ra.golpes});
  gana.zon.forEach(p=>{p.fes=S.t+rnd(.25);p.pose='festeja';p.pt=S.t});per.zon.forEach(p=>{p.pose='triste';p.pt=S.t});
  aviso(texto,sub);son('pito');son(gana.i===0?'publico':'publico2');if(gana.humano)confeti();
  ra.gana=gana;
  const m=meta();ra.finSet=gana.pts>=m&&gana.pts-per.pts>=2;hudMarca();
}
function siguiente(){
  const g=ra.gana,p=otro(g);
  if(ra.finSet){
    g.sets++;S.parciales=(S.parciales||[]);S.parciales.push([S.eq[0].pts,S.eq[1].pts]);
    if(g.sets>=(S.largo===2?2:1)){S.fin=true;if(S.modo==='demo'){S.parciales=[];nuevo(true)}else final(g);return}
    S.set++;S.eq.forEach(e=>{e.pts=0;e.orden=[0,1,2,3,4,5]});S.saca0=1-S.saca0;S.saca=S.saca0;
    formar();aviso('Set '+S.set,'Gana el set '+g.nom);return;
  }
  if(S.saca!==g.i){           // recupera el saque: rota en sentido del reloj (zona 2 → 1)
    S.saca=g.i;g.orden.push(g.orden.shift());
    formar();if(g.humano){const r=$('rota');r.classList.remove('gira');void r.offsetWidth;r.classList.add('gira')}
  }else formar();
  aviso('');
}

/* ---------- Simulación ---------- */
function tick(dt){
  S.t+=dt;const j=ra.fase;
  if(b.en){const p=b.en,c=Math.cos(p.cara),s=Math.sin(p.cara);b.x=p.x+c*.32;b.y=p.y+s*.32;b.z=1.12;b.vx=b.vy=b.vz=0}
  if(j==='pre'){
    const e=S.eq[S.saca],lis=S.eq.every(q=>q.zon.every(p=>hyp(p.tx-p.x,p.ty-p.y)<.25));
    if((lis&&S.t-ra.t0>.7)||S.t-ra.t0>3.2){ra.fase='saque';ra.ts=S.t;ra.carga=null;son('pito')}
  }else if(j==='saque'){
    const e=S.eq[S.saca],T=S.t-ra.ts;
    if(!e.humano){if(T>1.1){const h=hab(e);mira.x=-e.s*rnd(4.5,8);mira.y=rnd(-3.4,3.4);const p=ra.saq;const u=rnd();sacar(p.saq>.68&&u<.62?'salto':u<.85?'flota':'normal',clamp(.855+gauss()*lerp(.17,.1,h),.3,1))}}
    else{
      if(!ra.carga){const k=['a','c','d'].find(k=>inp[k]);if(k)ra.carga={k,t:S.t}}
      if(ra.carga){
        const u=(S.t-ra.carga.t)/1.15%2;ra.carga.f=u<1?u:2-u;
        if(!inp[ra.carga.k])sacar({a:'normal',c:'flota',d:'salto'}[ra.carga.k],Math.max(.12,ra.carga.f));
      }else if(T>8){ra.fase='juego';ra.ult={e,p:ra.saq,tipo:'saque'};punto(otro(e),'8 segundos: saque perdido')}
    }
  }else if(j==='lanza'){
    const p=ra.saq;
    if(ra.tj&&S.t>=ra.tj&&!p.aire){const t=ra.tc-S.t;saltar(p,p.sal,(ra.con.x+S.eq[S.saca].s*.3-p.x)/t,0);p.pose='carga'}
    if(!ra.tj&&ra.tc-S.t<.3)p.pose='carga';
    paso(b,dt/2);paso(b,dt/2);
    if(S.t>=ra.tc){b.x=ra.con.x;b.y=ra.con.y;b.z=ra.con.z;golpeSaque()}
  }else{
    for(let i=0;i<2;i++){
      const x0=b.x,ev=paso(b,dt/2);
      if(ev==='net'||ev==='cinta'){onda.y=b.y;onda.z=b.z;onda.a=Math.min(.45,b.golpe*.03)*Math.sign(b.x)*-1;onda.t=S.t;son('net',clamp(b.golpe/10,.2,1))}
      if(j==='juego'){
        const u=ra.ult.e;
        if(ev==='antena'){punto(otro(u),'Tocó la antena');break}
        if(x0*b.x<0){
          if(b.z<NB){punto(otro(u),'Por debajo de la net');break}
          if(Math.abs(b.y)>W){punto(otro(u),'Por fuera de la antena');break}
        }
        if(ev==='piso'){cae();break}
      }else if(ev==='piso'&&Math.abs(b.vz)>1)son('bote',clamp(b.vz/6,0,1));
    }
    if(ra.fase==='juego'){bloquea();if(plan)ejecuta(dt)}
  }
  if(ra.fase==='muerta'&&S.t-ra.tf>(ra.finSet?3:2.1))siguiente();
  if(S.fin)return;
  S.eq.forEach(e=>e.j.forEach(p=>mueve(e,p,dt)));
}
function cae(){
  const dentro=Math.abs(b.x)<=L+R&&Math.abs(b.y)<=W+R,u=ra.ult;son('bote');marcaPiso(b.x,b.y,dentro);
  if(dentro){
    const d=S.eq[b.x<0?0:1],g=otro(d);
    punto(g,u.e===d?(u.tipo==='saque'?'Saque a la net':ra.toq[d.i]>=3?'No pasó en tres toques':u.tipo==='remate'?'Remate a la net':'Se cayó'):'¡Al piso!');
  }else punto(otro(u.e),u.tipo==='saque'?'Saque fuera':u.tipo==='remate'||u.tipo==='finta'?'Remate fuera':'Fuera');
}
function ejecuta(dt){
  const p=plan.p,e=plan.e,hu=e.humano,d=hyp(b.x-p.x,b.y-p.y),falta=plan.t-S.t;
  if(plan.tipo==='recibe'||plan.tipo==='manda'){
    const libreMano=!hu||(S.dif===0&&!plan.fuera)||plan.zam,pul=hu&&S.t-inp.pa<.5&&inp.pa>ra.ult.p.tg;
    if(pul&&plan.pul===undefined)plan.pul=plan.t-inp.pa;
    const quiere=libreMano||pul;
    if(!p.caido&&!p.aire&&!(p.esp>0)&&falta<.27&&falta>-.05&&quiere&&(!hu||S.dif===0)){
      const dd=hyp(plan.x-p.x,plan.y-p.y);
      if(dd-.62>p.vel*Math.max(falta,0)&&dd<1.9){const v=Math.min(6.5,Math.max(0,dd-.5)/Math.max(falta,.1));p.plan=1;p.caido=.95;p.pose='plancha';p.pt=S.t;p.dvx=(plan.x-p.x)/dd*v;p.dvy=(plan.y-p.y)/dd*v;p.cara=Math.atan2(plan.y-p.y,plan.x-p.x);plan.zam=true;son('salto')}
    }
    if(falta<=.005&&b.z<=plan.z+.06&&d<(plan.zam?.85:.7)&&quiere){
      const v=hyp(b.vx,b.vy,b.vz);let cal=p.def+gauss()*.13-Math.max(0,v-8)*.05-(plan.zam?.2:0)-Math.max(0,d-.4)*.3;
      if(ra.ult.tipo==='saque'&&ra.tipo==='flota')cal-=.1;
      if(hu){
        const k=plan.pul;let m;
        if(k===undefined)cal-=plan.zam?-.12:.12;else if(plan.tarde){m='Tarde';cal-=.06}else if(k<.15){cal+=.32;m='¡Perfecto!'}else if(k<.32){cal+=.14;m='Bien'}else{cal-=.08;m='Temprano'}
        if(m)cartel(m);
      }else cal+=(hab(e)-.6)*.35;
      recibir(p,cal,plan.zam);return;
    }
    if(falta<-.07){replan();return}
  }else if(plan.tipo==='pase'){
    if(hu){
      if(plan.arma){const {x,y}=inp;if(hyp(x,y)>.5){const o=Math.abs(y)>=Math.abs(x)?(y>0?'4':'2'):(x>0?'3':'6');if(plan.op[o])plan.eleg=o}}
      else if(!inp.x&&!inp.y)plan.arma=true;
      if(inp.pb>ra.ult.p.tg&&plan.pul===undefined)plan.pul=plan.t-inp.pb;
      if(inp.pd>ra.ult.p.tg&&!plan.seg){plan.seg=true;if(!puedeSegunda()){cartel(p.rol==='COL'&&!delantero(e,p)?'Colocador zaguero: no ataca':'Muy lejos de la net')}}
    }
    if(falta<=.005&&b.z<=plan.z+.06&&d<.8){
      if(hu?plan.seg&&puedeSegunda():puedeSegunda()&&rnd()<.05){toca(e,p,'finta');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.1};p.pose='coloca';p.pt=S.t;spin0();lanza(globo(b,{x:-e.s*rnd(1.8,3.4),y:clamp(b.y+rnd(-2.5,2.5),-4,4),z:R},Math.max(b.z+.5,2.95)));son('pase');voz(p,'¡Segunda!');trasToque();return}
      let o=plan.eleg;
      if(!hu){const w={4:3,3:3.2,2:2.6,6:1.4},k=Object.keys(plan.op);let r=rnd(k.reduce((a,c)=>a+w[c],0));o=k.find(c=>(r-=w[c])<=0)||k[0]}
      let pr=1;if(hu){const k=plan.pul;if(k===undefined)pr=1.7;else if(k<.16){pr=.35;cartel('¡Perfecto!')}else if(k<.36){pr=.8;cartel('Bien')}else{pr=1.4;cartel('Temprano')}}
      colocar(p,o,pr);return;
    }
    if(falta<-.07){replan();return}
  }else if(plan.tipo==='ataque'){
    if(!p.aire&&!plan.salto){
      let ya=!hu&&S.t>=plan.tj+plan.ruido;
      if(hu){const pr=Math.max(inp.pb,inp.pc,inp.pd);if(pr>ra.ult.p.tg&&S.t-pr<.12&&falta<.85&&hyp(p.x-p.ax,p.y-p.ay)<2.2){ya=true;plan.pegar=pr!==inp.pc;plan.finta=pr===inp.pb;plan.dos=!plan.pegar;plan.tb=S.t}}
      if(ya){const T=Math.max(.25,falta);plan.salto=true;saltar(p,p.sal,clamp((plan.x+e.s*.32-p.x)/T,-4,4),clamp((plan.y+e.s*.0-p.y)/T,-3,3));p.pose='carga';p.pt=S.t}
    }else if(hu&&plan.salto){const pr=Math.max(inp.pb,inp.pd);if(pr>plan.tb&&S.t-pr<.22&&b.z<p.alc+p.z+.4){plan.pegar=true;plan.finta=inp.pb>inp.pd}}
    if(b.vz<0&&b.z<=p.alc+p.z+.04&&d<1.05&&(plan.salto||b.z<=p.alc)&&(!hu||!plan.salto||plan.pegar)){rematar(p,plan.finta);return}
    if(falta<-.45&&b.z<1.9){plan.tipo='manda';replan();return}
  }
}
const puedeSegunda=()=>{const {e,p}=plan;return !plan.bajo&&delantero(e,p)&&p.rol!=='LIB'&&Math.abs(plan.x)<2.2};
function replan(){const e=plan.e,m=ra.toq[e.i]===1?buscaPase(e):buscaRecibidor(e);
  if(!m||m.c.t+pred.t0<S.t){plan=null;return}
  const v=plan;plan={tipo:ra.toq[e.i]===0?'recibe':ra.toq[e.i]===1?'pase':'manda',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<1.7,pul:v.pul,zam:v.p===m.p&&v.zam,arma:v.arma,tarde:true};
  if(plan.tipo==='pase'){plan.op=opciones(e,plan);plan.eleg=plan.op[v.eleg]?v.eleg:Object.keys(plan.op)[0]}
  control()}

function mueve(e,p,dt){
  p.esp=Math.max(0,p.esp-dt);
  if(p.aire){
    p.vz-=G*dt;p.z+=p.vz*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.x*e.s<.3&&ra.fase!=='pre')p.x=e.s*.3;
    if(p.z<=0){p.z=0;p.aire=false;p.vx=p.vy=0;p.esp=Math.max(p.esp,.14);if(p.pose==='bloquea'||p.pose==='carga')p.pose='listo';if(plan&&ra.fase==='juego'&&plan.e!==e&&!(e.blq&&plan.tipo==='ataque'))ir(e,p,...base(e,p))}
    return;
  }
  if(p.caido>0){p.caido-=dt;const k=Math.max(0,p.caido-.55)/.4;p.x+=(p.dvx||0)*(k>0?1:0)*dt;p.y+=(p.dvy||0)*(k>0?1:0)*dt;if(p.x*e.s<.3)p.x=e.s*.3;p.vx=p.vy=0;if(p.caido<=0){p.caido=0;p.pose='listo'}return}
  let tx=p.tx,ty=p.ty,vm=p.vel;const mio=p===ctl&&e.humano,act=plan&&plan.p===p&&plan.e===e;
  if(ra.fase==='juego'){
    if(act){
      if(plan.tipo==='ataque'){
        const dd=hyp(p.ax-p.x,p.ay-p.y),q=plan.tj-S.t;
        if(dd/p.vel+.12>=q||q<.1){tx=p.ax;ty=p.ay;vm=p.vel*1.1}
      }else{
        const at=plan.tipo==='pase'?.18:.42;       // se para un poco detrás de la pelota
        tx=plan.x+e.s*at*(plan.tipo==='pase'?.6:.8);ty=plan.y;
      }
    }
    if(e.blq&&plan&&plan.tipo==='ataque'&&plan.e!==e&&e.blq.includes(p)){
      let sal=false;
      if(mio)sal=S.dif===0&&!inp.d&&S.t>=p.saltaA+.08;
      else sal=!p.noSalta&&S.t>=p.saltaA;
      if(sal&&Math.abs(p.x)<1.3){saltar(p,.6,(e.s*.46-p.x)*1.5,0);p.pose='bloquea';p.pt=S.t;p.saltaA=1e9;return}
    }
  }
  if(ra.fase==='muerta'){tx=p.x;ty=p.y}
  if(ra.fase==='saque'&&p===ra.saq&&e.humano){}
  let vx=0,vy=0;const pal=hyp(inp.x,inp.y);
  const mueveMano=mio&&ra.fase==='juego'&&!(act&&(plan.tipo==='ataque'||plan.tipo==='pase'));
  if(mueveMano&&pal>.2){
    vx=inp.x*p.vel*1.08;vy=inp.y*p.vel*1.08;p.mx=S.t;
    if(!act){if(delantero(e,p)){vx=(e.s*.6-p.x)*4;if(inp.d)vy*=.65}else p.tx=p.x;p.ty=p.y}  // en la net solo se desplaza de lado
  }else if(!(p.esp>0)){
    if(mueveMano&&act){const a=DIF[S.dif].asis;if(!a||plan.fuera||plan.zam)vm=0;else vm*=a}
    const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);
    if(d>.04){const v=Math.min(vm,d*9);vx=dx/d*v;vy=dy/d*v}
    if(ra.fase==='pre'){vx*=.8;vy*=.8}
  }
  const ac=Math.min(1,dt*16);p.vx+=(vx-p.vx)*ac;p.vy+=(vy-p.vy)*ac;
  p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x*e.s<.3)p.x=e.s*.3;
  // orientación
  const v=hyp(p.vx,p.vy);let c=Math.atan2(b.y-p.y,b.x-p.x);
  if(ra.fase==='saque'||ra.fase==='lanza'||(act&&plan.tipo==='ataque')||(e.blq&&e.blq.includes(p)&&Math.abs(p.x)<1.2))c=e.s<0?0:Math.PI;
  else if(v>2.6&&!act)c=Math.atan2(p.vy,p.vx);
  if(act&&plan.tipo==='pase')c=e.s<0?1.1:-2.04;
  let df=((c-p.cara+Math.PI*3)%(Math.PI*2))-Math.PI;p.cara+=df*Math.min(1,dt*10);
  p.fase+=v*dt*2.6;
  if(['recibe','coloca','pega'].includes(p.pose)&&S.t-p.pt>.35)p.pose='listo';
  if(act&&ra.fase==='juego'){const f=plan.t-S.t;if((plan.tipo==='recibe'||plan.tipo==='manda')&&f<.3)p.pose='recibe',p.pt=S.t;if(plan.tipo==='pase'&&f<.35)p.pose=plan.bajo?'recibe':'coloca',p.pt=S.t}
}

/* ---------- Cámara ---------- */
const cv=$('c'),g=cv.getContext('2d');let VW=0,VH=0,DPR=1,cam=null,fondo=null,camModo='auto';
function camara(){
  VW=innerWidth;VH=innerHeight;DPR=Math.min(pref.ligero?1.25:2,devicePixelRatio||1,Math.max(1,Math.sqrt((document.body.classList.contains('tactil')?1e6:1.8e6)/(VW*VH))));cv.width=VW*DPR;cv.height=VH*DPR;
  const ret=VH>VW*1.05,ver=camModo!=='lado';
  if(ver){encuadres(ret);return}
  const C=ver?(ret?[-19,0,11]:[-15.2,0,8.3]):[-3.6,-17.5,8.2],A=ver?[0,0,.4]:[.1,0,1];
  let f=[A[0]-C[0],A[1]-C[1],A[2]-C[2]];const n=hyp(...f);f=f.map(v=>v/n);
  const rn=hyp(f[0],f[1]),r=[f[1]/rn,-f[0]/rn,0],u=[r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];
  cam={C,f,r,u,F:1,cx:0,cy:0,ver,ret};
  // encaja la cancha en el espacio libre de la pantalla
  let a=[1e9,1e9,-1e9,-1e9];const my=ver?4.6:5.2;
  for(const x of ver?[-9.9,9.2]:[-10.6,10.6])for(const y of[-my,my])for(const z of[0]){const q=P(x,y,z);a=[Math.min(a[0],q.x),Math.min(a[1],q.y),Math.max(a[2],q.x),Math.max(a[3],q.y)]}
  {const q=P(0,0,ver?(ret?5.2:3.6):5);a[1]=Math.min(a[1],q.y)}
  const tac=document.body.classList.contains('tactil'),fuera=S.modo==='demo';
  const an=tac&&!ret&&!fuera&&VH<520,x0=an?VW*(ver?.13:.12):6,x1=an?VW*(ver?.84:.92):VW-6,y0=ver&&!ret?(VH<480?12:36):VH<480?46:ret?64:70,y1=VH-(fuera?(ret?VH*.42:20):ret?(tac?205:80):tac&&VH>520?90:VH<480?6:64);
  const F=Math.min((x1-x0)/(a[2]-a[0]),(y1-y0)/(a[3]-a[1]));
  cam.F=F;cam.cx=(x0+x1)/2-F*(a[0]+a[2])/2;cam.cy=lerp(y0-F*a[1],y1-F*a[3],ver?.5:.75);
  pintaFondo();
}
/* Cámara automática: siempre detrás de tu equipo y sin girar, pero avanza, retrocede y se inclina.
   Cada encuadre dice qué tramo de la cancha (x) tiene que caber en la pantalla y con qué inclinación. */
const ENC={todo:[-9.9,9.3,43],mio:[-9,1.6,36],ataque:[-3.4,9.2,41],rival:[-2.2,9.3,38],muro:[-3,8,34]};
let enc={},cs=null,muro=null;
function encuadres(ret){
  const tc=tac(),men=S.modo==='demo',F=ret?VH*.95:Math.max(VW*.95,VH*1.7);
  const y0=ret?70:VH<480?16:40,y1=VH-(ret?(men?VH*.42:tc?215:80):VH<480?10:70),x0=ret?4:tc?VW*.05:8,x1=ret?VW-4:tc?VW*.9:VW-8;
  for(const n in ENC){
    const [a,z,gr]=ENC[n],th=gr*Math.PI/180,m=(a+z)/2;let lo=4,hi=90,caja;
    const mide=d=>{cam=arma({x:m-d*Math.cos(th),y:0,z:d*Math.sin(th),th,cx:0,cy:0},F,ret);let q=[1e9,1e9,-1e9,-1e9];
      for(const x of[a,z])for(const y of[-4.7,4.7])for(const h of[0,x>5?1.9:0]){const s=P(x,y,h);q=[Math.min(q[0],s.x),Math.min(q[1],s.y),Math.max(q[2],s.x),Math.max(q[3],s.y)]}
      const s=P(0,0,3.3);q[1]=Math.min(q[1],s.y);return q};
    for(let i=0;i<26;i++){const d=(lo+hi)/2;caja=mide(d);if(caja[2]-caja[0]>x1-x0||caja[3]-caja[1]>y1-y0)lo=d;else hi=d}
    caja=mide(hi);enc[n]={x:m-hi*Math.cos(th),y:0,z:hi*Math.sin(th),th,cx:(x0+x1)/2,cy:(y0+y1)/2-(caja[1]+caja[3])/2};
  }
  cs={...enc.todo,F,ret,alto:0};cam=arma(cs,F,ret);
}
function arma(c,F,ret){const a=Math.cos(c.th),b_=Math.sin(c.th);return{C:[c.x,c.y,c.z],f:[a,0,-b_],r:[0,-1,0],u:[b_,0,a],F,cx:c.cx,cy:c.cy,ver:true,ret}}
function encuadre(){
  if(S.modo!=='juego'||camModo==='fija'||!ra)return'todo';
  if(ra.fase==='muerta')return cs.n||'todo';
  if(ra.fase!=='juego')return'todo';
  const u=ra.ult;
  if(!plan)return b.vx>0?'rival':'mio';
  if(plan.e.i===0)return plan.tipo==='ataque'?'ataque':'mio';      // tu recepción y tu pase de cerca; al rematar, el campo contrario
  if(ra.def==='rec')return'todo';                                 // cuidas el fondo: se ven los dos campos
  return plan.tipo==='ataque'?'muro':'rival';                      // ataca el rival: tu bloqueo y su lado
}
function mueveCam(dt){
  if(!cam.ver)return;
  const n=encuadre(),t=enc[n],prisa=n==='mio'&&ra.ult&&ra.ult.e.i===1?6.5:3.6,k=quieto?1:1-Math.exp(-dt*prisa);
  cs.n=n;for(const v of['x','z','th','cx','cy'])cs[v]+=(t[v]-cs[v])*k;
  const vivo=S.modo==='juego'&&camModo==='auto'&&ra.fase!=='pre'&&ra.fase!=='saque';
  cs.y+=((vivo?clamp(b.y*.22,-1,1):0)-cs.y)*k;
  cam=arma(cs,cs.F,cs.ret);
  // si la pelota se va por arriba, la cámara levanta la vista
  const y=P(b.x,b.y,b.z).y,q=vivo?clamp(26-y,0,VH*.2):0;
  cs.alto+=(q-cs.alto)*(1-Math.exp(-dt*5));cam.cy+=cs.alto;
}
function pintaMuro(){          // gradas en una imagen: se dibuja por franjas para respetar la perspectiva
  const E=36,AN=26,AL=7;muro=document.createElement('canvas');muro.width=AN*2*E;muro.height=AL*E;const c=muro.getContext('2d');
  let sem=7;const rr=()=>(sem=(sem*16807)%2147483647)/2147483647,Y=v=>(AL-v)*E;
  for(let f=6;f>=0;f--){const h0=1+f*.95;c.fillStyle=f%2?'#15616a':'#1a6d76';c.fillRect(0,Y(h0+.95),muro.width,.95*E+1);
    for(let a=rr();a<AN*2;a+=.62+rr()*.35){if(rr()<.13)continue;const x=a*E,y=Y(h0+.42);
      c.fillStyle=['#2f7d84','#3a8a90','#256f77','#46969b'][rr()*4|0];c.beginPath();c.roundRect(x-.23*E,y-.1*E,.46*E,.6*E,.15*E);c.fill();
      c.fillStyle=['#8fb3ae','#7ba19d','#5f8784'][rr()*3|0];c.beginPath();c.arc(x,y-.24*E,.16*E,0,7);c.fill()}}
  c.fillStyle='#e8efe9';c.fillRect(0,Y(1.05),muro.width,1.05*E);c.fillStyle='#7fa6a6';c.font="400 23px 'Dela Gothic One',Impact,sans-serif";c.textAlign='center';c.textBaseline='middle';
  for(let i=-4;i<5;i++)c.fillText(['TOCOROROS','REMATE 6x6','CAIMANES'][(i+7)%3],(AN+i*5.6)*E,Y(.5));
}
function pintaVivo(){
  if(!muro)pintaMuro();const D=14.5,E=36,AN=26,p0=P(D,0,0);
  g.fillStyle='#d9b483';g.fillRect(-12,-12,VW+24,VH+24);
  if(p0.y>-12){g.fillStyle='#125059';g.fillRect(-12,-12,VW+24,p0.y+12);
    for(let v=0;v<7;v+=.5){const a=P(D,0,v),c=P(D,0,v+.5);if(a.y<-12)break;g.drawImage(muro,0,(7-v-.5)*E,AN*2*E,.5*E,a.x-AN*a.k,c.y,AN*2*a.k,a.y-c.y+1)}}
  const mn=cam.C[0]+(1.2-cam.C[2]*-cam.f[2])/cam.f[0],q=(a,z,w,col)=>{a=Math.max(a,mn);if(z>a)poli(g,[[a,-w,0],[z,-w,0],[z,w,0],[a,w,0]],col)};
  q(-12,12,7.4,'#2d7f84');q(-L,L,W,'#e58a5a');q(-3,3,W,'#dc7b4b');
  for(const x of[-L,-3,0,3,L])if(x>mn+.1)cinta(g,x,-W,x,W);for(const y of[-W,W])cinta(g,Math.max(-L,mn),y,L,y);
}
function P(x,y,z){const c=cam,dx=x-c.C[0],dy=y-c.C[1],dz=z-c.C[2],d=Math.max(.5,dx*c.f[0]+dy*c.f[1]+dz*c.f[2]),k=c.F/d;
  return{x:c.cx+k*(dx*c.r[0]+dy*c.r[1]),y:c.cy-k*(dx*c.u[0]+dy*c.u[1]+dz*c.u[2]),k,d}}
function poli(c,pts,fill,st,w){c.beginPath();pts.forEach((q,i)=>{const s=P(...q);i?c.lineTo(s.x,s.y):c.moveTo(s.x,s.y)});c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=w;c.stroke()}}
function cinta(c,x0,y0,x1,y1,col='#fff'){const e=.035;x0===x1?poli(c,[[x0-e,y0,0],[x0+e,y0,0],[x0+e,y1,0],[x0-e,y1,0]],col):poli(c,[[x0,y0-e,0],[x1,y0-e,0],[x1,y0+e,0],[x0,y0+e,0]],col)}
function pintaFondo(){
  fondo=fondo||document.createElement('canvas');fondo.width=cv.width;fondo.height=cv.height;const c=fondo.getContext('2d');c.scale(DPR,DPR);
  let sem=7;const r=()=>(sem=(sem*16807)%2147483647)/2147483647;
  const v=cam.ver,D=v?14.5:9,w=(a,h,d=0)=>v?[D+d,-a,h]:[a,D+d,h],AN=34;
  const gr=c.createLinearGradient(0,0,0,VH*.6);gr.addColorStop(0,'#0f4c55');gr.addColorStop(1,'#2b8a8c');c.fillStyle=gr;c.fillRect(0,0,VW,VH);
  // ventanales
  for(let a=-AN;a<AN;a+=4){poli(c,[w(a+.3,7.2,6),w(a+3.6,7.2,6),w(a+3.6,12,6),w(a+.3,12,6)],'#649a9e');poli(c,[w(a+.3,7.2,6),w(a+2,7.2,6),w(a+3.6,12,6),w(a+1.9,12,6)],'#6fa3a6')}
  // piso
  poli(c,v?[[-19.4,-30,0],[-19.4,30,0],[D,30,0],[D,-30,0]]:[[-34,-16,0],[34,-16,0],[34,D,0],[-34,D,0]],'#d9b483');
  for(let i=-34;i<34;i+=1){if(i%2||1)continue;v?poli(c,[[Math.max(-19.4,i),-30,0],[Math.max(-19.4,i),30,0],[Math.min(D,Math.max(-19.4,i+1)),30,0],[Math.min(D,Math.max(-19.4,i+1)),-30,0]],'#e3aa5e'):poli(c,[[i,-16,0],[i+1,-16,0],[i+1,D,0],[i,D,0]],'#e3aa5e')}
  // gradas con público
  const cols=['#2f7d84','#3a8a90','#256f77','#46969b'];
  for(let f=5;f>=0;f--){
    const h=1.2+f*.95,d=.2+f*.95;
    poli(c,[w(-AN,h-.95,d),w(AN,h-.95,d),w(AN,h,d),w(-AN,h,d)],f%2?'#15616a':'#1a6d76');
    poli(c,[w(-AN,h,d),w(AN,h,d),w(AN,h,d+.95),w(-AN,h,d+.95)],'#0d464e');
    if(f<5)for(let a=-AN+r();a<AN;a+=.62+r()*.35){if(r()<.13)continue;
      const q=P(...w(a,h+.55,d+.5)),k=q.k;if(q.x<-20||q.x>VW+20)continue;
      c.fillStyle=cols[r()*4|0];c.beginPath();c.roundRect(q.x-k*.24,q.y-k*.12,k*.48,k*.72,k*.16);c.fill();
      c.fillStyle=['#8fb3ae','#7ba19d','#5f8784'][r()*3|0];c.beginPath();c.arc(q.x,q.y-k*.27,k*.17,0,7);c.fill();
      c.fillStyle='#1c5058';c.beginPath();c.arc(q.x,q.y-k*.31,k*.18,Math.PI,0);c.fill();
    }
  }
  // vallas con letreros
  poli(c,[w(-AN,0),w(AN,0),w(AN,1.05),w(-AN,1.05)],'#e8efe9');
  const let_=(a,t,col)=>{const p=P(...w(a,.5)),q=P(...w(a+1,.5));c.save();c.transform(q.x-p.x,q.y-p.y,0,p.k,p.x,p.y);c.scale(.01,.01);c.font="400 62px 'Dela Gothic One',Impact,sans-serif";c.fillStyle=col;c.textAlign='center';c.textBaseline='middle';c.fillText(t,0,4);c.restore()};
  [['TOCOROROS','#7fa6a6'],['REMATE 6x6','#7fa6a6'],['CAIMANES','#7fa6a6']].forEach(([t,q],i)=>{const e=v?5.6:7.4;let_((i-1)*e,t,q);for(const s of[-3,3])let_((i-1)*e+s*e,t,q)});
  // cancha
  poli(c,[[-12,-7.4,0],[12,-7.4,0],[12,7.4,0],[-12,7.4,0]],'#2d7f84');
  poli(c,[[-L,-W,0],[L,-W,0],[L,W,0],[-L,W,0]],'#e58a5a');
  poli(c,[[-3,-W,0],[3,-W,0],[3,W,0],[-3,W,0]],'#dc7b4b');
  // reflejo de los ventanales
  c.globalAlpha=.05;for(let i=-2;i<3;i++)poli(c,v?[[8.5,i*3-1,0],[8.5,i*3+.6,0],[-2,i*3.6+1.2,0],[-2,i*3.6-1.2,0]]:[[i*4-1,4.4,0],[i*4+.8,4.4,0],[i*4-1.2,-4,0],[i*4-3.6,-4,0]],'#fff');c.globalAlpha=1;
  for(const x of[-L,-3,0,3,L])cinta(c,x,-W,x,W);for(const y of[-W,W])cinta(c,-L,y,L,y);
}

/* ---------- Dibujo de los jugadores ---------- */
// posturas en [adelante, derecha, arriba] para 1.85 m
const POSE={
 listo:{h:[-.12,0,.84],c:[.1,0,1.32],i:[.42,-.24,.98],d:[.42,.24,.98]},
 corre:{h:[0,0,.92],c:[.12,0,1.42],i:[.2,-.26,1.1],d:[.2,.26,1.1]},
 recibe:{h:[-.22,0,.68],c:[.12,0,1.14],i:[.62,-.04,.72],d:[.62,.04,.72]},
 coloca:{h:[0,0,.93],c:[.02,0,1.46],i:[.16,-.12,2.05],d:[.16,.12,2.05]},
 alza:{h:[0,0,.95],c:[-.02,0,1.45],i:[.35,-.1,1.95],d:[-.2,.28,1.2]},
 carga:{h:[.05,0,.98],c:[-.1,0,1.5],i:[.3,-.2,2.05],d:[-.35,.3,1.85]},
 agacha:{h:[-.2,0,.64],c:[.08,0,1.12],i:[.3,-.24,1.2],d:[.3,.24,1.2]},
 pega:{h:[-.08,0,.98],c:[.1,0,1.5],i:[.1,-.32,1.1],d:[.5,.05,1.75]},
 bloquea:{h:[0,0,.98],c:[.02,0,1.52],i:[.16,-.2,2.36],d:[.16,.2,2.36]},
 plancha:{h:[-.35,0,.24],c:[.2,0,.3],i:[.78,-.08,.1],d:[.78,.08,.1]},
 festeja:{h:[0,0,.95],c:[0,0,1.46],i:[.1,-.4,2.02],d:[.1,.4,2.02]},
 triste:{h:[-.08,0,.86],c:[.18,0,1.28],i:[.3,-.2,.72],d:[.3,.2,.72]}};
function codo(a,q,l,hint){const d=[q[0]-a[0],q[1]-a[1],q[2]-a[2]];let n=hyp(...d)||.01;if(n>2*l){const k=2*l*.995/n;q=[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k];n=2*l*.995}
  const u=d.map(v=>v/(hyp(...d)||1)),h=Math.sqrt(Math.max(0,l*l-n*n/4)),dt=hint[0]*u[0]+hint[1]*u[1]+hint[2]*u[2];let p=hint.map((v,i)=>v-dt*u[i]);const pn=hyp(...p)||1;
  return[[a[0]+u[0]*n/2+p[0]/pn*h,a[1]+u[1]*n/2+p[1]/pn*h,a[2]+u[2]*n/2+p[2]/pn*h],q]}
const TIN='#1a1420',osc={};
const som2=c=>osc[c]||(osc[c]='#'+[1,3,5].map(i=>(parseInt(c.slice(i,i+2),16)*.62|0).toString(16).padStart(2,'0')).join(''));
// Ojo: nunca poner en `font` un tamaño que cambie en cada cuadro. Safari guarda cada tamaño y se queda sin memoria.
const nums={};
function numero(n,col){const k=n+col;if(nums[k])return nums[k];const q=nums[k]=document.createElement('canvas');q.width=q.height=96;const c=q.getContext('2d');c.font="800 48px 'M PLUS Rounded 1c',sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(n,48,50);return q}
function jugador(e,p,dt){
  if(P(p.x,p.y,1).d<1.6){p.cz=null;return}   // quedó detrás de la cámara
  const v=hyp(p.vx,p.vy);let nm=p.pose;if(p===ctl&&inp.d&&!p.aire&&!(p.caido>0)&&ra.def!=='rec'&&rivalTiene())nm='agacha';if(nm==='listo'&&v>1.6)nm='corre';
  const T=POSE[nm]||POSE.listo,o={h:[...T.h],c:[...T.c],i:[...T.i],d:[...T.d],pi:[0,-.17,0],pd:[0,.17,0]};
  if(nm==='listo'){o.pi=[.08,-.26,0];o.pd=[-.02,.26,0];const y=Math.sin(S.t*3+p.i)*.012;o.c[2]+=y;o.i[2]+=y;o.d[2]+=y;if(v>.3){o.pi[2]=Math.max(0,Math.sin(p.fase*2))*.12;o.pd[2]=Math.max(0,-Math.sin(p.fase*2))*.12}
    if(ra.fase==='juego'&&Math.abs(p.x)<1.3){o.h[2]=.92;o.c[2]=1.42;o.i=[.25,-.25,1.6];o.d=[.25,.25,1.6]}}
  if(nm==='corre'){const s=Math.sin(p.fase*1.5),c=Math.cos(p.fase*1.5);o.pi=[s*.42,-.12,Math.max(0,c)*.3];o.pd=[-s*.42,.12,Math.max(0,-c)*.3];o.i=[-s*.35+.1,-.27,1.08];o.d=[s*.35+.1,.27,1.08]}
  if(nm==='recibe'){o.pi=[.12,-.3,0];o.pd=[-.05,.3,0]}
  if(nm==='plancha'){o.pi=[-1.1,-.14,.22];o.pd=[-1.05,.14,.12]}
  if(p.aire){const k=p.vz>0?1:.4;o.pi=[-.3*k,-.14,.22*k];o.pd=[-.42*k,.14,.36*k]}
  if(nm==='festeja'){const s=Math.abs(Math.sin((S.t-p.pt)*7+p.i));p.zf=s*.22;o.i[2]+=s*.1;o.d[2]+=s*.1}else p.zf=0;
  if(b.en===p){o.i=[.3,-.12,1.08];o.d=[.3,.12,1.08];o.h[2]=.93;o.c[2]=1.44;o.c[0]=0}
  const k=p.h/1.85*1.14,cf=Math.cos(p.cara),sf=Math.sin(p.cara),zz=p.z+p.zf;
  if(p.mano&&S.t<p.mano.h){const m=p.mano,dx=m.x-p.x,dy=m.y-p.y,q=[(dx*cf+dy*sf)/k,(dx*sf-dy*cf)/k,(m.z-zz)/k-.06];if(nm==='pega')o.d=q;else{o.i=[q[0],q[1]-.08,q[2]];o.d=[q[0],q[1]+.08,q[2]]}}
  if(!p.J)p.J=o;else{const a=Math.min(1,dt*(nm==='pega'||nm==='plancha'?30:nm==='corre'?26:17));for(const n in o)for(let i=0;i<3;i++)p.J[n][i]+=(o[n][i]-p.J[n][i])*a}
  const J=p.J,wp=q=>P(p.x+(cf*q[0]+sf*q[1])*k,p.y+(sf*q[0]-cf*q[1])*k,zz+q[2]*k);
  const up=[J.c[0]-J.h[0],J.c[1]-J.h[1],J.c[2]-J.h[2]],un=hyp(...up),ux=up.map(q=>q/un);
  const hi=[J.c[0],J.c[1]-.19,J.c[2]],hd=[J.c[0],J.c[1]+.19,J.c[2]],ci=[J.h[0],J.h[1]-.1,J.h[2]],cd=[J.h[0],J.h[1]+.1,J.h[2]];
  const cab=[J.c[0]+ux[0]*.27+.03,J.c[1],J.c[2]+Math.max(.06,ux[2]*.27)];
  const [ki,fi]=codo(ci,J.pi,.47,[1,-.15,.2]),[kd,fd]=codo(cd,J.pd,.47,[1,.15,.2]);
  const [ei,mi]=codo(hi,J.i,.36,[-.3,-1,-.5]),[ed,md]=codo(hd,J.d,.36,[-.3,1,-.5]);
  const A=n=>wp(n),K=wp(J.c).k*k,cam_=p.rol==='LIB'?e.lib:e.cam;
  const li=(q,w,col)=>{g.strokeStyle=col;g.lineWidth=w*K;g.beginPath();g.moveTo(q[0].x,q[0].y);for(let i=1;i<q.length;i++)g.lineTo(q[i].x,q[i].y);g.stroke()};
  const mid=(a,c,t)=>({x:lerp(a.x,c.x,t),y:lerp(a.y,c.y,t)});
  g.lineCap=g.lineJoin='round';const bo=.012+1/K,op=som2(p.piel);
  const pierna=(a,r,f)=>{const q=[A(a),A(r),A(f)],pie=A([f[0]+.16,f[1],Math.max(0,f[2])+.02]);return{d:q[1].d,f(){li(q,.15+bo,op);li([q[0],mid(q[0],q[1],.62)],.19+bo,som2(e.sho));li(q,.15,p.piel);li([mid(q[1],q[2],.55),q[2]],.14,'#fff');li([q[0],mid(q[0],q[1],.62)],.19,e.sho);li([q[1],mid(q[1],q[2],.12)],.17,'#2a2430');li([q[2],pie],.12,e.i?'#ffd23c':'#e2263c')}}};
  const brazo=(a,r,m)=>{const q=[A(a),A(r),A(m)];return{d:(q[1].d+q[2].d)/2,f(){li(q,.105+bo,op);li(q,.105,p.piel);li([q[0],mid(q[0],q[1],.55)],.14,cam_);li([q[2],mid(q[2],q[1],.05)],.135,p.piel)}}};
  const tor={d:A([(J.c[0]+J.h[0])/2,0,(J.c[2]+J.h[2])/2]).d,f(){
    const q=[A(hi),A(hd),A(cd),A(ci)];g.beginPath();q.forEach((s,i)=>i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y));g.closePath();
    g.lineWidth=(.17+bo)*K;g.strokeStyle=som2(cam_);g.stroke();g.lineWidth=.17*K;g.strokeStyle=g.fillStyle=cam_;g.stroke();g.fill();
    li([q[2],q[3]],.18,e.sho);
    const an=q[1].x-q[0].x,c=mid(mid(q[0],q[1],.5),mid(q[2],q[3],.5),.42);
    if(Math.abs(an)>K*.12&&K>18){g.save();g.translate(c.x,c.y);g.scale(clamp(Math.abs(an)/(K*.36),.35,1),1);const z=K*.6;g.drawImage(numero(p.num,p.rol==='LIB'&&e.i?TIN:'#fff'),-z/2,-z/2,z,z);g.restore()}
  }};
  const cz=A(cab),cabeza={d:cz.d-.02,f(){cabezaDib(g,cz.x,cz.y,.165*K,p,cf*cam.r[0]+sf*cam.r[1],-(cf*cam.f[0]+sf*cam.f[1]),sf*cam.r[0]-cf*cam.r[1],nm)}};
  [pierna(ci,ki,fi),pierna(cd,kd,fd),tor,cabeza,brazo(hi,ei,mi),brazo(hd,ed,md)].sort((a,c)=>c.d-a.d).forEach(q=>q.f());
  p.cz=cz;p.K=K;
}
function cabezaDib(c,x,y,r,p,fx,fd,rr,nm){  // fx: hacia la derecha de la pantalla, fd: hacia la cámara
  const e=p.est;c.save();c.translate(x,y);c.lineJoin='round';
  const N=[9,11,7,10,8,13,6][e],pu=[.42,.62,.16,.3,.5,.36,.1][e];
  c.beginPath();for(let i=0;i<=N*2;i++){const a=Math.PI*(.88+1.24*i/(N*2)),q=(i%2?1.1+pu:1.08),X=Math.cos(a)*r*q-fx*r*.18,Y=Math.sin(a)*r*q*1.02-r*.06;i?c.lineTo(X,Y):c.moveTo(X,Y)}
  c.quadraticCurveTo(r*.9-fx*r*.3,r*.75,0-fx*r*.3,r*.8);c.quadraticCurveTo(-r*.9-fx*r*.3,r*.75,Math.cos(Math.PI*.88)*r*1.08-fx*r*.18,Math.sin(Math.PI*.88)*r);c.closePath();
  c.lineWidth=Math.max(1,r*.08);c.strokeStyle=som2(p.pc);c.stroke();c.fillStyle=p.pc;c.fill();
  if(e===2){c.fillStyle='#ffffff18';c.fill()}
  if(fd>-.45){
    const s=clamp((fd+.45)/.8,.3,1),ox=fx*r*.34;c.fillStyle=p.piel;c.beginPath();c.ellipse(ox,r*.2,r*.84*Math.max(.62,s),r*.84,0,0,7);c.fill();
    // flequillo
    c.fillStyle=p.pc;c.beginPath();c.moveTo(ox-r*.95*s,-r*.0);const n=e===2||e===6?1:4;for(let i=0;i<n;i++){const a=ox-r*.95*s+(i+.5)*r*1.9*s/n,d=ox-r*.95*s+(i+1)*r*1.9*s/n;c.lineTo(a,n===1?-r*.3:r*(.12+(i%2)*.14));c.lineTo(d,-r*.12)}c.lineTo(ox+r*.8*s,-r*.75);c.lineTo(ox-r*.8*s,-r*.75);c.closePath();c.fill();
    if(e===5||e===3){c.fillStyle=e===5?'#1f5fd0':'#fff';c.fillRect(ox-r*.95*s,-r*.34,r*1.9*s,r*.2)}
    const oj=r*.4*Math.sign(rr||1);
    for(const q of[-1,1]){const X=fx*r*.78+q*Math.abs(rr)*r*.38;if(Math.abs(rr)<.3&&q*fx<0)continue;
      c.fillStyle='#fff';c.beginPath();c.ellipse(X,r*.26,r*.17,r*.2,0,0,7);c.fill();c.fillStyle=TIN;c.beginPath();c.ellipse(X+fx*r*.05,r*.28,r*.1,r*.16,0,0,7);c.fill();
      c.strokeStyle=TIN;c.lineWidth=Math.max(.8,r*.1);c.beginPath();const t=nm==='triste'?-.1:.1;c.moveTo(X-r*.2,r*(-.02+(q<0?-t:t)));c.lineTo(X+r*.2,r*(-.02+(q<0?t:-t)));c.stroke()}
    c.strokeStyle=TIN;c.lineWidth=Math.max(.8,r*.08);c.beginPath();const bx=fx*r*.75;
    if(nm==='festeja'||nm==='pega'){c.fillStyle='#7a1f2b';c.ellipse(bx,r*.68,r*.17,r*.15,0,0,7);c.fill()}else{c.moveTo(bx-r*.12,r*.68);c.lineTo(bx+r*.12,r*.68);c.stroke()}
  }
  c.restore();
}

/* ---------- Efectos ---------- */
const fx={part:[],txt:[],marca:null,est:[],lin:0,sac:0,conf:[]};
function impacto(q,f){if(quieto||pref.ligero)return;fx.lin=f;fx.sac=f*7;for(let i=0;i<10;i++){const a=rnd(6.28);fx.part.push({x:q.x,y:q.y,z:q.z,a,v:rnd(60,190)*f,t:0,d:rnd(.2,.4)})}}
function onoma(q,t){fx.txt.push({x:q.x,y:q.y,z:q.z+.5,t:0,d:.75,s:t,on:1})}
function voz(p,s){if(S.modo==='juego'&&p.s<0)fx.txt.push({p,t:0,d:.8,s})}
function cartel(s){fx.txt.push({x:b.x,y:b.y,z:Math.max(b.z,.6)+.5,t:0,d:.9,s,ca:s==='¡Perfecto!'?'#ffd23c':'#fff'})}
function marcaPiso(x,y,d){fx.marca={x,y,d,t:0}}
function confeti(){if(quieto||pref.ligero)return;for(let i=0;i<46;i++)fx.conf.push({x:rnd(VW),y:rnd(-VH*.4,0),v:rnd(120,260),a:rnd(6),c:['#1f5fd0','#e2263c','#ffd23c','#fff'][i%4],t:0})}
function pelota(){
  const q=P(b.x,b.y,b.z),r=Math.max(7.5,.17*q.k);
  // estela
  if(!b.en)fx.est.push({x:b.x,y:b.y,z:b.z,v:hyp(b.vx,b.vy,b.vz)});else fx.est.length=0;if(fx.est.length>14)fx.est.shift();
  fx.est.forEach((s,i)=>{if(s.v<11)return;const a=P(s.x,s.y,s.z);g.globalAlpha=i/fx.est.length*.35;g.fillStyle='#fff';g.beginPath();g.arc(a.x,a.y,r*(.35+.6*i/fx.est.length),0,7);g.fill()});g.globalAlpha=1;
  g.save();g.translate(q.x,q.y);const v=hyp(b.vx,b.vz,b.vy);if(v>14){const a=P(b.x+b.vx*.02,b.y+b.vy*.02,b.z+b.vz*.02),an=Math.atan2(a.y-q.y,a.x-q.x);g.rotate(an);g.scale(1+Math.min(.35,(v-14)*.03),1-Math.min(.15,(v-14)*.015));g.rotate(-an)}
  g.rotate(b.rot);g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#ffd23c';g.fill();g.save();g.clip();g.fillStyle='#1d3f9e';for(const a of[0,2.09,4.19]){g.save();g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(r*.7,-r*.2,r*1.1,r*.35);g.lineTo(r*.6,r*1.1);g.quadraticCurveTo(r*.5,r*.4,0,0);g.fill();g.restore()}
  g.restore();g.beginPath();g.arc(0,0,r,0,7);g.lineWidth=Math.max(1,r*.08);g.strokeStyle='#14285f';g.stroke();g.restore();
}
function fueraDeVista(){ // pelota por encima de la pantalla: señala su columna
  const q=P(b.x,b.y,b.z);if(q.y>4)return;const x=clamp(q.x,20,VW-20);g.fillStyle='#ffd23c';g.beginPath();g.moveTo(x,4);g.lineTo(x-11,20);g.lineTo(x+11,20);g.closePath();g.fill();}
function aroPiso(x,y,r,col,w=3){g.beginPath();for(let i=0;i<=28;i++){const a=i/28*6.283,q=P(x+Math.cos(a)*r,y+Math.sin(a)*r,.01);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)}g.strokeStyle='#0003';g.lineWidth=w+1.5;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function net(){
  const a=onda.a*Math.exp(-(S.t-onda.t)*4)*Math.cos((S.t-onda.t)*13);
  const bx=(y,z)=>a*Math.exp(-((y-onda.y)**2)/1.6)*Math.sin(clamp((z-NB)/(NET-NB),0,1)*2.4+.35);
  const lin=(p,col,w)=>{g.beginPath();p.forEach((q,i)=>{const s=P(...q);i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y)});g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  g.lineCap='butt';const k=P(0,0,2).k;
  for(const y of[5.2,-5.2]){lin([[0,y,0],[0,y,2.5]],'#e8efe9',k*.12)}
  for(const z of[NB+.05,NET-.04])lin([[0,-5.2,z],[0,5.2,z]],TIN,1.5);
  g.beginPath();const va=(q,i)=>{const s=P(...q);i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y)};
  for(let y=-4.75;y<=4.76;y+=.25)[0,.5,1].forEach((t,i)=>{const z=lerp(NB,NET,t);va([bx(y,z),y,z],i)});
  for(let z=NB;z<NET;z+=.2)for(let y=-4.75,i=0;y<=4.76;y+=1.1875,i++)va([bx(y,z),y,z],i);
  g.strokeStyle='#1a142077';g.lineWidth=1;g.stroke();
  for(const [z0,z1]of[[NET-.09,NET],[NB,NB+.05]]){const p=[];for(let y=-4.75;y<=4.76;y+=.5)p.push([bx(y,z1),y,z1]);for(let y=4.75;y>=-4.76;y-=.5)p.push([bx(y,z0),y,z0]);poli(g,p,'#fff')}
  if(!cam.ver){lin([[0,-4.75,NET],[0,4.75,NET]],TIN,5);lin([[0,-4.75,NET],[0,4.75,NET]],'#fff',2.6)}
  for(const y of[-W,W]){lin([[0,y,NB],[0,y,NB+1.8]],'#e2263c',Math.max(2.5,k*.05));g.beginPath();for(let i=1;i<9;i+=2){va([0,y,NB+i*.2],0);va([0,y,NB+i*.2+.2],1)}g.strokeStyle='#fff';g.stroke()}
}
function etiqueta(x,y,t,bg,co,z=12){g.font=`800 ${z}px 'M PLUS Rounded 1c',sans-serif`;const w=g.measureText(t).width+8;g.fillStyle=bg;g.beginPath();g.roundRect(x-w/2,y-z*.7,w,z*1.4,4);g.fill();g.fillStyle=co;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+.5)}
function dibuja(dt){
  g.setTransform(DPR,0,0,DPR,0,0);
  fx.sac*=Math.exp(-dt*9);const sx=rnd(-1,1)*fx.sac,sy=rnd(-1,1)*fx.sac;
  if(cam.ver){g.translate(sx,sy);pintaVivo()}else{g.drawImage(fondo,sx,sy,VW,VH);if(fx.sac>.4)g.drawImage(fondo,-9,-9,VW+18,VH+18);g.translate(sx,sy)}
  const ju=S.modo==='juego',hu=S.eq[0].humano;
  if(fx.marca){const m=fx.marca;m.t+=dt;if(m.t>2)fx.marca=null;else{g.globalAlpha=clamp(2-m.t,0,1);aroPiso(m.x,m.y,.18+Math.min(.25,m.t),m.d?'#ffd23c':'#e2263c');g.globalAlpha=1}}
  // sombras
  const som=(x,y,r,z)=>{const q=P(x,y,0),k=clamp(1-z*.12,.35,1);g.fillStyle=`rgba(40,14,20,${.34*k})`;g.beginPath();g.ellipse(q.x,q.y,r*q.k*k,r*q.k*k*.42,0,0,7);g.fill()};
  const todos=S.eq.flatMap(e=>e.j.map(p=>({e,p})));todos.forEach(({p})=>{if(P(p.x,p.y,0).d>1.6)som(p.x,p.y,p.caido>.2?.6:.36,p.z)});som(b.x,b.y,.17,b.z*.4);
  // guías
  if(ju&&hu&&ctl&&(ra.fase!=='muerta'))aroPiso(ctl.x,ctl.y,.5,'#ffd23c',3);
  if(plan&&ju&&plan.e.humano&&(plan.tipo==='recibe'||plan.tipo==='manda')){aroPiso(plan.x,plan.y,.42,plan.fuera?'#e2263c':'#fff',3);if(plan.fuera){const q=P(plan.x,plan.y,0);etiqueta(q.x,q.y+16,'¿Fuera?','#e2263c','#fff',14)}}
  const apunta=ju&&hu&&((ra.fase==='saque'&&S.saca===0)||(ra.fase==='lanza'&&S.saca===0)||(plan&&plan.e.humano&&plan.tipo==='ataque'));
  if(apunta){const a=.34+Math.sin(performance.now()/130)*.04;aroPiso(mira.x,mira.y,a,'#ffd23c',4);aroPiso(mira.x,mira.y,.08,'#fff',3)}
  // de atrás hacia delante, con la net en medio
  const it=todos.map(({e,p})=>({x:p.x,d:P(p.x,p.y,1).d,f:()=>jugador(e,p,dt)}));it.push({x:b.x,d:P(b.x,b.y,b.z).d-.35,f:pelota});
  it.sort((a,c)=>c.d-a.d);it.filter(o=>o.x>0).forEach(o=>o.f());net();it.filter(o=>o.x<=0).forEach(o=>o.f());
  fueraDeVista();
  // el puesto se lee solo entre puntos, en letra suelta bajo los pies
  if(ju&&(ra.fase==='pre'||ra.fase==='saque'))S.eq[0].zon.forEach(p=>{const q=P(p.x,p.y,0);g.font="800 12px 'M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffc';g.fillText(p.rol,q.x,q.y+q.k*.2+9)});
  const pico=(p,col,z)=>{if(!p.cz)return;const x=p.cz.x,y=p.cz.y-p.K*.36;g.fillStyle=col;g.beginPath();g.moveTo(x-z,y-z*1.3);g.lineTo(x+z,y-z*1.3);g.lineTo(x,y);g.closePath();g.fill()};
  if(plan&&ju&&plan.e.humano&&plan.tipo==='pase')for(const o in plan.op)pico(plan.op[o],o===plan.eleg?'#ff6a1f':'#fff9',o===plan.eleg?11:6);
  else if(ju&&hu&&ctl)pico(ctl,'#ffd23c',8);
  // aro de tiempo
  if(ju&&hu&&ra.fase==='juego'&&plan){let ti=null;
    if(plan.e.humano&&(plan.tipo==='recibe'||plan.tipo==='manda'||plan.tipo==='pase'))ti=plan.t-.04;else if(plan.e.humano&&plan.tipo==='ataque'&&!plan.salto)ti=plan.tj;else if(!plan.e.humano&&plan.tipo==='ataque'&&ctl&&!ctl.aire&&ra.def!=='rec')ti=plan.t-tSube(.6)*.72;
    if(ti!==null){const f=ti-S.t;if(f>-.12&&f<.9){const q=P(b.x,b.y,b.z),r=14+Math.max(0,f)*85;g.beginPath();g.arc(q.x,q.y,r,0,7);g.lineWidth=5;g.strokeStyle='#0003';g.stroke();g.lineWidth=3;g.strokeStyle=f<.13?'#ffd23c':'#fff';g.stroke()}}}
  // partículas y rótulos
  fx.part=fx.part.filter(q=>(q.t+=dt)<q.d);g.lineCap='round';fx.part.forEach(q=>{const s=P(q.x,q.y,q.z),d=q.v*q.t+12,k=1-q.t/q.d;g.strokeStyle='#fff';g.lineWidth=4*k;g.beginPath();g.moveTo(s.x+Math.cos(q.a)*d,s.y+Math.sin(q.a)*d);g.lineTo(s.x+Math.cos(q.a)*(d+22*k),s.y+Math.sin(q.a)*(d+22*k));g.stroke()});
  fx.txt=fx.txt.filter(q=>(q.t+=dt)<q.d);fx.txt.forEach(q=>{
    let s=q.p?q.p.cz&&{x:q.p.cz.x+q.p.K*.6,y:q.p.cz.y-q.p.K*.75}:P(q.x,q.y,q.z);if(!s)return;const e=Math.min(1,q.t*9);
    if(q.p){g.font="800 13px 'M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.fillStyle='#fff';g.fillText(q.s,clamp(s.x,30,VW-30),s.y-12);return}
    g.save();g.translate(clamp(s.x,70,VW-70),Math.max(90,s.y-20-q.t*18));if(q.on)g.rotate(-.1);const z=1.5-.5*e;g.scale(z,z);g.font=q.on?"400 26px 'Dela Gothic One',Impact,sans-serif":"400 20px 'Dela Gothic One',Impact,sans-serif";g.textAlign='center';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#1a142099';g.strokeText(q.s,0,q.on?-20:0);g.fillStyle=q.ca||'#ff6a1f';g.fillText(q.s,0,q.on?-20:0);g.restore()});
  // líneas de velocidad
  if(fx.lin>.05){fx.lin*=Math.exp(-dt*5);const q=P(b.x,b.y,b.z),D=hyp(VW,VH);g.fillStyle=`rgba(255,255,255,${fx.lin*.18})`;for(let i=0;i<34;i++){const a=i/34*6.283+rnd(.12),r=D*rnd(.3,.45);g.beginPath();g.moveTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r);g.lineTo(q.x+Math.cos(a-.02)*D,q.y+Math.sin(a-.02)*D);g.lineTo(q.x+Math.cos(a+.02)*D,q.y+Math.sin(a+.02)*D);g.fill()}}
  fx.conf=fx.conf.filter(q=>(q.y+=q.v*dt)<VH+10);fx.conf.forEach(q=>{q.a+=dt*5;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.fillStyle=q.c;g.fillRect(-5,-3*Math.cos(q.a*2),10,6*Math.cos(q.a*2));g.restore()});
}

/* ---------- Sonido ---------- */
let ac=null,mudo=false,rui=null;const ult_={};
function son(n,v=1){
  if(!ac||mudo||S.modo!=='juego'||ac.state!=='running')return;const t=ac.currentTime;if(t-(ult_[n]??-1)<.07)return;ult_[n]=t;
  const ton=(f0,f1,d,vol,ty='sine')=>{const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(vol*v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d);o.onended=()=>{o.disconnect();a.disconnect()}};
  const rud=(f,q,d,vol,at=.002)=>{const s=ac.createBufferSource(),w=ac.createBiquadFilter(),a=ac.createGain();s.buffer=rui;s.loop=true;w.type='bandpass';w.frequency.value=f;w.Q.value=q;a.gain.setValueAtTime(.001,t);a.gain.linearRampToValueAtTime(vol*v,t+at);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(w).connect(a).connect(ac.destination);s.start(t,rnd(1));s.stop(t+d);s.onended=()=>{s.disconnect();w.disconnect();a.disconnect()}};
  if(n==='golpe'){ton(210,90,.12,.4);rud(900,1,.06,.25)}
  if(n==='pase'){ton(330,220,.08,.2);rud(1800,1,.04,.1)}
  if(n==='remate'){ton(180,50,.22,.8);rud(1400,.6,.12,.7)}
  if(n==='bloqueo'){ton(140,60,.18,.7);rud(700,.8,.14,.6)}
  if(n==='bote'){ton(120,55,.16,.6)}
  if(n==='net'){rud(500,.7,.22,.35)}
  if(n==='salto'){rud(3200,9,.09,.1)}
  if(n==='pito'){ton(2350,2300,.3,.07,'square');rud(2400,6,.28,.14)}
  if(n==='publico')rud(1000,.5,2.2,.3,.25);
  if(n==='publico2')rud(600,.7,1.3,.13,.2);
}
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();rui=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=rui.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{ac=null}}

/* ---------- Marcador y ayudas ---------- */
const NOMOP={4:'Punta',3:'Rápida',2:'Opuesto',6:'Zaguero'};
let avisoT=0;
function aviso(t,s=''){const a=$('aviso');a.textContent=t;if(s){const k=document.createElement('small');k.textContent=s;a.append(k)}}
function hudMarca(){
  if(S.modo!=='juego')return;const[a,c]=S.eq;$('pA').textContent=a.pts;$('pB').textContent=c.pts;$('sets').textContent=a.sets+' – '+c.sets;$('setN').textContent='Set '+S.set;
  $('mA').classList.toggle('saca',S.saca===0);$('mB').classList.toggle('saca',S.saca===1);
  $('rota').innerHTML=[3,2,1,4,5,0].map((z,i)=>{const p=a.zon[z];return`<span class="${i>2?'z':''}${p.rol==='LIB'?' lib':''}${z===0&&S.saca===0?' sq':''}">${p.rol}<br>${p.num}</span>`}).join('');
}
const tac=()=>document.body.classList.contains('tactil');
let vistas={},pisA='';
function hudVivo(){
  let k='',t=tac();const cj=conjunto(),mio=plan&&plan.e.humano,ju=ra.fase==='juego';
  if(ra.fase==='saque'&&S.saca===0)k='saque';
  else if(ju&&plan){if(mio)k=plan.tipo==='manda'?'recibe':plan.tipo;else if(plan.tipo==='ataque'||plan.tipo==='pase')k='bloqueo'}
  // [texto, clase de color, sirve ahora mismo]
  const B=cj==='saque'?{a:['Saque normal','',1],b:null,c:['Saque flotante','',1],d:['Saque remate','',1]}
   :cj==='def'?{a:['Recibir','rec',k==='recibe'||k==='bloqueo'],b:null,c:['Tirarse','sal',ju],d:['Bloquear','blo',k==='bloqueo']}
   :{a:['Recibir','rec',k==='recibe'],b:[k==='ataque'?'Finta':'Colocar','col',k==='pase'||k==='ataque'],c:['Saltar','sal',k==='ataque'],d:[k==='pase'?'Segunda':'Rematar','rem',k==='ataque'||(k==='pase'&&puedeSegunda())]};
  for(const q in B){const n=$('b'+q),v=B[q],m=v?v.join():'';if(n.dataset.m===m)continue;n.dataset.m=m;n.hidden=!v;if(v){n.textContent=v[0];n.className='acc '+v[1]+(v[2]?'':' no')}}
  const PI={
   saque:t?'Apunta con la palanca. Mantén un saque y suelta en la franja amarilla':'Apunta y mantén: Z normal, C flotante, Espacio remate. Suelta en la franja amarilla',
   recibe:t?'Ve al círculo y pulsa Recibir al cerrarse el aro. Si no llegas, Tirarse':'Ve al círculo y pulsa Z al cerrarse el aro. Si no llegas, C para tirarte',
   pase:t?'Elige con la palanca y pulsa Colocar al cerrarse el aro':'Elige con las flechas y pulsa X al cerrarse el aro',
   ataque:t?'Apunta. Saltar al cerrarse el aro y Rematar en el aire':'Apunta. C salta al cerrarse el aro y Espacio remata en el aire',
   bloqueo:t?'Mantén Bloquear para agacharte y suelta al cerrarse el aro':'Mantén Espacio para agacharte y suelta al cerrarse el aro'};
  if(k!==pisA){pisA=k;if(k)vistas[k]=(vistas[k]||0)+1;const v=k&&vistas[k]<=2;$('pista').hidden=!v;$('pista').className=k==='pase'?'alta':'';if(v)$('pista').textContent=PI[k]}
  const ops=ra.fase==='juego'&&plan&&plan.e.humano&&plan.tipo==='pase',O=$('opc');
  if(ops){const m=Object.keys(plan.op).join()+plan.eleg;if(O.dataset.m!==m||O.hidden){O.dataset.m=m;O.hidden=false;O.innerHTML=['4','3','2','6'].map((o,i)=>{const p=plan.op[o];return`<button data-o="${o}" ${p?'':'disabled'} class="${o===plan.eleg?'on':''}">${t?'':(i+1)+'. '}${NOMOP[o]}<small>${p?p.n:'—'}</small></button>`}).join('')}}else if(!O.hidden)O.hidden=true;
  $('rota').style.opacity=ra.fase==='juego'?.3:1;const cg=ra.fase==='saque'&&S.saca===0;$('fz').hidden=!cg;if(cg)$('fz').lastElementChild.style.width=(ra.carga?ra.carga.f*100:0)+'%';
  if(cg&&!ra.carga){const q=Math.ceil(8-(S.t-ra.ts));if(q<=3)aviso(String(q));else if(q>7)aviso('')}else if(cg)aviso('');
}

/* ---------- Bucle ---------- */
let ant=0,acu=0,pausa=false,par=false;
function escala(){
  if(S.modo!=='juego'||ra.fase!=='juego'||!plan)return 1;
  const h=plan.e.humano,u=ra.ult.tipo,f=plan.t-S.t;
  if(h&&plan.tipo==='pase')return .62;
  if(h&&plan.tipo==='ataque')return f<.6?.5:.75;
  if(!h&&plan.tipo==='ataque')return f<.6?.62:.85;
  if(h&&plan.tipo==='recibe'&&(u==='remate'||u==='bloqueo'))return .42;
  if(h&&plan.tipo==='recibe'&&u==='saque')return .7;
  return .9;
}
function cuadro(t){
  requestAnimationFrame(cuadro);let dt=Math.min(.05,(t-ant)/1000||0);ant=t;if(!cam)return;
  if(S.modo==='demo'&&(par=!par))return;      // el fondo del menú va a media velocidad
  if(!pausa&&!S.fin){if(S.modo==='juego')late(dt);
    leePalanca();
    const m=ra.fase==='saque'&&S.saca===0||plan&&plan.e.humano&&plan.tipo==='ataque';
    if(m&&S.modo==='juego'){mira.x=clamp(mira.x+inp.x*7.5*dt,1.5,8.7);mira.y=clamp(mira.y+inp.y*7.5*dt,-4.2,4.2)}
    S.esc+=(escala()*(S.dif===0?.9:1)-S.esc)*Math.min(1,dt*14);
    acu+=dt*S.esc;while(acu>=1/120){acu-=1/120;tick(1/120);if(S.fin)break}
    b.rot+=dt*S.esc*(b.en||b.flo?0:clamp(hyp(b.vx,b.vy)*.9,1,16));
    if(S.modo==='juego'&&!S.fin)hudVivo();
  }else if(pausa)dt=0;
  mueveCam(dt);
  dibuja(dt*(S.modo==='juego'&&!S.fin?Math.max(.6,S.esc):1));
}

/* ---------- Entrada ---------- */
const tec={},pal={id:null,x:0,y:0};
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
function leePalanca(){
  let x=(tec.r?1:0)-(tec.l?1:0)+pal.x,y=(tec.u?1:0)-(tec.d?1:0)-pal.y;const n=hyp(x,y);if(n>1){x/=n;y/=n}if(n<.18)x=y=0;
  if(cam.ver){inp.x=y;inp.y=-x}else{inp.x=x;inp.y=y}
}
const pulsa=k=>{if(!pausa&&S.modo==='juego')baja(k)};
const KB={KeyZ:'a',KeyJ:'a',KeyX:'b',KeyK:'b',KeyC:'c',KeyL:'c',Space:'d'};
const elige=o=>{if(plan&&plan.tipo==='pase'&&plan.e.humano&&plan.op[o])plan.eleg=o};
addEventListener('keydown',e=>{
  if(e.target.closest&&e.target.closest('.capa'))return;
  if(KM[e.code]){tec[KM[e.code]]=1;e.preventDefault()}
  if(KB[e.code]){e.preventDefault();if(!e.repeat)pulsa(KB[e.code])}
  const n=/^(Digit|Numpad)([1-4])$/.exec(e.code);if(n)elige(['4','3','2','6'][n[2]-1]);
  if((e.code==='Escape'||e.code==='KeyP')&&S.modo==='juego'&&!S.fin)pon(!pausa);
  if(document.body.classList.contains('tactil')&&KM[e.code]){document.body.classList.remove('tactil');camara()}
});
addEventListener('keyup',e=>{if(KM[e.code])tec[KM[e.code]]=0;if(KB[e.code])sube(KB[e.code])});
addEventListener('blur',()=>{for(const k in tec)tec[k]=0;inp.a=inp.b=inp.c=inp.d=false;});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&S.modo==='juego'&&!S.fin&&!pausa)pon(true)});
// que ningún gesto del navegador (deslizar, ampliar, recargar) saque del juego
for(const v of['touchmove','gesturestart','gesturechange'])document.addEventListener(v,e=>{if(!e.target.closest?.('.capa')&&e.cancelable)e.preventDefault()},{passive:false});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tac()){document.body.classList.add('tactil');camara();ctls()}},true);
for(const k of['a','b','c','d']){const n=$('b'+k);n.addEventListener('pointerdown',e=>{e.preventDefault();try{n.setPointerCapture(e.pointerId)}catch{}pulsa(k)});for(const v of['pointerup','pointercancel'])n.addEventListener(v,()=>sube(k))}
$('opc').addEventListener('pointerdown',e=>{const q=e.target.closest('button');if(q)elige(q.dataset.o)});
{ // palanca fija: el centro no se mueve; la zona que responde es más ancha que el dibujo
  const z=$('palZ'),q=$('pal'),bo=q.firstElementChild;
  const mv=e=>{const c=q.getBoundingClientRect(),m=c.width*.36;let x=(e.clientX-c.left-c.width/2)/m,y=(e.clientY-c.top-c.height/2)/m;const n=hyp(x,y);if(n>1){x/=n;y/=n}pal.x=x;pal.y=y;bo.style.transform=`translate(${x*m}px,${y*m}px)`};
  z.addEventListener('pointerdown',e=>{e.preventDefault();if(pal.id!==null)return;pal.id=e.pointerId;try{z.setPointerCapture(e.pointerId)}catch{}mv(e)});
  z.addEventListener('pointermove',e=>{if(e.pointerId===pal.id)mv(e)});
  for(const v of['pointerup','pointercancel','lostpointercapture'])z.addEventListener(v,e=>{if(e.pointerId!==pal.id)return;pal.id=null;pal.x=pal.y=0;bo.style.transform=''});
}
addEventListener('contextmenu',e=>e.preventDefault());
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{camara();gira()},80)});
// en el teléfono se juega acostado: lo pide una vez y espera
let vertical=false;
function gira(){const v=tac()&&S.modo==='juego'&&!S.fin&&!vertical&&innerHeight>innerWidth;if(v){if(!pausa)pausa=true;$('giro').hidden=false}else if(!$('giro').hidden){$('giro').hidden=true;pausa=!$('pau').hidden}}

/* ---------- Partida guardada: si la página se cierra, se sigue en el mismo punto ---------- */
const PG='remate6x6-partida';
function guardaPartido(){if(S.modo!=='juego'||!S.listo)return;try{localStorage.setItem(PG,JSON.stringify({dif:S.dif,largo:S.largo,set:S.set,saca:S.saca,saca0:S.saca0,par:S.parciales,eq:S.eq.map(e=>({pts:e.pts,sets:e.sets,orden:e.orden,est:e.j.map(p=>p.est2)}))}))}catch{}}
function leePartido(){try{const g=JSON.parse(localStorage.getItem(PG));return g&&g.eq&&g.eq[0].pts+g.eq[1].pts+g.eq[0].sets+g.eq[1].sets>0?g:null}catch{return null}}
function borraPartido(){try{localStorage.removeItem(PG)}catch{}}
function ofrece(){const q=leePartido(),n=$('sigue');n.hidden=!q;if(q)n.textContent=`Continuar partido (${q.eq[0].pts} – ${q.eq[1].pts})`}

/* ---------- Cierre inesperado: una marca que solo queda si el sistema mata la página jugando ---------- */
const VV='remate6x6-vivo';let vivoT=0,vivoS=0;
function late(dt){vivoS+=dt;if(vivoS-vivoT<2)return;vivoT=vivoS;try{localStorage.setItem(VV,Math.round(vivoS))}catch{}}
function limpio(){try{localStorage.removeItem(VV)}catch{}}
addEventListener('pagehide',limpio);document.addEventListener('visibilitychange',()=>{if(document.hidden)limpio();if(ac)document.hidden?ac.suspend():ac.resume()});
{let q=null;try{q=localStorage.getItem(VV)}catch{}if(q){limpio();pref.ligero=true;const n=$('caida');n.hidden=false;n.textContent=`La última vez el juego se cerró de golpe a los ${q} segundos. Puse los gráficos ligeros; se cambian en Pausa.`}}

/* ---------- Pantallas ---------- */
const guarda=()=>{try{localStorage.setItem('remate6x6',JSON.stringify(pref))}catch{}};
function seg(id,k){const bs=[...$(id).children],pt=()=>bs.forEach((q,i)=>q.setAttribute('aria-pressed',i===pref[k]));bs.forEach((q,i)=>q.onclick=()=>{pref[k]=i;pt();guarda()});pt()}
seg('sDif','dif');seg('sLar','largo');mudo=pref.mudo;
function ctls(){const t=tac(),f=t?[['Mover y apuntar','Palanca, dedo izquierdo'],['Al sacar','Normal, flotante o remate: mantén y suelta en la franja amarilla'],['Sin la pelota','Recibir cuida el fondo, Tirarse es la plancha, Bloquear se mantiene y se suelta para saltar'],['Con la pelota','Recibir, Colocar, Saltar y Rematar. Colocar en el aire es una finta']]:[['Mover y apuntar','Flechas o WASD'],['Z o J','Recibir. Al sacar: saque normal'],['X o K','Colocar. En el ataque: finta'],['C o L','Tirarse o saltar. Al sacar: flotante'],['Espacio','Rematar. Sin la pelota, mantén y suelta para bloquear. Al sacar: saque remate'],['1 a 4','Elegir a quién colocar'],['Esc','Pausa']];
  $('ctl').innerHTML=f.map(([a,c])=>`<dt>${a}</dt><dd>${c}</dd>`).join('')}
function empieza(q){q=q&&q.eq?q:null;audio();S.dif=q?q.dif:pref.dif;S.largo=q?q.largo:pref.largo;S.parciales=q?q.par:[];S.listo=false;vistas={};pisA='';fx.conf=[];fx.txt=[];nuevo(false);S.listo=true;
  if(q){S.set=q.set;S.saca=q.saca;S.saca0=q.saca0;S.eq.forEach((e,i)=>{const o=q.eq[i];e.pts=o.pts;e.sets=o.sets;e.orden=o.orden;e.j.forEach((p,k)=>Object.assign(p.est2,o.est[k]))});formar()}else borraPartido();
  $('ini').hidden=$('fin').hidden=true;$('hud').hidden=false;pausa=false;aviso('');hudMarca();camara();hudVivo();gira();if(document.activeElement)document.activeElement.blur()}
function inicio(){limpio();S.parciales=[];nuevo(true);for(const i of['fin','pau','hud','ayu','giro'])$(i).hidden=true;$('ini').hidden=false;pausa=false;camara();ofrece()}
function pon(v){pausa=v;if(v)limpio();$('pau').hidden=!v;$('son').textContent='Sonido: '+(mudo?'no':'sí');if(v)$('seguir').focus({preventScroll:true});else if(document.activeElement)document.activeElement.blur()}
function final(w){
  borraPartido();limpio();  $('fin').hidden=false;$('hud').hidden=true;$('finT').textContent=w.i===0?'¡Ganaste el partido!':'Ganan los Caimanes';
  $('finP').textContent=S.parciales.map(q=>q.join(' – ')).join('  ·  ');
  const js=S.eq.flatMap(e=>e.j.map(p=>({p,e,t:p.est2.r+p.est2.b+p.est2.a}))).sort((a,c)=>c.t-a.t).slice(0,5);
  $('finS').innerHTML='<table><tr><th>Mejores</th><th>Rem.</th><th>Bloq.</th><th>Ases</th></tr>'+js.map(({p,e})=>`<tr><td><b style="color:${e.cam}">${p.n}</b> ${p.rol}</td><td>${p.est2.r}</td><td>${p.est2.b}</td><td>${p.est2.a}</td></tr>`).join('')+'</table>';
  if(w.humano)confeti();
}
let vuelve='ini';
$('jugar').onclick=$('otra').onclick=empieza;$('finX').onclick=$('salir').onclick=inicio;
$('como').onclick=()=>{vuelve='ini';$('ini').hidden=true;$('ayu').hidden=false};$('ayu2').onclick=()=>{vuelve='pau';$('pau').hidden=true;$('ayu').hidden=false};
$('ayuX').onclick=()=>{$('ayu').hidden=true;$(vuelve).hidden=false};
$('vert').onclick=()=>{vertical=true;gira()};
$('menuB').onclick=()=>pon(true);$('seguir').onclick=()=>pon(false);
$('son').onclick=()=>{mudo=pref.mudo=!mudo;guarda();$('son').textContent='Sonido: '+(mudo?'no':'sí')};
const NC={auto:'automática',fija:'fija',lado:'lateral'},txCam=()=>$('cam').textContent='Cámara: '+NC[camModo];
if(NC[pref.cam])camModo=pref.cam;txCam();
const txGr=()=>$('graf').textContent='Gráficos: '+(pref.ligero?'ligeros':'normales');txGr();
$('graf').onclick=()=>{pref.ligero=!pref.ligero;guarda();txGr();camara()};
$('cam').onclick=()=>{const k=Object.keys(NC);camModo=pref.cam=k[(k.indexOf(camModo)+1)%3];guarda();txCam();camara()};
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('tactil');
$('sigue').onclick=()=>empieza(leePartido());ofrece();
ctls();nuevo(true);camara();if(document.fonts)document.fonts.ready.then(()=>{muro=null;for(const k in nums)delete nums[k];camara()});requestAnimationFrame(cuadro);
window.__r={S,b,tick,nuevo,get ra(){return ra},get plan(){return plan},get ctl(){return ctl},inp,mira,RECEP,recto,globo,libre,DIF,hud:hudVivo,para(v){pausa=v},get cam(){return cam},get cs(){return cs},P,baja,sube};
}
