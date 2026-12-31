'use strict';
{
/* Unidades: metros y segundos. x = largo de la cancha (la net está en x=0), y = ancho, z = altura.
   Cada equipo usa coordenadas propias: lx = distancia a la net, ly = hacia su izquierda mirando a la net. */
const G=9.81,R=.105,NET=2.43,NB=1.43,H=1/240;
let W=4.5,L=9;                // medio ancho y medio largo: cambian con el modo
const $=i=>document.getElementById(i),rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,hyp=Math.hypot;
const gauss=()=>(Math.random()+Math.random()+Math.random()-1.5)/.75;
const quieto=matchMedia('(prefers-reduced-motion:reduce)').matches;

/* ---------- Física de la pelota ---------- */
const onda={y:0,z:0,a:0,t:0};
// Un toque suave deja la pelota colgada: sube con ganas, se queda arriba y cae. `sus` (0 a 1.3) dice cuánto.
const grav=(vz,sus)=>sus?G*(1+sus*(.95*Math.min(1,Math.abs(vz)/4.5)-.58)):G;
function paso(b,h){           // devuelve 'net' | 'cinta' | 'antena' | 'piso' | null
  const v=hyp(b.vx,b.vy,b.vz),k=.02*v,m=.0075;
  let ax=-k*b.vx+m*(b.wy*b.vz),ay=-k*b.vy-m*(b.wx*b.vz),az=-grav(b.vz,b.sus)-k*b.vz+m*(b.wx*b.vy-b.wy*b.vx);
  if(b.flo){ay+=b.flo*Math.sin(b.t*6+b.fa);az+=b.flo*.5*Math.sin(b.t*8+b.fa*2)}
  const sx=b.x<0?-1:1;
  b.vx+=ax*h;b.vy+=ay*h;b.vz+=az*h;b.x+=b.vx*h;b.y+=b.vy*h;b.z+=b.vz*h;b.t+=h;
  let ev=null;
  const cruza=(b.x<0?-1:1)!==sx;
  if(Math.abs(b.x)<R||cruza){
    if(Math.abs(Math.abs(b.y)-W)<R&&b.z>NB&&b.z<NET+.8)return'antena';
    if(Math.abs(b.y)<W+.25&&b.z>NB&&b.z<NET+R){
      if(b.z<NET){             // malla: frena casi todo y cae
        b.x=sx*(R+.002);
        if(b.vx*sx<0){const g=Math.abs(b.vx);b.vx*=-.13;b.vy*=g>4?.22:.5;b.vz*=.6;b.wx=b.wy=0;b.flo=b.sus=0;ev='net';b.golpe=g}
      }else{                   // cinta: rebote sobre el borde
        const d=hyp(b.x,b.z-NET)||1e-4;
        if(d<R){const nx=b.x/d,nz=(b.z-NET)/d,vn=b.vx*nx+b.vz*nz;
          b.x=nx*R;b.z=NET+nz*R;
          if(vn<0){b.vx-=1.35*vn*nx;b.vz-=1.35*vn*nz;b.vx*=.82;b.vy*=.85;b.wx=b.wy=0;b.flo=b.sus=0;ev='cinta';b.golpe=-vn}}
      }
    }
  }
  if(b.z<R){b.z=R;b.vz=Math.abs(b.vz)*.6;b.vx*=.78;b.vy*=.78;b.wx*=.4;b.wy*=.4;b.flo=b.sus=0;return'piso'}
  return ev;
}
function predecir(b0){
  const b={...b0},c=[];let cruce=null,t=0;const s0=b.x<0?-1:1;
  for(let i=0;i<1100;i++){
    const e=paso(b,H);t+=H;
    if(cruce===null&&(b.x<0?-1:1)!==s0&&b.z>NB)cruce={t,y:b.y,z:b.z};
    if(i%2)c.push({t,x:b.x,y:b.y,z:b.z,vz:b.vz});
    if(e==='piso'||e==='antena')break;
  }
  return{c,cruce,cae:{x:b.x,y:b.y,t},t0:0};
}
function libre(p,v,sp,z){      // vuelo sin net, hasta bajar a la altura z
  const b={...p,...v,...sp,t:0,sus:v.sus||0};let zn=null;const s0=b.x<0?-1:1;
  for(let i=0;i<1100;i++){
    const k=.02*hyp(b.vx,b.vy,b.vz),m=.0075;
    const ax=-k*b.vx+m*b.wy*b.vz,ay=-k*b.vy-m*b.wx*b.vz,az=-grav(b.vz,b.sus)-k*b.vz+m*(b.wx*b.vy-b.wy*b.vx);
    b.vx+=ax*H;b.vy+=ay*H;b.vz+=az*H;b.x+=b.vx*H;b.y+=b.vy*H;b.z+=b.vz*H;b.t+=H;
    if(zn===null&&(b.x<0?-1:1)!==s0)zn=b.z;
    if(b.vz<0&&b.z<=z)break;
  }
  return{x:b.x,y:b.y,t:b.t,zn};
}
const SP0={wx:0,wy:0};
function subida(h,sus){let v=0,z=0,t=0;while(z<h){const g=grav(v,sus);z+=v*.04/g+.0008/g;t+=.04/g;v+=.04}return[v,t]}
function globo(p,q,ap,sus=0){        // lanzamiento en arco con altura máxima ap
  ap=Math.max(ap,p.z+.15,q.z+.1);
  const[v0,t0]=subida(ap-p.z,sus),vz=v0*1.015,T=t0+subida(ap-q.z,sus)[1];
  let tx=q.x,ty=q.y,v;
  for(let i=0;i<5;i++){v={vx:(tx-p.x)/T,vy:(ty-p.y)/T,vz,sus};const f=libre(p,v,SP0,q.z);tx+=q.x-f.x;ty+=q.y-f.y}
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
  return{...v,...sp,flo:0,sus:0};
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
/* Modos. En 3x3 y en la playa no hay puestos fijos: todos reciben, colocan, rematan y bloquean. */
const FMT={
 seis:{nom:'6x6',n:6,L:9,W:4.5},
 tres:{nom:'3x3',n:3,L:9,W:4.5,js:[0,1,3]},
 playa:{nom:'Playa 2x2',n:2,L:8,W:4,js:[1,3],arena:true}};
Object.defineProperty(FMT,'patio',{value:{nom:'Patio 2x2',n:2,L:8,W:4,js:[1,3]}});      // la cancha de la escuela, solo para las prácticas de la historia: no sale en los menús
/* Rivales. Por cancha: [puntería y colocación, reflejos (s), piernas]. DIF: fácil, normal y difícil. NIV: torneo, de octavos a la final.
   er: cuánto se equivoca de sitio en 3x3; asis: cuánto corre solo el jugador en "Todo el equipo". */
const DIF={playa:[[.15,.38,1],[.84,.172,1.23],[1,.1,1.46]],tres:[[.05,.4,1],[.76,.175,1.16],[.93,.12,1.255]],seis:[[.02,.42,1],[.47,.26,1.02],[.74,.18,1.03]]};
const NIV={playa:[[.4,.3,1],[.74,.2,1.17],[.95,.125,1.35],[1,.098,1.46]],tres:[[.3,.32,1],[.64,.22,1.1],[.86,.14,1.21],[.96,.115,1.28]],seis:[[.12,.38,1],[.38,.3,1],[.58,.23,1.01],[.72,.185,1.02]]};
for(const[T,as,er]of[[DIF,[1.05,.95,0],[2.1,.9,.5]],[NIV,[1,.95,.9,.85],[1.9,1.2,.7,.6]]])for(const f in T)T[f]=T[f].map(([hab,reac,pie],i)=>({hab,reac,pie,asis:as[i],er:er[i]}));
/* Cómo juega cada equipo de bots. fin: cada cuánto finta; vel: fuerza del remate; rap: ganas de jugar rápida; muro: ganas de bloquear;
   def: reflejos (menos es mejor); saq: qué saque prefiere. Los más fuertes en algo flojean en otra cosa, para que la dificultad la siga poniendo la ronda. */
const TAC={
 parejo:{nom:'Juegan parejo',fin:.1,vel:1,rap:1,muro:1,def:1},
 ataque:{nom:'Pegan duro',fin:.03,vel:1.08,rap:1,muro:.9,def:1.14,saq:'salto'},
 rapido:{nom:'Juegan rápido por el medio',fin:.07,vel:1,rap:4,muro:.9,def:1.06},
 finta:{nom:'Fintan mucho: cuida la net',fin:.38,vel:.98,rap:1.3,muro:1,def:1,saq:'flota'},
 muro:{nom:'Bloquean casi todo: usa la finta',fin:.08,vel:.95,rap:.8,muro:1.55,def:1.08},
 defensa:{nom:'Defienden todo: apunta a los huecos',fin:.14,vel:.92,rap:1,muro:.8,def:.8,saq:'flota'}};
const TACR=['parejo','parejo','finta','defensa','ataque','rapido','finta','defensa','ataque','rapido','muro','finta','ataque','rapido','defensa','muro'];   // Caimanes y los quince del torneo
const tac_=e=>S.modo==='juego'&&!tut&&!ent&&e.tac&&!gente(e)?TAC[e.tac]:TAC.parejo;
const nivel=()=>{if(S.nv)return S.nv;const n=S.tor?NIV[S.fmt][S.tor.r]:DIF[S.fmt][S.dif];return S.dif&&!S.red&&yo.puesto===null?TODO(n):n};
const TODO=n=>({...n,hab:n.hab+.22,reac:n.reac*.78,pie:n.pie+.06});      // con todo el equipo tocas cada pelota: el rival aprieta más
/* Carácter de cada quien: apodo, en qué destaca, frases y festejo. */
const DON={pase:'Coloca con más precisión',salto:'Salta más alto',muro:'Bloquea más ancho',canon:'Remata más duro',mano:'Recibe mejor',rayo:'Corre más rápido'};
const CAR={
 Yadiel:['El Cerebro','pase',0,['Lo vi antes que tú','Todo calculado']],Osmany:['El Cohete','salto',1,['¡Allá arriba no hay nadie!','¡Dame otra!']],
 Leandro:['La Muralla','muro',2,['Por aquí no pasa nada','Cerrado']],Reinier:['El Cañón','canon',2,['¡Esa ni la viste!','¿Te dolió?']],
 Maikel:['El Imán','mano',3,['Todo lo que cae es mío','Tranquilos, yo la tengo']],Darién:['El Relámpago','rayo',3,['¿Parpadeaste?','Muy lento']],
 Nelsito:['El Pulpo','mano',1,['¡Nada toca el piso!','Chiquito, pero grande']],
 Ernesto:['El Profe','pase',0,['Eso estaba en la pizarra','Tomen nota']],Yunior:['La Fiera','salto',1,['¡Otra! ¡Dame otra!','¡Hoy estoy encendido!']],
 Abel:['El Portón','muro',2,['Toca antes de entrar','Está cerrado']],Kevin:['El Martillo','canon',2,['Eso sonó feo','¡Pum!']],
 Lázaro:['El Zorro','rayo',0,['Caíste en la trampa','Por el huequito']],Saúl:['La Sombra','muro',3,['Ni me viste llegar','Shhh']],Tito:['El Gato','mano',1,['Siempre caigo de pie','¡Miau!']]};
EQ.forEach(e=>e.j.forEach(p=>{[p.ap,p.car,p.fes_,p.fr]=CAR[p.n]}));
/* Los cuatro personajes que hay por ahora. Salen en todos los equipos y se repiten cuando hacen falta más.
   Cada puesto conserva su estatura y su fuerza de juego (h, atk…); hv es la estatura con la que se ve. */
const MOD={
 damian:{n:'Damián',num:1,hv:1.9,piel:'#d99c70',pc:'#2a2530',est:12,cab:'damian',tipo:'robusto',ten:'#e9ebf2',fes_:0,fr:['Así se juega','Tranquilos, falta mucho']},
 nico:{n:'Nico',num:8,hv:1.79,piel:'#f0c39c',pc:'#e0b44e',est:11,cab:'nico',tipo:'menudo',ten:'#e9ebf2',cin:'#d9252f',fes_:1,fr:['¿Viste eso? ¡Dime que lo viste!','¡Soy un cohete con tenis!']},
 bruno:{n:'Bruno',num:4,hv:2.02,piel:'#8f5838',pc:'#3a241a',est:10,cab:'bruno',tipo:'enorme',ten:'#e9ebf2',fes_:2,fr:['Cerrado','No']},
 victor:{n:'Víctor',num:9,hv:1.98,piel:'#f0c8b0',pc:'#b0b0c3',est:11,cab:'victor',tipo:'fino',ten:'#17151c',fes_:2,fr:['Siguiente','Demasiado fácil']}};
// su retrato, para los avatares
const RETR={nico:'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',damian:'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',bruno:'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',victor:'UklGRrQQAABXRUJQVlA4WAoAAAAQAAAAnwAAnwAAQUxQSJMFAAABoIZt2/FGepIUW/cY27Zt27Zt27btmbXGtqdYe+yprej+Uexs3vv9fu4RERMg/0/UZFg8O8yYMWP1ii9ufrtnehmL8ci/NBhZTbxSo1L9utOKGwTPmktW7nyLf5todTjwRXEj4DsyJBUf/3HLqtk01/nkb/hv7amh9XRWal8sXDBhsp+2mvwDF/1xQzk9zUuD674badHQPCdc+usyujHPc8LF39XXS50rTrj8sxoaCVidCBWfd9FGnmtQ1Lm7gB5y34C6f3fXQa4bUNkxg1/uG1DbMYFdsR+gespAbo1/h/opQ5g1jwJD2+YAWs2jQPJGBVIdo0AzYm4jb0J9k8DU/njXwCJmJqaicxNBN+nyAA8WBYeeiwNf25NDNUwU8o46EwauCWlAxPU5dX2FZN4xp1PJnKzcqHVRYZrvhC2d89Q3ThJprYSqW6u/AFjDvmtpOQ2Wb/IxCZj7xvri27kNc4p0tNPAUTOR0o3a1PKV9J/8CqJdiXj6S8ambWD6JgePLHawU8FWPtkeg2tyezr9wPZVCTLmG3QQlIdLUysf3MjFxHwGjG/kJtLUSsiWjKvZeZwG4Zjx048ONbEol8AIR8XiLixXgnJifaGZ7zUnbOHRF6Sji7LwusoK20gEfAfa1uEUAk6BeEwVAv4nQf23MsoFngTx1CDgjodi+e4gQysn+5DBYVjrplSDIDzYZQVCznDCfanwxbkZHgrl2bChp3kdkNrkW1LOnuLVorOvQmazSUpEA2sliFDYCSfwyF1MPqL4NuCej8czQvFldgDO5aJ8qWj8WVRyhBGy13TbDkQVUm4b4uuJFI0mhGYic1Jw3F2xUnG2wSJSKZFRDxFp9hzd1LJsC58kItLQymiIiEiFO3fzKlX/8ERTuk5gPDOd5B5VWiXPPj2zSfrecBKan4G4i8oelQtKhmPifyG0LiPFTZLx/GO7CR2hkPnk8d0JXaBSskGReD4XqYjF4y6fb7mIbOEzhU17J4/wl+kc9dgUCOdx6lm6d3nZVEri8fBVLIAHZjZbQfTLzwCsF7KBT5nsuwCgG5uqDibBfyLx18pseoLpj3F4ecWXzWYqd504uVjIul2m8gSJ/Zuyyf6OykvczZOXTXkrk6RLOCZ0/f9mErkL8/mYjjN5P/dpVz4ylsnbrmcrEyqbTORpnWVFCHmGEHlctJQ/IRlAZL9JTIzcdzppdBTS7iEsgrxZSY2XJPoK794OCkFexGQ1hb7C3OshgSAvalL6tXp9hfxAu2rBXuyk48Z9y1cqYzsX1F20WEOZZz5eosf6yhwWXaozShv1VEkqpo1WqgR5aqOfKttEm31VaWd0fg4wOjPF4MSVNDp7RaMDlIgtp5OZShwSnc5SYqXhWaOVlkoc1ko9JT7VSn0lThie44bnW61US1NhnVY8H6owSitySYHoglrx/VOBDz5aKZegQJifVlpCBV+tLFIhKrdWPlUhvpROPIOUKKmTwrHGpbx7ukYwKuZJuyzpRiuRVk8D2c8mVhIRsZxVIqU6vw4PsFJEpOgRKBmVnZ335AQE5xCRyv9AzacluXn1OQ/girdI3cdQ9NT4HsQKjw9Fht/nnBAHVQ8VfTucVbXtkcj8FztUdb6vshZzGfn3OBMPko8aRGClhU3hBb+B6GfrgC0WJqYmO8JA1bo/HNhVmEbOjlfSwNYaCeDNpOzKueUQybfoFXj/OTGbUr7ZcmZr8ekbcP9jYjZlcjepX2zgFQf4/zkxlxLl+3dpu/AxNPni5Mkvu/q5lKXNsoXDjkVDr3+samB2FXOHS3/vvZEK/dovzGyczQXcOl6DLRm6tn34YnCe/8at8w1oP/KLgfk/mqnpTRjDiHNDi32UesfjYRzDrsyrYvoXTY4nwGAm315YzyMrKTCiKY+WtHDPBABWUDgg+goAANA2AJ0BKqAAoAA+bTCURyQjIiMpU+t4gA2JZQhwAZZf5KNS8554R/SfPO24nPUc6T1t/oS+W/7Nf7cYUH/Yvw78Ku//zae9/b3+q+2znbn/fuOJ3bQ4AEAW7P9dv+H6Lf/E5BCgH/OP7j6IWfL9B/0XsG/rTvtf7PHkNyRqfvJa2A0kFldqBjj00P7suWYw/1wd85Xjv4UTfcqrxbyvyIYK13nay9qfrNQYAWy/dMsDHemGwtUl0r0fmNHdGuoV2CSiK4kIwadaOATxcELAKdmLZqvwW7aCeQdHyHPprWaMA0ieYn1qjmRdz/1MgnV+0WrVvGjdyLTwqXpRND4dopvkEhu+CqPlDmWBbBuPKKryPLHvIrWmBAL2LhUpsLih6Pi+nIfmMZULgomg8eFHyFVUO6mOJCbwl7yCqXHSPx0lwN9V4CNqDp7V/ecl7w9XsoGYki4nnBSAidxTnmP4nNlonSd2E8XQeG+GW6YlbglZsNO/BdvIyneM6S2mC82uhIyYJNu5ZD+wWYPl7ldA6Q/Rn3CjASP9dCQZkDu8QkD1C6V8az4jWgM1SieF/MfguFs3FNqg6PuH6OIO7reMAAD+1cmEz/xfVacBYnbL2K2Lg+yp7FHK/94BAOX/Cctv8OuSMlWJQFicI5CLV779sBBHVx+OyE0hoHrIBM4oxdL/jlf/7Stcx/Saj9A7HEQzMCMId4WdcXPkX1wy8FXZBf6JifLLuaVTdx7fSlfCow5YvQ/vxlOKnPJSrS+KvPpnptVLtUEsg30CZM0duIphZKs8VfrqNnYlNo+scWs9L6sGodmL+LJ3AhISJ//E6GA9Uf8nTs280eRVaRWr49wpPchrIIjN0FHMAzDtRaleGooRhpr3VvuyoNKbbNKkJcID+hbOpnAhOhn8o/r9T9gV7rhVDPcLhTJy94+QhRE5EzGVjeS2shp/C4xDX+t4RbNZIXShAmQxxawwaMgMyQJsTt7tetgJIFMVlhL8OyEEdWPUy1c6LCllWCUmqu+v4af227j38VCKfllms2wqwWty2PUcs1mz8lpxCsd9bjWuQylGkjJ73740RRXreZXNvWWmMUnJlisoRBPvsP+aWNx+0bC5l+sd0C4PC14/La3l+8UmrItDn+tvzQYET/zJxi1C4th/3u+CjM+4IJnU9rKiSucucU/wEXswkMHLbGaGNGLrCuHhxeWC6ETGl4hRyc+bvI54ZxCRrq6r4CuWOjxRv/47xr2mUQXIrQj+7R6jAo7m/tt13Gi7RCf6nNZMh/Wi1fKWSGUGC79+MmjNbNPGf+VaF9hAMGB/uur76m+yvx0yiiIflSBLLxVdBjbgpM4Sd9PN3xtTRhHB4LPMrSlULKN9vtQSsXNWKBhOVvZfV9V/zlZYCf3VF9O83OhUUQ/1h0uYQDb5C3GBiL98/Lnp5aHrXnK2rXQmu6J5onRuHaj39wHm3kLGD4f+K1Z2LhnvXuQAngjqGFoAefUnxEjGGB5FTUmsqLAPK4AJEf0jMVx8M+i7PVPcBR71jNpptHpnMYApl+8LX1nyBmRx4W+UwiVnOXVtX+kSj17Q2734fV7U1mqBp4Nyk9HhwYCPE0/8irOFTOC2IZCJDqoYfuWUSeyYbrDP/Arb1YVeFarXkbuSFE0imKmuGHn4ZXFgjU1xZdPeyHrRyviLOa5U3AF80bvN8wlWaVrrXrq38SyjfMEppagRb/bUkhQ6iEM8ykRo0ksc7woRUzNFQ1514GQvZt+v6eUVnY2/xylm28qBwnXzyyhohTt66/Qx1sGjCw/HQkh81bMyyJwFjrAxn07PJPlhmAsmMb0MHbIV66bT6M2tGLsM6OcRX9BCpiUYHASV8xFjWNjOYNDFmJL6k7qk29+IiUGWqfPHw/qZmj9N42MOULZHT435suXfhDlvavIjtKGHVgpuF9+gq8hj9VVbBwyN26BoT06GZBRffRM5+sef5LQc0vZx6lnOSB7RVZGJO9vBDeGrpY+RVkWX3C810rBILsgk4Mz5PTWDRBLZeaKtJ8/Jn6og7H1ypAF0/v/TLiwLzSLLYXB/Z7WZlM7z283/NYEGzW60V7knt7d98WOe4061sH3J1rNcVR8Iu5bNfquFj0WCMRH4nDCGcudVK7Uq0MTEzyOVD2U24tZIQdpH4x4SgxNwE81ARpulAhGiENFH5z9iii+47cAd2N1JARUiu1+i/76l/S9hsmOPA+JXQWIXk+xWIQf1+QuZSmrHnp/3wMKc7/IMv596mDPPkqlvh7+lozvYnLCdHhs2XNk8VhBYPR+HHJYSbbApBygMj3QTmPAwdthRxvDkIS8Slv1uNW0lZKhyodfl9ewzYD2L43aYfdzLNU8ne0D2b/KpTkIXkc9IQTyQ2aSF4YVZo88MzY5ybAuSwqdnRKCCAS3IA+QDus58dpP7uwac2PGXJahgNv3E9dRi3yuVRhWhaVCr/0JT1WrEZrWejM60rG3or/qeWFTh3DzGHKTy/P6uz8zd554naKCZnTeb/fisg9TqUp3ehfKFhvI76MyocGQSj0mc/ulDo6QE02XDfo4p5mWBuKswfI+wL4JzvlCko+u9v+VfzLdGCKR+oW+rJhwJK/iTCKCoq2R/UyHg3LAX8Sl4eGZKjSjBfqJNfSFJaNgIO8jsSktaEH9AKRzMxV0/BHevItIwt6Bs17DNTbrEdEYmZ425vfqE1ft65SP6AOdaaHSmkLa4Y3jZ1PJJ787LZXFlT7EPqR02u485mopBcUEyE6f7JaDbwmvRsx979MbekocBIE/0uaIZRJt235EACRNEU1mqgUBAZ0HMehAeq3NmJ2S/moszR0LfZOJS+stoF/NbyRG8pCrT/BP033P+VLviqsICf5zdoLqFUUSjmrb7C0pXvRZJYq0mcIZgXDLqRzmRVLDpue9Vmai+qI0ICO9Gfu/LKLcBJd+wbN5ujovCekjCzKoXmCc5fay455663lkxfucYTcwN45VzVqaYsYX7otoZz1r0hd4ZQaqorUWIrGRo88OKsyp6I337b7913DHk3MHhyLKnBp21/v5lHBhSe0cBaH5Tsyc339NCh0vRMwCz8QWZZGxbeyxoOwmgRrlZRtfUhoS8JwZGIATJFuP7a9zoM/I193NFvX/thnw//80Xa+WXBsUDXq/sO8rIZDKFDIcdC2rFpuPh8ezS1rTN29VkdvO/m6U/Vh/IQz2tSHPHBXsk5PI1QqGoTzt4qAYHmhE+Hzpb9/JTDR+KBFj+bXlx8mJnLbbVyBOOIJzr82sB7MiV5VlBl5VxCC8SjPMjARZgeGrcmTI6HasW1BkpO36lwIhYZiZlE6LkXEPHxtGfjnSPGIRefdRZwm4HZI5ZSDOi8A6NZoXrdQZiG7eG25vVnDlAQRpvH3bskOcn1hIQ/zaWyPV9BdclYlK1qFIF6WuG1b589Q1oXdnPUGFIv3QM3wooBbnnf/boAUTGU39YYFjth4UXYV2Wz+awTf13/PVWc/Xn/rSWNXOqMZjsyA57gbLrQDgRmPNIUTsi/KRvjAxMmXWcQzh1v1V0nG7Xdlr9QXA/dK271l3ti3I1M+MMgJl0yqiBtCcdpofRRUQvdyaHP8W6RZLMLWAyuIPvsswZa+VF7WrbD9VM7Amq34pvEjBRIKRv7fYpxqkmtwwJEgAHS5pDvXedgTMlKxhUyyFOMf5+hzC1HiqN/b+pt1AgX8Rbf9L7Xns0hS/4c0FTgart+MBQxiidlDOkmtk7/hzdsYAA'};
for(const k in RETR){const i=RETR[k];(RETR[k]=new Image()).src='data:image/webp;base64,'+i}
const MODK=Object.keys(MOD),MODP=[0,1,2,3,0,2,1],MODN=[0,0,0,0,14,18,3],mod=k=>({ap:MOD[k].n,fem:0,dib:1,lin:1,...MOD[k]}),altV=p=>p.hv||p.h;
const viste=j=>j.map((p,i)=>({...p,...mod(MODK[MODP[i]]),...(MODN[i]?{num:MODN[i]}:{})}));
EQ.forEach(e=>{e.j=viste(e.j)});
const NOMROL={COL:'Colocador',LAT:'Lateral',CEN:'Central',OPU:'Opuesto',LIB:'Líbero'};

const S={get gim(){return !this.arena&&!!(this.his||ent)},fmt:'seis',n:6,modo:'demo',t:0,dif:1,largo:0,eq:[],hist:[],esc:1};
const b={x:0,y:0,z:1,vx:0,vy:0,vz:0,wx:0,wy:0,flo:0,fa:0,t:0,rot:0,en:null};
// Palanca en ejes de la cancha y botones fijos en dos juegos: defensa (Recibir, Colocar, Bloquear) y ataque (Rematar, Finta, Recibir).
// Solo cambian juntos, cuando la pelota pasa a ser del equipo o deja de serlo. El sacador ve los tres saques.
//   a: Recibir (saque normal) · b: Colocar / Finta · c: Saltar (saque flotante) · d: Bloquear / Rematar (saque remate)
// p* = momento en que se pulsó
let pref={fmt:'playa',dif:1,largo:0,pj:1,nom:'',mudo:false,ligero:false};try{Object.assign(pref,JSON.parse(localStorage.getItem('remate6x6')||'{}'))}catch{}pref.largo=pref.largo?1:0;pref.dif=[0,1,2].includes(pref.dif)?pref.dif:1;delete pref.apoyo;delete pref.v2;
const AYUDA=1;                // ayuda al moverse: muy leve, igual para todos y no se cambia
/* Uniforme de tu equipo: [nombre, camiseta, pantalón, líbero]. En línea manda el de quien crea la sala. */
const UNI=[['Azul','#1f5fd0','#ffffff','#e2263c'],['Rojo','#c4182c','#ffffff','#1f5fd0'],['Verde','#0c7d49','#ffffff','#e06b1c'],['Naranja','#dd5a0b','#1a1420','#1f5fd0'],['Morado','#6a2bb5','#ffffff','#ff8a1f'],
 ['Negro','#1d1b24','#1d1b24','#e2263c'],['Rosa','#cf2f86','#ffffff','#1a1420'],['Turquesa','#0a8390','#ffffff','#e2263c'],['Vino','#7a1530','#f2dfb8','#0f8a55'],['Militar','#56662a','#2a2f18','#c65a00'],['Negro y naranja','#16130f','#16130f','#ff9d14']];
const lejosC=(a,c)=>{const h=q=>[1,3,5].map(i=>parseInt(q.slice(i,i+2),16)),x=h(a),y=h(c);return hyp(x[0]-y[0],x[1]-y[1],x[2]-y[2])};
const visteUni=()=>{const u=UNI[clamp(pref.uni|0,0,UNI.length-1)];EQ[0].cam=u[1];EQ[0].sho=u[2];EQ[0].lib=u[3];EQ[0].nom=corto_(pref.eqn)||'Tocororos'};
function corto_(t){return String(t??'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,12)}
const nuevoInp=()=>({x:0,y:0,a:false,b:false,c:false,d:false,pa:-9,pb:-9,pc:-9,pd:-9});
const inp=nuevoInp();
/* Personas. Cada una lleva un jugador fijo (puesto = su índice) o, sola en 6x6, a todo el equipo (puesto = null). */
const yo={id:'yo',nom:'',eq:0,puesto:null,inp,mira:null,def:null,ctl:null,pide:-9,ayuda:AYUDA};
let us=[yo];
let ra=null,plan=null,pred=null,ctl=null;
const mira={x:6,y:0};yo.mira=mira;

function elenco(F,q){const v=[];for(const k of[...(q||[]).slice(0,F.n),...F.js,0,1,2,3])if(v.length<F.n){if(k>=0&&k<4&&!v.includes(k))v.push(k);else if(v.length<(q||[]).length)v.push([...F.js,0,1,2,3].find(z=>!v.includes(z)&&!q.includes(z)))}return v}
function nuevo(demo,cf={}){
  if(!cf.tuto)cierraTuto();cierraEnt();
  for(const u of us){for(const k of'abcd'){u.inp[k]=false;u.inp['p'+k]=-9}u.pide=-9;u.def=null}   // el reloj vuelve a cero: los toques del partido anterior no cuentan
  rep.buf.length=0;rep.toq.length=0;rep.voz.length=0;rep.k=-1;rep.ult=-9;repCorta();S.modo=demo?'demo':'juego';S.t=0;onda.a=0;onda.t=0;S.km=0;S.set=1;S.hist=[];S.cnt=S.cnt||{};S.fin=false;S.red=cf.red||null;S.tor=cf.tor||null;S.his=cf.his||null;S.nv=cf.nv||null;S.meta=cf.meta||0;
  S.fmt=cf.fmt||pref.fmt;const F=FMT[S.fmt];S.n=F.n;L=F.L;W=F.W;S.arena=!!F.arena;
  S.he=!!cf.he;const mio_=cf.eqs?cf.eqs[0]:cf.he?{...EQ[0],j:EQ[0].j.map((p,k)=>k===HSIT[cf.he.rol]?{...p,...cf.he}:p)}:cf.un?{...EQ[0],nom:cf.un[0],cam:cf.un[1],sho:cf.un[2],lib:cf.un[3]}:EQ[0],lista=(cf.eqs?cf.eqs:cf.tor?[mio_,equipoT(cf.tor.rv)]:cf.inv?[EQ[1],mio_]:[mio_,cf.riv?equipoT(cf.riv):EQ[1]]).map(e=>e!==mio_&&lejosC(e.cam,mio_.cam)<95?{...e,ori:e,cam:['#c8452c','#0f8a55','#47508f','#c65a00'].sort((a,c)=>lejosC(c,mio_.cam)-lejosC(a,mio_.cam))[0]}:e);   // si los dos visten parecido, el rival se cambia
  S.eq=lista.map((e,i)=>{
    const s=i?1:-1,ros=F.js?elenco(F,cf.ros&&cf.ros[i]):null,sel=ros?ros.map(k=>({...e.j[k],rol:'UNI',def:Math.max(.8,e.j[k].def),col:Math.max(.82,e.j[k].col),atk:Math.max(.8,e.j[k].atk),saq:Math.max(.72,e.j[k].saq)})):e.j;
    const js=sel.map((q,k)=>({...q,i:k,s,x:s*(4+k*.6),y:W+1.5,z:0,vx:0,vy:0,vz:0,tx:0,ty:0,cara:s<0?0:Math.PI,aire:false,esp:0,caido:0,pose:'listo',pt:0,fase:rnd(6),J:null,u:null,du:null,
      vel:(q.rol==='LIB'?5.9:q.rol==='CEN'?5:S.n<6?6:5.5)*(S.arena?.95:1)*(q.car==='rayo'?1.07:1)*(q.lig||1),alc:q.h*1.27,sal:(q.rol==='LIB'?.5:.72+q.atk*.2+(q.car==='salto'?.07:0))*(S.arena?.92:1)*(q.lig?1+(q.lig-1)*.7:1),est2:{r:0,b:0,a:0,d:0},mano:null,man:0}));
    if(i&&(S.tor||!demo&&!cf.tuto&&!S.red)){const k=nivel().pie;js.forEach(p=>{p.vel*=k;p.sal*=1+(k-1)*.6})}
    return{...e,tac:i&&!demo&&!cf.tuto?cf.eqs?e.tac||'parejo':cf.tor?TACR[cf.tor.rv]:Object.keys(TAC)[Math.random()*6|0]:'',id:e===mio_?0:EQ.indexOf(e.ori||e),i,s,j:js,ros,orden:sel.slice(0,S.n).map((_,k)=>k),pts:0,sets:0,red:null};
  });
  if(demo)us=[];
  us.forEach(u=>{u.ctl=null;u.def=null;u.pide=-9;if(u.puesto!==null)S.eq[u.eq].j[u.puesto].du=u});
  S.saca=rnd()<.5?0:1;S.saca0=S.saca;
  formar();
}
const otro=e=>S.eq[1-e.i];
// Partido rápido (0): un set a 11. Completo (1): al mejor de tres, el tercero a 7. Se gana por dos, con tope.
const LARGO=['1 set a 11','Mejor de 3'];
const meta=()=>S.meta||(S.set===3?7:11),cierra=(a,c)=>a>c&&(a>=meta()&&a-c>=2||a>=meta()+4);
// ¿a alguien le falta un solo punto? {p: true si además gana el partido}
const aUno=e=>!S.fin&&cierra(e.pts+1,otro(e).pts)&&!cierra(e.pts,otro(e).pts);
function bola(){const v=S.eq.filter(aUno);return v.length?{p:v.some(e=>e.sets+1>=(S.largo?2:1))}:null}
// Zona 1..6 → jugador. El líbero entra por el central zaguero, salvo cuando a ese central le toca sacar.
function enCancha(e){
  const r=e.orden.map(i=>e.j[i]);if(S.n<6)return r;
  // quien juega de central se queda siempre; quien juega de líbero entra siempre (y saca, como en el voleibol universitario)
  [0,4,5].forEach(z=>{if(r[z].rol==='CEN'&&!r[z].du&&!(z===0&&S.saca===e.i&&!e.j[6].du))r[z]=e.j[6]});
  return r;
}
const delantero=(e,p)=>{if(S.n<6)return true;const z=e.zon.indexOf(p);return z>=1&&z<=3};
const ir=(e,p,lx,ly)=>{p.tx=p.gx=e.s*lx;p.ty=p.gy=-e.s*ly};   // g* = dónde le toca pararse (se le muestra a la persona)
const lxy=(e,o)=>({lx:e.s*o.x,ly:-e.s*o.y});
function base(e,p){           // puesto especializado, ya cambiado de lugar tras el saque
  if(S.n<6){                  // uno a la net y el resto cubre el fondo
    if(p===e.red)return[.9,0];
    const f=e.zon.filter(q=>q!==e.red).sort((a,c)=>lxy(e,c).ly-lxy(e,a).ly);return S.n===2?[L*.68,0]:[L*.66,f.indexOf(p)?-2.3:2.3];
  }
  const f=delantero(e,p),r=p.rol;
  if(f)return r==='LAT'?[.75,3]:r==='CEN'?[.75,0]:[.75,-3];
  return r==='LAT'?[7.2,0]:(r==='LIB'||r==='CEN')?[6,2.9]:[6,-2.9];
}
// En 2x2 y 3x3 el bot mira dónde está su compañero: si la persona sube a la net, él cuida el fondo; si se queda atrás, él bloquea.
function quienRed(e){
  const h=e.zon.filter(p=>p.du),arr=h.find(p=>Math.abs(p.x)<2.8);if(arr)return arr;
  const bo=e.zon.filter(p=>!p.du&&!(p.caido>0));return bo.includes(e.red)?e.red:bo.sort((a,c)=>Math.abs(a.x)-Math.abs(c.x))[0]||h[0];
}
function formar(){            // orden legal antes del saque
  S.eq.forEach(e=>{
    e.zon=enCancha(e);e.red=null;e.blq=null;const saca=S.saca===e.i;
    e.j.forEach(p=>{p.caido=0;p.saltaA=0;p.fijo=false;p.mo=null;p.pose='listo';if(!e.zon.includes(p)){p.tx=e.s*(2+p.i*.35);p.ty=W+3.1}});
    let f;
    if(S.n===2)f=saca?[[L+.5,-1.2],[1,0]]:e.zon[0].i?[[5.4,-W*.5],[5.4,W*.5]]:[[5.4,W*.5],[5.4,-W*.5]];
    else if(S.n===3)f=saca?[[L+.5,-1.6],[1,0],[6.2,0]]:[[6,-2.3],[1.5,-.5],[6,2.3]];
    else f=saca?[[9.5,-2.6],[1,-3],[1,0],[1,3],[6,2.9],[7,0]]:RECEP[e.zon.findIndex(p=>p.rol==='COL')+1];
    f.forEach((q,z)=>ir(e,e.zon[z],...q));if(S.n<6)e.red=e.zon[1];
  });
  const e=S.eq[S.saca],p=e.zon[0];
  ra={fase:'pre',t0:S.t,saq:p,toq:[0,0],ult:null,ofe:null,golpes:0};
  plan=null;pred=null;b.en=p;us.forEach(u=>{u.def=null;u.pide=-9;u.mira.x=6;u.mira.y=0;u.mira.s=1});control();
  hudMarca();guardaPartido();
}

/* ---------- Jugadas ---------- */
const spin0=()=>{b.wx=b.wy=0;b.flo=0};
function lanza(v){b.sus=0;Object.assign(b,v);b.t=0;b.en=null}
function toca(e,p,tipo){
  const o=1-e.i;
  if(tipo==='bloqueo'){ra.toq=[0,0];if(S.arena)ra.toq[e.i]=1}else{ra.toq[e.i]++;ra.toq[o]=0}
  ra.ult={e,p,tipo};ra.golpes++;S.cnt[tipo]=(S.cnt[tipo]||0)+1;
  if(['saque','remate','finta'].includes(tipo)){ra.ofe={e,p,tipo};ra.blq=null}else if(tipo==='bloqueo')ra.blq={e,p,tipo};
  p.tg=S.t;apuntaToque(p,tipo);repGraba(1);if(ent)tocaEnt(e,p,tipo);
}
// dónde y cuándo tocó la pelota, y cómo estaba el cuerpo: con eso la mano llega justo a la pelota
function apuntaToque(p,tipo,t=S.t){p.to={p,tipo,t,b:[b.x,b.y,b.z],q:[p.x,p.y,p.z],cara:p.cara,u:null};if(!S.red&&S.modo==='juego'){rep.toq.push(p.to);if(rep.toq.length>24)rep.toq.shift()}}
function saltar(p,h,dx=0,dy=0){if(p.aire||p.caido>0)return;p.aire=true;p.vz=Math.sqrt(2*G*h);p.hs=h;p.vx=dx;p.vy=dy;p.z=.001;son('salto')}
const tSube=h=>Math.sqrt(2*h/G);

function sacar(tipo,fz){
  const e=S.eq[S.saca],p=ra.saq;ra.fase='lanza';ra.tipo=tipo;ra.fz=fz;if(p.u)ra.mira={x:-e.s*p.u.mira.x,y:-e.s*p.u.mira.y};
  const salto=tipo==='salto',lx=salto?L:L+.35,z=p.alc+(salto?p.sal*.92:-.02);ra.carga=null;
  b.x=p.x-e.s*.25;b.y=p.y;b.z=1.5;
  ra.con={x:e.s*lx,y:p.y,z};
  lanza(globo(b,ra.con,salto?6:tipo==='flota'?2.75:3.2,salto?.6:0));
  const f=libre(b,b,SP0,z);ra.tc=S.t+f.t;
  p.pose='alza';p.pt=S.t;
  if(salto){ra.tj=ra.tc-tSube(p.sal)*.9;p.tx=e.s*(L+.75);p.ty=p.y}else{p.tx=e.s*(L+.6);p.ty=p.y;ra.tj=null}
  if(p.u&&!tut)cartel(SAQ_[zonaS(fz,KS[tipo])],p.u);
}
/* El medidor del saque: un semicírculo con el verde en el centro, amarillo a sus lados y rojo en las puntas. La aguja va y vuelve.
   El verde cambia con el saque: ancho en el normal (el seguro), mediano en el remate y finito en el flotante. */
const ZS={a:[.13,.36],c:[.036,.2],d:[.068,.25]},KS={normal:'a',flota:'c',salto:'d'};     // medio ancho del verde y del amarillo
const zonaS=(f,k)=>{const d=Math.abs(f-.5),[v,a]=ZS[k]||ZS.a;return d<=v?2:d<=a?1:0},SAQ_=['¡Muy mal!','¡Casi!','¡Saque perfecto!'];
/* Ritmo de la aguja: segundos que tarda en llegar al verde. Cada saque trae otro, siempre bien distinto del anterior, para que nadie se lo aprenda.
   Solo cambia la espera: el verde se cruza siempre igual de rápido (CRZ, recorridos por segundo), así un ritmo lento no lo regala. En el tutorial es fijo. */
const AGU=8;      // segundos que se puede aguantar el saque apretado; luego sale con la aguja donde esté
const LLEG=[.3,.45,.6,.75,.9,1.05,1.2],CRZ=1/.85;
const ritmo=u=>{const v=LLEG.map((_,i)=>i).filter(i=>u.rit===undefined||Math.abs(i-u.rit)>2),w=v.filter(i=>i!==u.rit2),q=w.length?w:v,i=q[Math.floor(Math.random()*q.length)];u.rit2=u.rit;u.rit=i;return LLEG[i]};
function aguja(t,A){const m=x=>{const u=x/A;return .5*(u-2*u*u+u*u*u)+.5*(3*u*u-2*u*u*u)+A*CRZ*(u*u*u-u*u)},x=Math.max(0,t)%(4*A);return x<A?m(x):x<2*A?1-m(2*A-x):x<3*A?1-m(x-2*A):m(4*A-x)}
function afina(v,q){           // corrige la salida contando el temblor: la pelota cae justo en q
  for(let i=0;i<6;i++){const f={...b,...v,t:0};let n=0;while(n++<1400&&paso(f,H)!=='piso');v.vx+=(q.x-f.x)/f.t*.95;v.vy+=(q.y-f.y)/f.t*.95}
  return v}
function golpeSaque(){
  const e=S.eq[S.saca],p=ra.saq,salto=ra.tipo==='salto',flota=ra.tipo==='flota',f=ra.fz;
  const zo=zonaS(f,KS[ra.tipo]),k=salto?2:flota?1:0,tu=tut?.3:1;ra.zo=zo;
  // verde: va donde apuntas; amarillo: menos fuerza y menos puntería; rojo: floja, y con flotante o remate muchas veces se queda en la net o se va
  const err=(zo===2?[.1,.1,.25][k]:zo?[.45,1.05,1.45][k]:[1.1,1.9,2.1][k])*tu+(1-p.saq)*(tut?.2:1)*(zo===2&&p.u?.1:k?.6:.35),mal=!zo&&rnd()<[.12,.55,.7][k];
  let x=ra.mira.x;if(mal)x=rnd()<.6?e.s*rnd(.2,1.2):-e.s*(L+rnd(.8,3));       // corta, a la net, o larga
  const q={x:x+gauss()*err*(mal?.2:1),y:ra.mira.y+gauss()*err*.8,z:R};
  let v;
  if(salto)v=recto(b,q,[16,21,30][zo],[24,28,64][zo],zo===2?.06:rnd(.02,.2));
  else if(flota){v=recto(b,q,[9.5,13,15.5][zo],0,.28);v.flo=zo===2?7:4;b.fa=rnd(6.28);if(zo===2)v=afina(v,q)}      // golpe seco, sin giro: la pelota va temblando y cambia de rumbo
  else v=recto(b,q,[10.5,12,13.5][zo],7,.4);
  lanza(v);toca(e,p,'saque');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.09};p.pose='pega';p.pt=S.t;
  ra.fase='juego';son(salto?'remate':'golpe');if(salto){impacto(b,[.25,.5,1][zo]);if(zo===2){onoma(b,'¡BUM!');polvo(b)}}
  p.esp=.15;S.eq.forEach(q=>acomoda(q));trasToque();
}
function acomoda(e){if(S.n<6)e.red=quienRed(e);e.zon.forEach(p=>{if(!p.aire)p.fijo=false;if(p.u&&p.u.def==='rec'&&S.t-(p.mx||-9)<3)return;ir(e,p,...base(e,p))})}

// hacia dónde salió la pelota del último toque
function rumbo(){const o=ra.ult&&ra.ult.p&&ra.ult.p.to,v=hyp(b.vx,b.vy,b.vz);if(o&&!o.u&&v>.1&&S.t-o.t<.1){o.u=[b.vx/v,b.vy/v,b.vz/v];o.b2=[b.x,b.y,b.z]}}
function trasToque(){rumbo();pred=predecir(b);pred.t0=S.t;planear()}

/* Un equipo sin personas no persigue la pelota hasta las vallas: si cae más allá de esto, la deja ir. */
const FUE=1.5,lejana=(e,c)=>!gente(e)&&(Math.abs(c.x)>L+FUE+.4||Math.abs(c.y)>W+FUE+.4);
// tope al salirse: quien ya estaba más afuera (al sacar) puede volver, pero no alejarse más
const topaF=(e,p,x0,y0)=>{const X=gente(e)?L+3.5:Math.max(L+FUE,Math.abs(x0)),Y=gente(e)?W+3.2:Math.max(W+FUE,Math.abs(y0));if(Math.abs(p.x)>X)p.x=e.s*X;if(Math.abs(p.y)>Y)p.y=Math.sign(p.y)*Y};
function buscaRecibidor(e,opt={}){
  let mejor=null;const now=S.t-pred.t0,saque=ra.ult.tipo==='saque';
  for(const p of e.zon){
    if(p===ra.ult.p&&ra.ult.tipo!=='bloqueo')continue;
    if(opt.no===p)continue;
    const w=Math.max(p.esp,p.caido)+(p.aire?.35:0);
    let cand=null;
    for(let i=0;i<pred.c.length;i+=3){
      const c=pred.c[i],dt=c.t-now;if(dt<0||c.x*e.s<.02||c.z>1.15||c.z<.22||lejana(e,c))continue;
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
function buscaPase(e,opt={}){        // segundo toque: el colocador si llega; si no, el que mejor pueda
  const now=S.t-pred.t0;let mejor=null;
  for(const p of e.zon){
    if(p===ra.ult.p&&ra.ult.tipo!=='bloqueo')continue;
    if(opt.no===p)continue;
    const w=Math.max(p.esp,p.caido)+(p.aire?.3:0),za=p.h*1.17;let cand=null;
    for(let i=0;i<pred.c.length;i+=3){
      const c=pred.c[i],dt=c.t-now;if(dt<0||c.vz>0||c.x*e.s<.05||c.z>za||c.z<.3||lejana(e,c))continue;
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
  if(ra.ult.tipo==='saque'&&ra.ult.e===e){acomoda(e);control();return}      // el saque tiene que pasar la net solo: nadie de su equipo lo puede tocar
  // quien no tiene la pelota se prepara para defender
  const D=otro(e);
  if(n===0){
    const m=buscaRecibidor(e);
    if(m){
      const c=pred.cae,fu=Math.max(Math.abs(c.x)-L,Math.abs(c.y)-W)-R,ajena=ra.ult.e!==e;
      const fuera=ajena&&fu>0;
      if(!(fuera&&!(m.p.u)&&fu>.12&&rnd()<.55+hab(e)*.4))
        plan={tipo:'recibe',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,fuera:fuera&&!!m.p.u};
    }
    if(plan){preparaAtaque(e,plan.p);if(ra.golpes>1)voz(plan.p,'¡Mía!')}
    if(e.zon.some(p=>p.aire))e.zon.forEach(p=>p.fijo=p.aire);
  }else if(n===1){
    const m=buscaPase(e);
    if(m){plan={tipo:'pase',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<m.p.h*.95};
      preparaAtaque(e,m.p);plan.op=opciones(e,plan);
      plan.eleg=porDefecto(e,plan)}
    acomoda(D);
  }else{
    const m=buscaRecibidor(e);
    if(m)plan={tipo:'manda',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z};
    acomoda(D);
  }
  control();
}
// opción más cómoda: la que cae más cerca de donde ya está el rematador
const LY={4:3.6,3:.6,2:-3.4,6:.2};
/* A quién se la coloca una persona. Palanca vista desde su cancha: x adelante, y a su izquierda.
   A un lado: el de ese lado. Atrás: el zaguero. Sin moverla: rápida al que esté más cerca. */
function aQuien(e,pl,x=0,y=0){
  const op=pl.op,k=Object.keys(op),ly=o=>lxy(e,op[o]).ly;if(!k.length)return;
  if(x<-.5&&-x>Math.abs(y)&&op[6])return'6';
  if(x>.5&&x>Math.abs(y)&&op[3])return'3';
  if(Math.abs(y)>.35)return op[y>0?4:2]?y>0?'4':'2':k.sort((a,c)=>(ly(c)-ly(a))*Math.sign(y))[0];
  if(op[3])return'3';
  const d=o=>hyp(op[o].x-pl.p.x,op[o].y-pl.p.y)+(o==='6'?3:0);return k.sort((a,c)=>d(a)-d(c)||Math.abs(ly(a)-LY[a])-Math.abs(ly(c)-LY[c]))[0];
}
/* La palanca marca a un compañero y se queda marcado aunque la sueltes, hasta que marques otro.
   Si ya venías corriendo con la palanca puesta, eso no cuenta como escoger hasta que la muevas o la dejes un momento. */
const sel={k:'',t:-9,o:null,ini:null,libre:false};
function marca(e,pl,x,y){
  const k=[ra.golpes,S.eq[0].pts,S.eq[1].pts,S.set].join(),n=hyp(x,y)>.35,o=aQuien(e,pl,x,y);
  if(sel.k!==k||S.t<sel.t||S.t-sel.t>.3)Object.assign(sel,{k,o:null,ini:n?o:null,libre:!n,t0:S.t});
  sel.t=S.t;if(!n||o!==sel.ini||S.t-sel.t0>.4)sel.libre=true;
  if(n&&sel.libre)sel.o=o;
  return n?o:sel.o&&pl.op[sel.o]?sel.o:aQuien(e,pl);
}
const porDefecto=(e,pl)=>pl.p.u?aQuien(e,pl):lado(e,pl.op);
const lado=(e,op)=>Object.keys(op).sort((a,c)=>Math.abs(lxy(e,op[a]).ly-LY[a])-Math.abs(lxy(e,op[c]).ly-LY[c]))[0];
const gente=e=>us.some(u=>u.eq===e.i);
const hab=e=>S.modo==='demo'?.68:gente(e)?(S.red&&!S.tor?.62:S.n===3?.86:.72):nivel().hab,reac=e=>S.modo==='demo'?.2:gente(e)?.16:nivel().reac*tac_(e).def;
function preparaAtaque(e,ocup){
  if(S.n<6){
    const q=e.zon.filter(p=>p!==ocup),k=W/4.5;
    if(ra.toq[e.i]===0){       // alguien recibe: el más cercano a la net viene a colocar
      q.sort((a,c)=>Math.abs(a.x)-Math.abs(c.x));if(q[0])ir(e,q[0],1.3,-.4);if(q[1])ir(e,q[1],4,lxy(e,ocup).ly>0?-3*k:3*k);
    }else{q.sort((a,c)=>lxy(e,c).ly-lxy(e,a).ly);q.length===1?ir(e,q[0],3.7,(lxy(e,q[0]).ly>=0?2.7:-2.7)*k):q.forEach((p,i)=>ir(e,p,3.8,i?-3.1:3.3))}
    return;
  }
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
// quien se tiró cuenta como rematador si ya estará levantándose cuando salga el pase; en 2x2 y 3x3 el pase alto le da tiempo de sobra
const enPiso=(p,pl)=>p.caido-Math.max(0,pl.t-S.t)>(S.n<6?.8:.3);
function opciones(e,pl){
  const o={},{lx}=lxy(e,pl);
  if(S.n<6){
    const q=e.zon.filter(p=>p!==pl.p&&!enPiso(p,pl)).sort((a,c)=>lxy(e,c).ly-lxy(e,a).ly);if(!q.length)return o;
    o[4]=q[0];o[2]=q[q.length-1];if(!pl.bajo&&lx<3){const d=p=>hyp(p.x-pl.p.x,p.y-pl.p.y);o[3]=q.length>1&&d(q[1])<d(q[0])?q[1]:q[0]}return o;
  }
  for(const p of e.zon){
    if(p===pl.p||p.rol==='LIB'||p.rol==='COL'||enPiso(p,pl))continue;
    const f=delantero(e,p);
    if(p.rol==='LAT')o[f?4:6]=p;
    if(p.rol==='OPU')o[2]=p;
    if(p.rol==='CEN'&&f&&lx<2.6&&!pl.bajo&&pl.p.rol==='COL')o[3]=p;
  }
  if(pl.bajo||lx>4.5)delete o[6];
  return o;
}
const rivalTiene=u=>ra.fase==='juego'&&!(plan&&plan.e.i===u.eq);
const suya=u=>!!plan&&plan.p===u.ctl;
function conjunto(u=yo){      // qué grupo de botones toca
  if(ra.fase==='pre'||ra.fase==='saque')return ra.saq===u.ctl?'saque':'def';
  return ra.fase==='juego'&&plan&&plan.e.i===u.eq&&ra.toq[u.eq]>0?'atq':'def';
}
function baja(k,u=yo,t=S.t){
  const n=u.inp;n[k]=true;n['p'+k]=t;const p=u.ctl;if(ra.fase!=='juego'||!p)return;
  if(conjunto(u)==='atq'){
    if(!suya(u)){if(k==='d'){u.pide=S.t;if(u.puesto!==null&&plan&&plan.t-S.t<=RY&&plan.t>S.t&&vaRayo(p)){saltaRayo(p);p.ry=Math.min(S.t,t)}else voz(p,'¡A mí!')}else if(k==='c'&&u.puesto!==null&&!p.aire&&!(p.caido>0)){u.pide=S.t;if(vaRayo(p)&&plan.t>S.t&&plan.t-S.t<.6){saltaRayo(p);p.ry=Math.min(S.t,t)}else{saltar(p,p.sal);p.pose='carga';p.pt=S.t}}}
    return}
  if(rivalTiene(u)&&(k==='a'||k==='d')){const m=k==='a'?'rec':'blq';if(u.def!==m){u.def=m;control()}}
  if(k==='d'&&puedeBrincar(u))saltaBloqueo(u,S.t-t);
}
const sube=(k,u=yo)=>{u.inp[k]=false};
/* Bloquear: se toca y salta en ese instante, sin mantener. Lejos de la net salta en el sitio.
   Solo se queda en el piso si le toca a él recibir y la pelota no acaba de salir de un golpe contrario. */
const altoBlq=()=>S.n===3?.6:S.n===2?.8:.74,enNet=(e,p)=>delantero(e,p)&&Math.abs(p.x)<=1.9;
// va a bloquear: está pegado a la net, la pelota es del rival y no le toca recibir
const vaBloq=(e,p)=>p.u&&ra.fase==='juego'&&enNet(e,p)&&(!plan||plan.e!==e||plan.p!==p)&&(!!plan&&plan.e!==e||b.x*e.s<-.2);
function puedeBrincar(u){
  const p=u.ctl,e=S.eq[u.eq];if(!p||p.aire||p.caido>0||ra.fase!=='juego'||conjunto(u)==='atq')return false;
  return rivalTiene(u)||!suya(u)||enNet(e,p)&&!!ra.ult&&ra.ult.e!==e&&S.t-ra.ult.p.tg<.3;
}
const frenteA=p=>p.s<0?0:Math.PI,deFrente=p=>{const m=frenteA(p),d=giraA(p.cara,m,1)-p.cara;if(Math.abs(d)>.3)p.cara=m-Math.sign(d)*.3};      // al pegarle nunca queda a más de un pelín de la net
const giraA=(c,m,k)=>c+(((m-c+Math.PI*3)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI)*k;
function saltaBloqueo(u,hace=0){ // hace: lo que tardó en llegar el toque de quien juega en línea
  const p=u.ctl,e=S.eq[u.eq],net=enNet(e,p);
  p.man=0;saltar(p,altoBlq(),net?(e.s*.46-p.x)*1.7:0,0);p.pose=net?'bloquea':'carga';p.pt=S.t;p.saltaA=1e9;if(net)p.cara=giraA(p.cara,e.s<0?0:Math.PI,.75);
  const h=clamp(hace,0,.12);p.z+=p.vz*h-G/2*h*h;p.vz-=G*h;
}
function eligeEquipo(u){      // solo en 6x6 con todo el equipo: a quién le toca
  const e=S.eq[u.eq];
  if(ra.fase!=='juego'){return ra.fase==='lanza'?u.ctl:ra.saq.s===e.s?ra.saq:null}
  if(plan&&plan.e===e)return plan.p;
  if(u.def!=='rec'&&plan&&plan.tipo==='ataque')return e.zon.filter(p=>e.blq&&e.blq.includes(p))[0]||u.ctl;
  if(u.def==='rec'){
    if(u.ctl&&e.zon.includes(u.ctl)&&!delantero(e,u.ctl)&&u.ctl.rol!=='COL')return u.ctl;
    return e.zon.find(p=>p.rol==='LIB')||e.zon.find(p=>!delantero(e,p)&&p.rol!=='COL')||u.ctl}
  const d=e.zon.filter(p=>delantero(e,p)&&!p.aire);return d.find(p=>p.rol==='CEN')||d[0]||u.ctl;
}
function control(){           // qué jugador maneja cada persona
  S.eq.forEach(e=>e.j.forEach(p=>p.u=null));
  us.forEach(u=>{u.ctl=u.puesto===null?eligeEquipo(u):S.eq[u.eq].j[u.puesto];if(u.ctl)u.ctl.u=u});
  ctl=us.includes(yo)?yo.ctl:null;
}

/* calidad 0..1 → destino del primer toque */
function recibir(p,cal,zam){
  const sv=ra.golpes===1&&ra.zo===2&&ra.tipo!=='normal',e=plan.e,manda=plan.tipo==='manda',v=hyp(b.vx,b.vy,b.vz),dur=clamp((v-9)/12,0,1);   // dur: lo duro que venía
  toca(e,p,'recibe');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.12};p.pose=zam?'plancha':'recibe';p.pt=S.t;p.est2.d++;
  spin0();son(v>12?'defensa':'golpe',.5+dur*.5);if(dur>.45){polvo(b);if(cal>.35){voz(p,unoDe(GRD));son('susto')}}else if(zam&&cal>=.14&&!manda)voz(p,unoDe(GRD));
  if(manda){lanza(globo(b,{x:-e.s*rnd(5.2,L-1),y:rnd(-3,3)*W/4.5+gauss()*(1-cal),z:R},rnd(3.4,4),.5))}
  else if(cal<.14){           // se le va
    const a=Math.atan2(b.vy,b.vx)+gauss()*.9,d=sv?rnd(3.5,7.5):rnd(3.5,7);lanza(globo(b,{x:b.x+Math.cos(a)*d,y:b.y+Math.sin(a)*d,z:.3},sv?rnd(1.7,2.8):rnd(2.4,3.6)+dur,sv?.2:.5));     // un saque en el verde sale más bajo, pero un compañero rápido la puede salvar
    voz(p,'¡Ay!');
  }else{
    const er=lerp(2.6,.15,clamp(cal,0,1)),m={x:e.s*Math.max(.35,1+gauss()*er*.55+(1-cal)*1.3),y:-e.s*(-.7)+gauss()*er,z:2.1};
    if(zam&&S.n<6&&gente(e)&&ra.toq[e.i]<3){      // desde el piso la levanta hacia la net, pero solo hasta donde un compañero pueda llegar
      const ap=lerp(3,3.6,clamp(cal+.15,0,1))+dur*1.15,T=Math.sqrt(2*(ap-b.z)/G)+Math.sqrt(2*(ap-.6)/G),h=e.zon.filter(q=>q!==p).sort((a,c)=>hyp(a.x-b.x,a.y-b.y)-hyp(c.x-b.x,c.y-b.y))[0];
      if(h){const al=(h.vel*Math.max(.15,T-demora(h)-.2)+.6)*rnd(.9,1.3),d=hyp(m.x-h.x,m.y-h.y);if(d>al){m.x=h.x+(m.x-h.x)*al/d;m.y=h.y+(m.y-h.y)*al/d}}}
    else m.y=clamp(m.y,-W-1,W+1);if(cal<.3&&rnd()<.3)m.x=-e.s*rnd(.5,3);
    lanza(globo(b,m,lerp(3,3.6,clamp(cal+.15,0,1))+dur*1.15,.35+dur*.9));
  }
  trasToque();
}
function destino(e,h,op,de){       // adónde va cada pase y qué tan alto
  const ch=h.alc+h.sal*.93,tr=!delantero(e,h),me=lxy(e,de);let lx,ly,ap;
  if(op==='4'){lx=.95;ly=3.9;ap=ch+1.05}
  else if(op==='3'){lx=.85;ly=clamp(me.ly+1.3,-2.5,3);ap=ch+.25}
  else if(op==='2'){lx=tr?2.5:.95;ly=-3.7;ap=ch+.95}
  else{lx=2.6;ly=.2;ap=ch+.9}
  ly*=W/4.5;if(h.u&&h.u.puesto!==null){const y=lxy(e,h).ly;if(Math.abs(y-ly)>1.5)ly=clamp(lerp(ly,y,.55),-W+.7,W-.6)}   // a una persona se la pone hacia donde está
  if(h.u&&h.u.puesto!==null&&op!=='3')ap+=.4;           // un poco más alta: da tiempo a llegar corriendo
  if(h.caido>0||S.n<6&&h===e.tirado){                     // viene del piso: tan alta como necesite para levantarse, correr y saltar
    const hace=h.caido/(S.n<6?1.35:1)+Math.max(0,hyp(e.s*lx-h.x,-e.s*ly-h.y)-.5)/h.vel+.5,z=b.z,T=a=>Math.sqrt(2*Math.max(0,a-z)/G)+Math.sqrt(2*Math.max(0,a-ch)/G),M=ch+3.2;while(ap<M&&T(ap)<hace)ap+=.1;e.tirado=null}
  return{lx,ly,ap,ch};
}
/* Relámpago: el rematador salta ANTES del pase y la pelota le va directa a la mano.
   Solo con buen recibo (alta y cerca de la net). p.ry = cuándo saltó a buscarla. */
const RY=.34;                 // cuánto antes del toque del colocador se puede saltar
const hayRayo=pl=>!!pl&&pl.tipo==='pase'&&!pl.bajo&&lxy(pl.e,pl).lx<3.2;
const vaRayo=p=>hayRayo(plan)&&plan.p!==p&&plan.e===S.eq[p.s<0?0:1]&&!p.aire&&!(p.caido>0)&&p.rol!=='LIB'&&delantero(plan.e,p)&&Math.abs(p.x)<4.6&&Math.abs(p.y-plan.y)<5.4;
const enRayo=p=>p.aire&&p.ry!==undefined&&S.t>=p.ry&&S.t-p.ry<1&&p.z+p.vz*.28-G/2*.078>p.sal*.3;   // ¿seguirá arriba cuando le llegue?
function saltaRayo(p){const e=plan.e,T=Math.max(.3,plan.t+.28-S.t);p.ry=S.t;saltar(p,p.sal,clamp((e.s*1.05-p.x)/T,-4.8,4.8),0);p.pose='carga';p.pt=S.t}
function relampago(p,h){
  const e=plan.e,hu=!!h.u;toca(e,p,'pase');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.12};p.pose='coloca';p.pt=S.t;son('pase');
  const T=clamp(hyp(h.x-b.x,h.y-b.y)/11,.24,.35),x=h.x+h.vx*T-e.s*.3,y=h.y+h.vy*T,z=Math.max(NET+.1,h.alc+Math.max(0,h.z+h.vz*T-G/2*T*T));
  let v={vx:(x-b.x)/T,vy:(y-b.y)/T,vz:(z-b.z)/T+G/2*T};
  for(let i=0;i<4;i++){const f={...b,...SP0,flo:0,sus:0,...v};for(let t=0;t<T-1e-6;t+=H)paso(f,H);v.vx+=(x-f.x)/T;v.vy+=(y-f.y)/T;v.vz+=(z-f.z)/T}
  spin0();lanza({...v,...SP0,flo:0,sus:0});pred=predecir(b);pred.t0=S.t;
  plan={tipo:'ataque',e,p:h,op:'3',t:S.t+T,x,y,z,tj:h.ry,tras:false,ruido:0,rayo:true,salto:true,pegar:!hu,dos:true,tb:hu?h.ry+.04:S.t};
  if(hu&&Math.max(h.u.inp.pb,h.u.inp.pd)>plan.tb){plan.pegar=true;plan.finta=h.u.inp.pb>h.u.inp.pd}
  h.ax=x;h.ay=y;h.fijo=false;voz(h,'¡Ya!');
  for(const q of e.zon)if(q!==h&&!q.aire)ir(e,q,Math.max(2.4,lxy(e,q).lx),lxy(e,q).ly);
  const D=otro(e),ve=Math.min(1,(e.ray||0)/3);e.ray=(e.ray||0)+1;armaBloqueo(D);   // ve: si se repite mucho, los rivales lo van leyendo
  D.blq.forEach(q=>{q.ty=lerp(q.ty,clamp(y,-W+.3,W-.3),.75*ve);q.saltaA=Math.max(q.saltaA,S.t+rnd(.17,.34)-.15*ve);q.noSalta=rnd()<lerp(.75,.4,hab(D))-.45*ve});
  if(hu&&!(S.red&&h.u.sinMira)){const m=h.u.mira;m.x=L*.72;m.y=clamp(-y*.5,-3,3)*-e.s}control();
}
function colocar(p,op,pr=1){
  const e=plan.e,h=plan.op[op],bajo=plan.bajo;
  if(!h){plan.tipo='manda';recibir(p,.5,false);return}
  toca(e,p,'pase');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.12};p.pose=bajo?'recibe':'coloca';p.pt=S.t;son('pase');
  const col=p.col*(bajo?.72:1),er=pr*(p.car==='pase'?.7:1)*lerp(1,.1,col)*(1+hyp(p.vx,p.vy)*.06),ch=h.alc+h.sal*.93,tr=!delantero(e,h);
  let{lx,ly,ap}=destino(e,h,op,b);
  if(h.aire)ap+=op==='3'?1.1:.4;      // saltó en falso: se la deja alta para que caiga y vuelva a saltar
  lx=Math.max(.45,lx+gauss()*er*.35);ly+=gauss()*er*.8;
  const q={x:e.s*lx,y:-e.s*ly,z:ch};
  spin0();lanza(globo(b,q,ap,op==='3'?0:1));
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
  if(h.u&&!(S.red&&h.u.sinMira)){const m=h.u.mira;m.x=L*.72;m.y=clamp(-c.y*.5,-3,3)*-e.s}control();
}
function armaBloqueo(D){
  acomoda(D);const y=plan.y,h=hab(D),solo=p=>p.u&&p.u.puesto!==null;
  const f=D.zon.filter(p=>delantero(D,p)&&!p.aire&&!solo(p)).sort((a,c)=>Math.abs(a.y-y)-Math.abs(c.y-y)+(a.rol==='CEN'?-.4:0)-(c.rol==='CEN'?-.4:0));
  const ya=D.zon.some(p=>solo(p)&&Math.abs(p.x)<2.2&&Math.abs(p.y-y)<2.6),doble=f.length>1&&(plan.op!=='3'||rnd()<.25);
  // sin puestos bloquea uno solo; si una persona ya está en la net delante de la pelota, el bot no se le encima
  D.blq=S.n<6?(D.zon.some(p=>solo(p)&&Math.abs(p.x)<2.8)?[]:f.filter(p=>p===D.red).slice(0,1)):f.slice(0,(doble?2:1)-(ya?1:0));
  // en el doble van hombro con hombro: los dos comparten el error, y si no caben en la orilla se corren juntos. Con una persona en la net, el bot se pone a su lado
  const er=gauss()*(S.n<6?lerp(.95,.5,h):lerp(1,.5,h)),HO=.64,m0=W-.3,[q0,q1]=D.blq,sd=q1?Math.sign(q1.y-q0.y)||1:0;let y0=clamp(y+er,-m0,m0);
  if(sd&&Math.abs(y0+sd*HO)>m0)y0=sd*(m0-HO);
  if(ya&&q0){const j=D.zon.find(p=>solo(p)&&Math.abs(p.x)<2.2&&Math.abs(p.y-y)<2.6),l=Math.sign(q0.y-j.y)||1;if(Math.abs(y0-j.y)<HO){y0=j.y+l*HO;if(Math.abs(y0)>m0)y0=j.y-l*HO}}
  D.blq.forEach((p,i)=>{
    p.tx=D.s*.48;p.ty=y0+(i?sd*HO:0);
    p.esp=Math.max(p.esp,lerp(.3,.06,h));
    p.saltaA=plan.t-tSube(.6)*.72+gauss()*lerp(.13,.035,h)+(plan.tras?.1:0);
    if(i)p.saltaA=lerp(p.saltaA,q0.saltaA,.6);
    p.noSalta=rnd()>Math.min(.95,(S.n<6?lerp(.45,.75,h):lerp(.4,.74,h))*tac_(D).muro);
  });
  if(S.n===6)f.slice(D.blq.length).forEach(p=>ir(D,p,3.4,lxy(D,{x:0,y}).ly*.55));
  else D.zon.filter(p=>!D.blq.includes(p)&&p!==D.red).sort((a,c)=>lxy(D,c).ly-lxy(D,a).ly).forEach((p,i,q)=>{const m=lxy(D,{x:0,y}).ly;const er=S.n===3&&S.modo==='juego'&&!gente(D)?nivel().er:0;ir(D,p,q.length>1?L*((i?-1:1)*m>0?.56:.7)+gauss()*er:L*.62+gauss()*er,(q.length>1?(i?-1:1)*W*.46-m*.12:-m*.42)+gauss()*er)});
}
/* Cómo saldría el remate si la persona tocara en este instante: 0 rojo, 1 amarillo, 2 verde. Usa las mismas cuentas que el golpe de verdad. */
function momRem(p){
  const q=plan,T=q.t-S.t,vb=b.vz-G*T,zb=t=>q.z+vb*(t-T)-G/2*(t-T)*(t-T);      // la pelota, contada desde donde se le pega
  if(!p.aire&&(q.salto||hyp(p.x-p.ax,p.y-p.ay)>=2.2))return 0;
  const an=p.aire?0:q.tj-.06-S.t;if(an>.24)return 0;
  const v0=p.aire?p.vz:Math.sqrt(2*G*p.sal),z0=p.aire?p.z:0;let t=0,z=z0,t6=9;
  for(;t<.7;t+=.01){z=z0+v0*t-G/2*t*t;if(z<0)return 0;if(t6>8&&zb(t)<p.alc+z+.6)t6=t;if(vb+G*T-G*t<0&&zb(t+Math.max(0,an))<=p.alc+z+.04)break}
  if(t>=.7||p.aire&&t6>.27)return 0;      // en el aire y todavía muy alta: el toque no contaría
  const al=clamp(z/p.sal,0,1),c=q.rayo?lerp(.8,1,al):q.seg?lerp(.75,1,al):al;return c<=.72?0:c<=.9||!p.aire?1:2}
function rematar(p,finta){
  const e=plan.e,o=otro(e),alto=clamp((p.z||0)/p.sal,0,1),parado=!p.aire,hu=!!p.u;
  let q=hu?{x:-e.s*p.u.mira.x,y:-e.s*p.u.mira.y,z:R}:null;
  if(!hu){                    // la máquina busca el hueco
    let mj=-9;for(let i=0;i<(S.n<6?5:10);i++){const c={x:o.s*rnd(3.2,L-.3),y:rnd(-W+.2,W-.2)};let d=9;o.zon.forEach(k=>{d=Math.min(d,hyp(k.x-c.x,k.y-c.y))});if(S.n<6)d=Math.min(d,S.n===2?2.2:2.5);const v=d+rnd(5)*(1-hab(e));if(v>mj){mj=v;q={...c,z:R}}}
    finta=!parado&&rnd()<tac_(e).fin;if(tut)finta=false;
  }
  ra.flojo=!!plan.flojo||parado;ra.rayo=!!plan.rayo;const cal=parado?0:plan.flojo?.12:hu&&!plan.dos&&!finta?(plan.seg?lerp(.62,.93,alto):alto*.93):plan.rayo?lerp(.8,1,alto):plan.seg?lerp(.75,1,alto):alto,ry=!!plan.rayo&&!plan.flojo&&!finta;   // saltar y pegar por separado da más potencia
  deFrente(p);toca(e,p,finta?'finta':'remate');if(!tut&&!ent&&ra.golpes>30&&rnd()<(ra.golpes-30)*.015){ra.seca=ra.golpes;o.zon.forEach(k=>{k.esp=Math.max(k.esp,rnd(.5,.9))})}p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.1};p.pose='pega';p.pt=S.t;p.est2.i=(p.est2.i||0)+1;
  if(ry&&q&&Math.abs(q.x)<L*.55)q.x=o.s*L*.55;      // muy corto habría que frenarla para librar la net
  if(finta){const d={x:o.s*(hu?clamp(Math.abs(q.x)*.45,1.6,4):rnd(1.8,3.6)),y:clamp(b.y+(hu?clamp(q.y-b.y,-2.5,2.5):rnd(-2,2)),-W+.3,W-.3),z:R};lanza(globo(b,d,Math.max(b.z+.1,2.8),0));son('pase')}
  else if(parado){lanza(globo(b,{x:q.x+gauss()*.8,y:q.y+gauss()*.8,z:R},rnd(3.3,3.9),.4));son('golpe')}
  else{
    const er=lerp(1.6,.42,cal)*lerp(1.35,.8,p.atk)*(hu?.9:lerp(1.7,.95,hab(e)));
    q.x+=gauss()*er*.8;q.y+=gauss()*er*.7;if(tut&&!hu)q={x:o.s*L*.7,y:b.y,z:R};      // en la lección de bloquear va derecho a las manos
    lanza(recto(b,q,lerp(14,hu&&plan.dos?34:31,cal*cal)*(p.car==='canon'?1.08:1)*lerp(.88,1.06,p.atk)*(ry?S.n<6?1.03:.95:1)*(hu?1:tac_(e).vel)*(hu||ry?1:lerp(.76,1.02,Math.min(1,hab(e)*1.25))),30,cal>.85?rnd(-.015,.12):rnd(-.15,.12)));
    son('remate',clamp(hyp(b.vx,b.vy,b.vz)/27,.5,1));if(p.u===yo)S.km=Math.max(S.km||0,Math.round(hyp(b.vx,b.vy,b.vz)*3.6));impacto(b,ry?1:cal);
    if(ry){onoma({x:b.x,y:b.y,z:b.z+1.1},'¡RELÁMPAGO!');if(!S.red)hielo=Math.max(hielo,.11)}
    else if(hu)cartel(unoDe(cal>.9?MSG[2]:cal>.72?MSG[1]:plan.flojo?MSF:S.t<plan.t-.03||p.vz<0?MSP:MSG[0]),p.u);
    if(!plan.flojo&&!ry&&(hu||rnd()<.6))voz(p,unoDe(GRR));
  }
  // reacción de la defensa
  // lo que se repite, el rival lo va leyendo (fi: fintas, ray: relámpagos, sg: de segunda); al cambiar de jugada se le olvida
  const D=otro(e),lee=n=>1-Math.min(1,(n||0)/3),mas=finta?0:ry?(S.n<6?.11:.05)*lee(e.ray-1):plan.seg?.14*lee(e.sg):hu&&cal>.9?.09:0,duda=finta?(S.n===2?.62:.8)*(.1+.9*lee(e.fi)):0,ve=ry?1-.55*Math.min(1,(e.ray-1)/3):1;
  D.zon.forEach(k=>{if(!k.aire)k.esp=Math.max(k.esp,(reac(D)+mas)*ve*rnd(.8,1.4)*(S.n<6?(S.n===3&&S.modo!=='demo'&&!gente(D)&&S.dif<2?S.dif?.72:1:.6):1)+duda)});
  const cu=(k,si)=>{e[k]=si?(e[k]||0)+1:Math.max(0,(e[k]||0)-1)};cu('fi',finta);cu('sg',plan.seg);if(!plan.rayo)cu('ray',false);ra.seg=!!plan.seg;
  trasToque();
}
/* El bloqueo de una persona casi siempre es punto: de cada 10 que vuelven al campo contrario, los bots solo salvan unos 2.
   En los demás la pelota baja al hueco más libre y nadie llega. */
const SALVA=.32;
function seco(e){
  let m=null;for(let i=0;i<14;i++){const v=i?{vx:b.vx*rnd(.8,1.5),vy:b.vy+gauss()*2.2,vz:Math.min(b.vz,1)-rnd(1.5)}:{vx:b.vx,vy:b.vy,vz:b.vz},c=predecir({...b,...v,t:0,sus:0}).cae;
    if(c.x*e.s<.3||Math.abs(c.x)>L-.3||Math.abs(c.y)>W-.25)continue;const d=Math.min(...e.zon.map(k=>hyp(k.x-c.x,k.y-c.y)));if(!m||d>m.d)m={d,v,t:c.t}}
  if(!m)return;Object.assign(b,m.v);ra.seca=ra.golpes;e.zon.forEach(k=>{k.esp=Math.max(k.esp,m.t*rnd(.55,.9))});
}
const ANM=.36;                // cuánto se corren las manos, en metros
function bloquea(){           // manos contra pelota, al cruzar la net
  const u=ra.ult;if(!u||!['remate','finta','manda','recibe'].includes(u.tipo)||ra.blqHecho===ra.golpes)return;
  const D=otro(u.e);if(b.x*D.s<-.42||b.x*D.s>.45||b.vx*D.s<=0)return;
  for(const p of D.zon){
    if(!p.aire||p.pose!=='bloquea'||Math.abs(p.x)>1.1)continue;
    const m=Math.abs(p.man),top=p.alc+.06+p.z-m*.05,dy=b.y-p.y-p.man*ANM,an=.24+R+(p.car==='muro'?.06:0)+m*.1;   // cubre más de ese lado y deja libre el otro
    if(Math.abs(dy)>an||b.z>top+R||b.z<top-.95||b.z<NET-.1)continue;
    const bo=Math.abs(dy)/an,al=top-b.z;
    toca(D,p,'bloqueo');ra.blqHecho=ra.golpes;son('bloqueo');b.wx=b.wy=0;
    const vx=b.vx;
    if(al<.12){b.vx=vx*.28;b.vy=b.vy*.4+gauss();b.vz=rnd(3.6,5.6);voz(p,'¡Toque!')}
    else if(bo>.74){b.vx=vx*rnd(-.15,.35);b.vy=Math.sign(dy)*rnd(3,6);b.vz=rnd(.5,3)}
    else{b.x=D.s*-.12*1;b.vx=-vx*rnd(.12,.36);b.vy=b.vy*.3+dy*3;b.vz=-rnd(2,6);impacto(b,.9);onoma(b,'¡TOC!');voz(p,unoDe(GRB));u.e.zon.forEach(k=>{k.esp=Math.max(k.esp,rnd(.2,.55))})}
    if(p.u&&!tut&&!ent&&al>=.12&&b.vx*D.s<0&&!gente(u.e)&&rnd()>SALVA)seco(u.e);
    b.t=0;b.sus=al<.12?.7:0;D.zon.concat(u.e.zon).forEach(k=>{k.esp=Math.max(k.esp,.1)});
    trasToque();return;
  }
}

/* ---------- Fin de jugada, rotación y sets ---------- */
/* Cada final de punto se explica en una frase, para quien no sabe de voleibol. RARO: los que más cuestan de entender; duran más y se repiten señalando la falta. */
const RARO=['Por debajo de la net','Tocó la antena','Por fuera de la antena','¡Bloqueo y fuera!'],
 POR={'Por debajo de la net':'La pelota tiene que pasar por arriba de la net','Tocó la antena':'Las varillas de la net son el límite: tocarlas es falta','Por fuera de la antena':'La pelota tiene que cruzar entre las dos varillas','¡Bloqueo y fuera!':'Rozó las manos del bloqueo antes de salir, por eso gana quien remató',
 '8 segundos: saque perdido':'Hay 8 segundos para sacar','Saque a la net':'El saque no llegó al otro lado','Saque fuera':'El saque cayó fuera de las líneas','No pasó en tres toques':'Hay tres toques para pasarla al otro lado','Remate a la net':'El remate no pasó la net','Remate fuera':'Cayó fuera de las líneas y nadie la tocó','Se cayó':'La pelota tocó el piso de su lado','Fuera':'La mandó fuera quien la tocó de último','¡Al piso!':'Cayó dentro de la cancha contraria',
 '¡As de saque!':'Nadie pudo devolver el saque','¡Bloqueo!':'Le devolvieron el remate en la net','¡Finta!':'La tocó suave, donde no había nadie','¡Punto de remate!':['Cayó dentro sin que nadie la parara','Pasó por el bloqueo y cayó dentro','La defensa la tocó, pero se le fue']};
function explica(i,t,n=0){cola('pq',[i,t,n]);const c=$('porq'),q=POR[t],e=S.eq[i];if(!e||S.modo!=='juego')return;$('porqG').textContent=i?'Punto para el rival':'Punto para tu equipo';$('porqG').style.setProperty('--c',e.cam);$('porqT').textContent=(Array.isArray(q)?q[n]:q)||'';c.hidden=false}
function punto(gana,texto){
  if(tut){if(ra.fase==='juego'){ra.fase='muerta';ra.tf=S.t;plan=null;tut.cae=gana.i;tut.txt=texto}return}
  if(ra.fase!=='juego')return;if(ent){puntoEnt(gana,texto);return}
  ra.fase='muerta';ra.tf=S.t;plan=null;
  const per=otro(gana),of=ra.blq&&ra.blq.e===gana?ra.blq:ra.ofe;let sub='';
  if(of&&of.e===gana){
    const dir=ra.toq[per.i]<=1;
    if(of.tipo==='saque'&&dir){texto='¡As de saque!';of.p.est2.a++;sub=of.p.n}
    else if(of.tipo==='bloqueo'&&dir){texto='¡Bloqueo!';of.p.est2.b++;sub=of.p.n}
    else if((of.tipo==='remate'||of.tipo==='finta')&&dir){if(ra.ult.tipo==='bloqueo')texto=Math.abs(b.y)>W+R||Math.abs(b.x)>L+R?'¡Bloqueo y fuera!':'¡Punto de remate!';else texto=of.tipo==='finta'?'¡Finta!':'¡Punto de remate!';of.p.est2.r++;sub=of.p.n}
  }
  ra.raro=RARO.includes(texto);ra.bp=[b.x,b.y,b.z];
  ra.txt=texto;gana.pts++;S.hist.push({g:gana.i,s:S.saca,txt:texto,n:ra.golpes});
  gana.zon.forEach(p=>{p.fes=S.t+rnd(.25);p.pose='festeja';p.pt=S.t});per.zon.forEach(p=>{p.pose='triste';p.pt=S.t});
  aviso(texto,sub);son('pito');emite('gana',gana.i);explica(gana.i,POR[texto]?texto:'',texto==='¡Punto de remate!'&&ra.ult.tipo!=='remate'?ra.ult.tipo==='bloqueo'?1:2:0);if(sub)luce(gana.i,of.p.i,rnd(of.p.fr.length)|0);
  ra.gana=gana;
  ra.finSet=cierra(gana.pts,per.pts);hudMarca();festejo(gana,sub?of.p:null);guardaPartido();
}
/* Festejos: quien hizo el punto choca la mano con el compañero más cercano; si con eso se gana el set, se juntan todos a brincar.
   Cada uno lleva p.mo (qué hace), p.fx/p.fy (dónde) y p.fm (hacia dónde mira). Los demás festejan en su sitio. */
function festejo(g,p){
  const z=g.zon;z.forEach(q=>q.mo=null);
  if(ra.finSet){
    p=p||z.slice().sort((a,c)=>hyp(a.x-g.s*4,a.y)-hyp(c.x-g.s*4,c.y))[0];const cx=g.s*clamp(Math.abs(p.x),2,5.5),cy=clamp(p.y,-2,2),n=z.length,r=[0,0,.46,.62,0,0,1][n]||.8;
    const o=z.slice().sort((a,c)=>Math.atan2(a.y-cy,a.x-cx)-Math.atan2(c.y-cy,c.x-cx)),a0=Math.atan2(o[0].y-cy,o[0].x-cx);
    o.forEach((q,i)=>{const a=a0+i/n*6.283;q.mo='grupo';q.fx=cx+Math.cos(a)*r;q.fy=cy+Math.sin(a)*r;q.fm=[cx,cy]});return}
  if(!p)return;const m=z.filter(q=>q!==p).sort((a,c)=>hyp(a.x-p.x,a.y-p.y)-hyp(c.x-p.x,c.y-p.y))[0];if(!m)return;
  const px=p.x+p.vx*.2,py=p.y+p.vy*.2,d=hyp(m.x-px,m.y-py)||1;if(d>7.5)return;const ux=(m.x-px)/d,uy=(m.y-py)/d,j=Math.max(0,d-1.05),a=j*.4,c=1.05*(S.n<6?1:.9);   // se encuentran a medio camino
  let x=px+ux*a;const min=g.s*Math.max(.45,g.s*x),X=min;p.mo=m.mo='choca';p.co=m;m.co=p;p.fx=X;p.fy=py+uy*a;m.fx=g.s*Math.max(.45,g.s*(X+ux*c));m.fy=p.fy+uy*c;p.fm=[m.fx,m.fy];m.fm=[p.fx,p.fy];
}
function pasoFestejo(){
  for(const p of ra.gana?ra.gana.zon:[]){if(!p.mo||p.aire||p.caido>0||hyp(p.fx-p.x,p.fy-p.y)>.3)continue;
    if(p.mo==='grupo'){if(p.pose!=='grupo'){p.pose='grupo';p.pt=S.t}}
    else{const m=p.co;if(m&&m.mo==='choca'&&!m.aire&&!(m.caido>0)&&hyp(m.fx-m.x,m.fy-m.y)<.3){for(const q of[p,m]){q.pose='choca';q.pt=S.t;q.mo='ya'}son('palma')}}}
  for(const p of ra.gana?ra.gana.zon:[])if(p.mo==='ya'&&p.pose==='choca'&&S.t-p.pt>.5){p.pose='festeja';p.pt=S.t}
}
function siguiente(){
  const g=ra.gana,p=otro(g);
  if(ra.finSet){
    g.sets++;S.parciales=(S.parciales||[]);S.parciales.push([S.eq[0].pts,S.eq[1].pts]);
    if(g.sets>=(S.largo?2:1)){S.fin=true;if(S.modo==='demo'){S.parciales=[];nuevo(true)}else final(g);return}
    S.set++;S.eq.forEach(e=>{e.pts=0;e.orden=e.orden.map((_,k)=>k)});S.saca0=1-S.saca0;S.saca=S.saca0;
    formar();aviso('Set '+S.set,'Gana el set '+g.nom);return;
  }
  if(S.saca!==g.i){           // recupera el saque: rota en sentido del reloj (zona 2 → 1)
    S.saca=g.i;g.orden.push(g.orden.shift());
    formar();if(g.i===0&&S.n===6){const r=$('rota');r.classList.remove('gira');void r.offsetWidth;r.classList.add('gira')}
  }else formar();
  const q=S.modo==='juego'&&!tut&&bola();aviso(q?q.p?PP:PS:'');
}

/* ---------- Simulación ---------- */
function tick(dt){
  if(tut&&tut.f==='lee')return;
  S.t+=dt;const j=ra.fase;
  if(b.en){const p=b.en,c=Math.cos(p.cara),s=Math.sin(p.cara);b.x=p.x+c*.32;b.y=p.y+s*.32;b.z=1.12;b.vx=b.vy=b.vz=0}
  if(j==='pre'){
    const e=S.eq[S.saca],lis=S.eq.every(q=>q.zon.every(p=>hyp(p.tx-p.x,p.ty-p.y)<.25));
    const q=ra.saq,T=S.t-ra.t0;      // quien saca tiene que haber llegado a su sitio
    if(!enEj()&&((lis&&T>.5)||(T>.9&&q.u&&(q.u.inp.a||q.u.inp.c||q.u.inp.d)&&hyp(q.tx-q.x,q.ty-q.y)<.25)||(T>2.8&&hyp(q.tx-q.x,q.ty-q.y)<.4)||T>7)){ra.fase='saque';ra.ts=S.t;ra.carga=null;son('pito')}
  }else if(j==='saque'){
    const e=S.eq[S.saca],T=S.t-ra.ts;
    const u=ra.saq.u,ni=u&&u.inp;if(!u){if(T>.9){const h=hab(e);ra.mira={x:-e.s*rnd(4.5,L-1),y:rnd(-W+1.1,W-1.1)};const p=ra.saq;const z=rnd();const pr=tac_(e).saq;sacar(p.saq>.68&&z<(pr==='salto'?.85:pr==='flota'?.25:.62)?'salto':z<.85?'flota':'normal',(q=>q<lerp(.1,.03,h)?.1:q<lerp(.9,.55,h)?.35:.5)(rnd()))}}
    else{
      if(!ra.carga){const k=['a','c','d'].find(k=>ni[k]);if(k)ra.carga={k,t:S.t,r:tut?.425:ritmo(u)}}
      if(ra.carga){
        const va=t=>aguja(t,ra.carga.r),T=S.t-ra.carga.t;ra.carga.f=va(T);
        if(!ni[ra.carga.k]||T>AGU&&!tut&&!enEj())sacar({a:'normal',c:'flota',d:'salto'}[ra.carga.k],va(S.red&&u!==yo?T-Math.min(u.rtt||0,.4):T));      // en línea cuenta la aguja como la veía quien soltó
      }else if(T>8&&!tut&&!enEj()){ra.fase='juego';ra.ult={e,p:ra.saq,tipo:'saque'};punto(otro(e),'8 segundos: saque perdido')}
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
      if(ev==='net'||ev==='cinta'){if(b.golpe>1.2||S.t-onda.t>.5||S.t<onda.t)sacudeRed();son('net',clamp(b.golpe/10,.2,1))}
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
    if(ra.fase==='juego'){bloquea();if(ra.fase==='juego'&&!b.en)roba();if(plan)ejecuta(dt)}
  }
  if(!isFinite(b.x+b.y+b.z+b.vx+b.vy+b.vz)){Object.assign(b,{x:0,y:0,z:1,vx:0,vy:0,vz:0,wx:0,wy:0,en:null});if(ra.fase!=='muerta'){ra.fase='juego';ra.ult||={e:S.eq[S.saca],p:ra.saq,tipo:'saque'};punto(otro(ra.ult.e),'Punto')}}      // red de seguridad: un número roto no deja el punto colgado
  if(ra.fase==='muerta'&&!tut&&!ent)pasoFestejo();
  if(tut)pasoTuto();else if(ent)pasoEnt();else if(ra.fase==='muerta'&&S.t-ra.tf>(ra.finSet?3.6:ra.raro?4:2.9))siguiente();
  if(S.fin)return;
  apuntan(dt);S.eq.forEach(e=>e.j.forEach(p=>mueve(e,p,dt)));
}
function cae(){
  const dentro=Math.abs(b.x)<=L+R&&Math.abs(b.y)<=W+R,u=ra.ult;son('bote');marcaPiso(b.x,b.y,dentro);
  if(dentro){
    const d=S.eq[b.x<0?0:1],g=otro(d);
    punto(g,u.e===d?(u.tipo==='saque'?'Saque a la net':ra.toq[d.i]>=3?'No pasó en tres toques':u.tipo==='remate'?'Remate a la net':'Se cayó'):'¡Al piso!');
  }else punto(otro(u.e),u.tipo==='saque'?'Saque fuera':u.tipo==='remate'||u.tipo==='finta'?'Remate fuera':'Fuera');
}
const DUR=.02;                 // cuánto cuesta cada m/s de más en un remate duro
/* Si ya no llega de pie a q, se tira. La tirada larga es para quien corre hacia la pelota; parado, solo alcanza lo cercano. */
// quien ya se tiró puede volver a tirarse en cuanto deja de resbalar, sin esperar a levantarse (en playa y 3x3, y solo en equipos con personas)
const puedeTirarse=(p,e)=>!p.aire&&!(p.esp>0)&&(!p.caido||S.n<6&&p.caido<.56&&gente(e));
function seTira(p,q,falta){
  const u=p.u,hu=!!u,X=q.x-p.x,Y=q.y-p.y,dd=hyp(X,Y),va=!hu||tut||u.ayuda>1||(u.inp.x*X+u.inp.y*Y)/(dd||1)>.3;
  if(!(dd-.62>p.vel*Math.max(falta,0)&&dd<(va?S.n<6?2.9:2:1.25)))return false;
  const v=Math.min(hu?12:S.n<6?8.5:7,Math.max(0,dd-.5)/Math.max(falta,.1));p.plan=1;p.caido=.95;S.eq[plan.e.i].tirado=p;p.pose='plancha';p.pt=S.t;p.dvx=X/dd*v;p.dvy=Y/dd*v;p.cara=Math.atan2(Y,X);plan.zam=true;son('salto');return true;
}
function ejecuta(dt){
  const p=plan.p,e=plan.e,u=p.u,hu=!!u,inp=u&&u.inp,d=hyp(b.x-p.x,b.y-p.y),falta=plan.t-S.t,tarde=u&&S.red&&u!==yo?clamp(.09+(u.rtt||.12)*.6,.12,.28):.07;
  // si la persona ya no llega, un compañero que sí llega sale a buscarla
  if(hu&&u.puesto!==null&&!plan.ced&&plan.tipo!=='ataque'&&!plan.zam&&falta>.2){const q=hyp(plan.x-p.x,plan.y-p.y);
    if(q>p.vel*falta+1){const m=ra.toq[e.i]===1?buscaPase(e,{no:p}):buscaRecibidor(e,{no:p});plan.ced=true;
      if(m&&m.hol>-.02){const n=ra.toq[e.i];plan={tipo:n===0?'recibe':n===1?'pase':'manda',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<1.7,ced:true};if(n===1){plan.op=opciones(e,plan);plan.eleg=porDefecto(e,plan)}voz(m.p,'¡Voy!');return}}}
  if(ra.seca===ra.golpes&&!hu)return;      // bloqueo seco: corren, pero ya no llegan
  if(plan.tipo==='recibe'||plan.tipo==='manda'){
    const libreMano=!hu||(S.dif===0&&!tut&&!S.red&&!plan.fuera)||plan.zam,listo=hu&&inp.a&&inp.pa<=ra.ult.p.tg,pul=hu&&(listo||(S.t-inp.pa<(u.ayuda?.95:.5)&&inp.pa>ra.ult.p.tg));   // listo: ya tenía Recibir apretado antes del golpe
    if(pul&&plan.pul===undefined&&(!listo||falta<.03))plan.pul=listo?.2:plan.t-inp.pa;
    const quiere=libreMano||pul;
    if(puedeTirarse(p,e)&&falta<(S.n<6?.4:.27)&&falta>-.05&&(hu?pul:quiere)){   // no llega de pie: con Recibir se tira solo
      seTira(p,plan,falta);
    }
    if(falta<=.005&&b.z<=plan.z+.06&&d<(plan.zam?hu?1.25:1:.78)&&quiere){
      const v=hyp(b.vx,b.vy,b.vz);let cal=p.def+gauss()*.13-Math.min(Math.max(0,v-8),10)*.036-Math.max(0,v-18)*DUR+(p.car==='mano'?.07:0)-(plan.zam?.2:0)-Math.max(0,d-.4)*.3;
      if(ra.ult.tipo==='saque')cal-=(ra.tipo==='flota'?[0,.13,.47]:ra.tipo==='salto'?[0,.1,.31]:[0,0,.2])[ra.zo??1]*(hu?.55:1)*(ra.ult.p.u?1:.55)-(ra.zo===2&&!hu?gauss()*.16:0);      // en el verde cuesta más y es menos seguro: unas veces la levantan y otras no
      if(hu){
        const k=plan.pul;let m;
        if(k===undefined)cal-=plan.zam?-.12:.12;else if(plan.tarde){m='Tarde';cal-=.06}else if(k<.15){cal+=u.puesto===null?.18:.32;m='¡Perfecto!'}else if(k<.32){cal+=u.puesto===null?.08:.14;m='Bien'}else{cal-=.08;m='Temprano'}
        if(m)cartel(m,u);
      }else cal+=(hab(e)-.6)*(hab(e)<.6?.62:.35)-Math.max(0,ra.golpes-30)*.012;      // en los peloteos eternos los bots se van cansando
      if(plan.zam)cal=Math.min(cal,.4);      // tirándose nadie la deja perfecta
      recibir(p,cal,plan.zam);return;
    }
    if(falta<-tarde){replan();return}
  }else if(plan.tipo==='pase'){
    if(hu&&!tut&&!enEj()&&!plan.no2&&plan.pul===undefined&&inp.pd>ra.ult.p.tg&&inp.pd>inp.pb){segundo(p,u);return}
    const pc_=hu?Math.max(inp.pb,inp.pa):0,toco_=!hu||plan.pul!==undefined||pc_>ra.ult.p.tg||(u.ayuda>1&&!tut&&!enEj());      // una persona tiene que tocar Colocar; si no, la pelota sigue cayendo
    if(hu){
      if(u===yo){const x=-e.s*inp.x,y=-e.s*inp.y;if(enEj()||clavado(p,u.ayuda))plan.eleg=marca(e,plan,x,y)}   // en línea, la elección del otro llega ya hecha
      if(pc_>ra.ult.p.tg&&plan.pul===undefined)plan.pul=plan.t-pc_;
    }
    // no llega: con Colocar o Recibir también se tira, y la levanta desde el piso. El compañero de una persona se tira solo
    if(!plan.zam&&puedeTirarse(p,e)&&(hu?pc_>ra.ult.p.tg&&S.t-pc_<.95:S.n<6&&gente(e)&&!tut&&!enEj())&&hyp(plan.x-p.x,plan.y-p.y)-.62>p.vel*Math.max(falta,0)){
        const c=pred.c.find(c=>c.vz<0&&c.z<=.7&&pred.t0+c.t>S.t),t=c?pred.t0+c.t-S.t:9;
        if(c&&c.z>.22&&c.x*e.s>.05&&t<(S.n<6?.4:.27)&&seTira(p,c,t))Object.assign(plan,{t:pred.t0+c.t,x:c.x,y:c.y,z:c.z,bajo:true})}
    if(hu){
      const h=plan.eleg==='3'&&plan.pul===undefined&&hayRayo(plan)&&plan.op[3];
      if(h&&!h.u&&!h.aire&&falta<.8&&delantero(e,h)){const a=lxy(e,plan).ly,c=lxy(e,h).ly,l=c>=a?1:-1;ir(e,h,2.3,a+l*clamp(Math.abs(c-a),1,2.4));if(falta<=.3&&falta>.05&&vaRayo(h)&&Math.abs(h.x)<3.4&&!e.zon.some(q=>q.u&&enRayo(q)))saltaRayo(h)}
    }
    if(falta<=.005&&b.z<=plan.z+.06&&d<(plan.zam?1.25:.8)&&toco_){
      if(plan.zam){if(hu)cartel('¡Salvada!',u);recibir(p,clamp(.32+gauss()*.12,.05,.45),true);return}      // tirado en el piso no se puede colocar: la levanta como salga y el compañero la pasa
      const vu=e.zon.filter(q=>q!==p&&enRayo(q)&&(!hu||q===plan.op[plan.eleg]||plan.eleg==='3')).sort((a,c)=>(c.u?1:0)-(a.u?1:0)||c.ry-a.ry)[0];   // si saltan dos, primero la persona
      if(vu&&hayRayo(plan)&&(!hu||(plan.pul!==undefined&&plan.pul<=plan.t-vu.ry+(u===yo?.05:.14))||(plan.pul===undefined&&u!==yo&&u.rtt>.1))){   // con retraso, su toque llega cuando la pelota ya cayó: basta con que el otro salte a tiempo
        relampago(p,vu);return}
      if(!hu&&puedeSegunda()&&rnd()<.05&&!(S.n===2&&gente(e))){toca(e,p,'finta');p.mano={x:b.x,y:b.y,z:b.z,h:S.t+.1};p.pose='coloca';p.pt=S.t;spin0();lanza(globo(b,{x:-e.s*rnd(1.8,3.4),y:clamp(b.y+rnd(-2.5,2.5),-W+.5,W-.5),z:R},Math.max(b.z+.5,2.95)));son('pase');voz(p,'¡Segunda!');trasToque();return}
      let o=plan.eleg;
      if(!hu){const w={4:3,3:3.2,2:2.6,6:1.4},k=Object.keys(plan.op),c0=lado(e,plan.op);for(const c of k){const q=plan.op[c].u;if(S.n<6)w[c]=c===c0?6:1;if(c==='3')w[c]*=tac_(e).rap;if(q)w[c]*=S.t-q.pide<2?30:q.puesto!==null?1.7:1}let r=rnd(k.reduce((a,c)=>a+w[c],0));o=k.find(c=>(r-=w[c])<=0)||k[0]}
      let pr=1;if(hu){const k=plan.pul;if(k===undefined)pr=1.7;else if(plan.tarde){pr=1.3;cartel('Tarde',u)}else if(k<.16){pr=.35;cartel('¡Perfecto!',u)}else if(k<.36){pr=.8;cartel('Bien',u)}else{pr=1.4;cartel('Temprano',u)}}
      colocar(p,o,pr);return;
    }
    if(falta<-tarde){replan();return}
  }else if(plan.tipo==='ataque'){
    if(!p.aire&&!plan.salto){
      let ya=!hu&&S.t>=plan.tj+plan.ruido;
      if(hu){const pr=Math.max(inp.pb,inp.pc,inp.pd);
        if(pr>ra.ult.p.tg){if(plan.p1===undefined)plan.p1=pr;else if(pr>plan.p1+.04)plan.p2=true}   // p2: ya tocó dos veces antes de saltar
        if(plan.p1!==undefined&&hyp(p.x-p.ax,p.y-p.ay)<2.2&&(S.t>=plan.tj-(!u.ayuda?.3:inp.pc>=pr?.2:.06)||(!u.ayuda&&falta<.85&&S.t-pr<.12))){ya=true;plan.finta=pr===inp.pb;plan.pegar=plan.finta||!!plan.p2||!!plan.seg;plan.dos=!plan.finta&&(!plan.seg||!!plan.p2);plan.tb=S.t}}
      if(ya){const T=Math.max(.25,falta);plan.salto=true;saltar(p,p.sal,clamp((plan.x+e.s*.32-p.x)/T,-4.6,4.6),clamp((plan.y-p.y)/T,-4,4));p.pose='carga';p.pt=S.t}
    }else if(hu&&plan.salto){const pr=Math.max(inp.pb,inp.pd);if(pr>plan.tb&&S.t-pr<.3&&b.z<p.alc+p.z+.6){plan.pegar=true;plan.finta=inp.pb>inp.pd;if(plan.seg)plan.dos=!plan.finta}}
    if(plan.rayo){if(falta<=.006&&d<1.5&&p.aire&&(plan.pegar||falta<-.07)){if(!plan.pegar)plan.flojo=true;rematar(p,plan.finta);return}if(falta<-.12){plan.tipo='manda';replan()}return}
    if(b.vz<0&&b.z<=p.alc+p.z+.04&&d<(hu?1.4:1.05)&&(plan.salto||b.z<=p.alc)&&(!hu||!plan.salto||plan.pegar)){rematar(p,plan.finta);return}
    if(hu&&plan.salto&&!plan.pegar&&u.ayuda&&p.aire&&b.vz<0&&b.z<p.alc+p.z-.32&&d<1.4){plan.flojo=true;rematar(p,false);return}   // no dio el segundo toque: la pasa floja
    if(falta<-.45&&b.z<1.9){plan.tipo='manda';replan();return}
  }
}
// primer punto alto donde p alcanza la pelota saltando, y el salto para pegarle ahí
function alta(e,p){const t0=S.t-pred.t0,v=Math.sqrt(2*G*p.sal),ts=tSube(p.sal);
  return delantero(e,p)||Math.abs(plan.x)>3?pred.c.find(c=>{const T=c.t-t0,q=Math.min(T,ts);return T>=.1&&c.vz<0&&c.x*e.s>.15&&c.z>=NET+.06&&c.z<=p.alc+(v*q-G/2*q*q)*.95&&hyp(c.x-p.x,c.y-p.y)<p.vel*T*.55+.75}):null}
function ataca(e,p,c,p1){const t=pred.t0+c.t,u=p.u;plan={tipo:'ataque',e,p,op:'2',t,x:c.x,y:c.y,z:c.z,tj:t-tSube(p.sal)*.86,tras:!delantero(e,p),ruido:0,seg:true,p1};
  p.fijo=false;p.ax=c.x+e.s*.35;p.ay=c.y;const D=otro(e);if(!(D.blq&&D.blq.length)&&rnd()<lerp(.12,.4,hab(D))+.4*Math.min(1,(e.sg||0)/3))armaBloqueo(D);
  if(!(S.red&&u.sinMira)){u.mira.x=L*.72;u.mira.y=clamp(-c.y*.5,-3,3)*-e.s}}
/* Ataque de segunda: la persona hace como que va a colocar y toca Rematar. Salta a la pelota tal como viene y le pega.
   Un toque basta; un segundo toque arriba le da toda la fuerza. El bloqueo rival casi nunca llega. */
function segundo(p,u){
  const e=plan.e,c=alta(e,p);
  if(!c){plan.no2=true;plan.tipo='manda';u.inp.pa=u.inp.pd;return}          // viene muy baja o ya es tarde: la pasa de pie
  ataca(e,p,c,u.inp.pd);voz(p,'¡Sorpresa!');control();
}
const puedeSegunda=()=>{const {e,p}=plan;return !plan.bajo&&delantero(e,p)&&p.rol!=='LIB'&&Math.abs(plan.x)<2.2};
/* Al colocar, si llega a la pelota el jugador va solo a ponerse debajo y ahí se queda: la palanca es solo para escoger a quién.
   Si está tan lejos que no llega, la palanca lo sigue moviendo. */
const clavado=(p,A)=>{if(!plan||plan.tipo!=='pase'||plan.p!==p)return false;const d=hyp(plan.x-p.x,plan.y-p.y),lim=A?4.5:2;
  return A>1||d<.9||d<lim&&d-.45<p.vel*Math.max(0,plan.t-S.t)};
/* La pelota es de quien llegue. El plan solo sugiere a quién le toca: cualquier persona del equipo que esté cerca y pulse se la queda,
   sea para recibir, colocar, rematar o pasarla. Si dos pulsan, gana quien está más cerca de donde cae. */
const demora=p=>Math.max(p.esp||0,p.caido||0)+(p.aire?(p.vz+Math.sqrt(Math.max(0,p.vz*p.vz+2*G*p.z)))/G:0);      // cuánto le falta para poder moverse
const llega=(p,q,T)=>demora(p)+Math.max(0,hyp(q.x-p.x,q.y-p.y)-.62)/p.vel<=T;
function roba(){
  if(tut||enEj()||!pred||!ra.ult)return;
  const now=S.t-pred.t0,cr=pred.cruce&&pred.cruce.t>now,e=plan?plan.e:S.eq[(b.x<0?0:1)^(cr?1:0)],n=ra.toq[e.i],tg=ra.ult.p.tg,du=plan&&plan.p;
  if(n>=3||(ra.ult.tipo==='saque'&&ra.ult.e===e)||plan&&plan.rayo)return;
  const T=plan?plan.t-S.t:0,ata=plan&&plan.tipo==='ataque',dD=du?hyp(plan.x-du.x,plan.y-du.y):99,ok=!!du&&(plan.zam||llega(du,plan,T)),ini=du&&du.u&&(ata?plan.salto||plan.p1!==undefined:plan.zam||plan.pul!==undefined||Math.max(du.u.inp.pa,n===1?du.u.inp.pb:-9)>tg);
  for(const u of us){const q=u.ctl,I=u.inp;if(u.puesto===null||!q||q===du||u.eq!==e.i||q.caido>.4||(q===ra.ult.p&&ra.ult.tipo!=='bloqueo'))continue;
    const dQ=plan?hyp(plan.x-q.x,plan.y-q.y):0;if(ok&&ini&&dD<=dQ+.15)continue;      // el que ya pulsó y llega tiene la preferencia si está más cerca
    // rematar o fintar la que iba para otro
    const pr=ata?Math.max(I.pd,I.pb):n===1?I.pd:-9;
    if(plan&&pr>tg&&S.t-pr<.5&&!q.aire&&!(q.caido>0)&&(ata?!(du.aire||plan.salto)&&(!ok||dQ<dD-.3||!du.u&&dQ<1.5):dQ<1.1&&(dQ<dD-.4||du.u&&!ini&&dQ<.9))){
      const c=alta(e,q);if(c){ataca(e,q,c,pr);voz(q,'¡Mía!');control();return}}
    if(ata&&T>-.1)continue;
    // recibir, colocar o pasar
    const pu=n===1?Math.max(I.pa,I.pb):I.pa,man=I.a&&I.pa<=tg;if(!(pu>tg&&S.t-pu<.95)&&!man)continue;
    const w=demora(q),za=n===1?q.h*1.17:1.15,zi=n===1?za:.85;let m=null;
    for(let i=0;i<pred.c.length;i++){const c=pred.c[i],t=c.t-now;if(t<0||c.vz>0||c.z>za||c.z<.22||c.x*e.s<.05)continue;if(t>.95)break;
      const d=hyp(c.x-q.x,c.y-q.y),hol=t-w-Math.max(0,d-.6)/q.vel,v=Math.min(hol,.08)*8-Math.abs(c.z-zi)*.6;if(!m||v>m.v)m={v,c,t,d,hol}}
    if(!m||(man&&!(pu>tg)&&m.d>1.2))continue;
    if(m.hol<0&&!(m.d<(S.n<6?2.8:1.95)&&m.t<(S.n<6?.4:.27)&&!q.aire&&!(q.caido>0)))continue;      // no llega de pie: solo si alcanza tirándose
    if(ok&&(m.hol<0||m.d>1.5&&dQ>dD-.3))continue;
    const fu=n===0&&ra.ult.e!==e&&Math.max(Math.abs(pred.cae.x)-L,Math.abs(pred.cae.y)-W)>R;
    plan={tipo:n===0?'recibe':n===1?'pase':'manda',e,p:q,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<(n===1?q.h*.95:1.7),fuera:fu,ced:true};
    if(n===0)preparaAtaque(e,q);else if(n===1){plan.pul=Math.max(0,plan.t-pu);preparaAtaque(e,q);plan.op=opciones(e,plan);plan.eleg=porDefecto(e,plan)}
    q.fijo=false;voz(q,'¡Mía!');control();return}
  // nadie ha pulsado: la marca pasa a la persona que está mejor puesta
  if(plan&&du.u&&!ata&&!ini&&T>.12&&S.t-(ra.cm??-9)>.3)for(const u of us){const q=u.ctl;
    if(u.puesto===null||!q||q===du||u.eq!==e.i||q.aire||q.caido>0||(q===ra.ult.p&&ra.ult.tipo!=='bloqueo'))continue;const dQ=hyp(plan.x-q.x,plan.y-q.y);
    if(dQ<1.3&&llega(q,plan,T)&&(!ok||n!==1&&dQ<dD-.6)){ra.cm=S.t;plan={...plan,p:q,pul:undefined,tarde:false};if(n===1){plan.op=opciones(e,plan);plan.eleg=porDefecto(e,plan)}control();return}}
}
/* Puntería. Mirando desde la cancha de cada quien: x = profundidad en campo contrario, y = hacia su izquierda.
   Con un jugador propio la palanca mueve al jugador en el piso y apunta cuando ya está en el aire. */
function apuntan(dt){
  for(const u of us){const m=u.mira,s=S.eq[u.eq].s,x=-s*u.inp.x,y=-s*u.inp.y,p=u.ctl;if(!p)continue;
    const saq=ra.fase==='saque'&&ra.saq===p,ata=plan&&plan.tipo==='ataque'&&plan.p===p;
    if(saq||(ata&&u.puesto===null)){m.x=clamp(m.x+x*7.5*dt,1.5,L-.3);m.y=clamp(m.y+y*7.5*dt,-W+.3,W-.3)}
    else if(ata&&p.aire&&hyp(x,y)>.2){const k=Math.min(1,dt*22);m.x+=(clamp(L*.62+x*L*.33,1.8,L-.5)-m.x)*k;m.y+=(y*(W-.55)-m.y)*k}
  }
}
function replan(){const e=plan.e,m=ra.toq[e.i]===1?buscaPase(e):buscaRecibidor(e);
  if(!m||m.c.t+pred.t0<S.t){plan=null;control();return}
  const v=plan;plan={tipo:ra.toq[e.i]===0?'recibe':ra.toq[e.i]===1?'pase':'manda',e,p:m.p,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:m.c.z<1.7,pul:v.p===m.p?v.pul:undefined,zam:v.p===m.p&&v.zam,tarde:true};
  if(plan.tipo==='pase'){plan.op=opciones(e,plan);plan.eleg=plan.op[v.eleg]?v.eleg:porDefecto(e,plan);}
  control()}

function mueve(e,p,dt){
  p.esp=Math.max(0,p.esp-dt);
  if(p.aire){
    if(p.pose==='carga'||p.pose==='pega')p.cara=giraA(p.cara,frenteA(p),Math.min(1,dt*20));      // para rematar gira en el aire: siempre de frente a la net
    if(p.pose==='bloquea'){p.cara=giraA(p.cara,e.s<0?0:Math.PI,Math.min(1,dt*22));const q=p.u&&!tut?clamp(p.u.inp.y*1.15,-1,1):0;p.man+=(q-p.man)*Math.min(1,dt*16)}      // en el bloqueo la palanca lleva las manos a un lado
    p.vz-=G*dt;p.z+=p.vz*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;
    if(p.x*e.s<.3&&ra.fase!=='pre')p.x=e.s*.3;
    if(p.z<=0){p.z=0;p.aire=false;p.vx=p.vy=0;p.esp=Math.max(p.esp,.14);if(p.pose==='bloquea'||p.pose==='carga')p.pose='listo';if(plan&&ra.fase==='juego'&&plan.e!==e&&!(e.blq&&plan.tipo==='ataque'))ir(e,p,...base(e,p))}
    return;
  }
  if(p.caido>0){p.caido-=dt*(S.n<6&&p.caido<.55?plan&&plan.p===p&&p.u?2.4:1.5:1);const k=Math.max(0,p.caido-.55)/.4;const x0=p.x,y0=p.y;p.x+=(p.dvx||0)*(k>0?1:0)*dt;p.y+=(p.dvy||0)*(k>0?1:0)*dt;topaF(e,p,x0,y0);if(p.x*e.s<.3)p.x=e.s*.3;p.vx=p.vy=0;if(p.caido<=0){p.caido=0;p.pose='listo'}return}
  let tx=p.tx,ty=p.ty,vm=p.vel;const u=p.u,mio=!!u,solo=mio&&u.puesto!==null,inp=mio?u.inp:null,act=plan&&plan.p===p&&plan.e===e;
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
      if(mio)sal=!solo&&S.dif===0&&S.t>=p.saltaA+.08;
      else sal=!p.noSalta&&S.t>=p.saltaA;
      if(sal&&Math.abs(p.x)<1.3){saltar(p,.6,(e.s*.46-p.x)*1.5,0);p.pose='bloquea';p.pt=S.t;p.saltaA=1e9;return}
    }
  }
  const fe=ra.fase==='muerta'&&p.mo;if(ra.fase==='muerta'){const va=fe&&p.mo!=='ya'&&S.t-ra.tf>.15;tx=va?p.fx:p.x;ty=va?p.fy:p.y;vm=p.vel*.8}
  let vx=0,vy=0;const pal=mio?hyp(inp.x,inp.y):0,viva=ra.fase==='juego'||(solo&&p!==ra.saq&&(ra.fase==='lanza'||(S.n<6&&ra.fase==='saque')));
  if(solo&&viva){             // jugador propio: se mueve solo si tú lo mueves
    const falta=plan?plan.t-S.t:9,ata=act&&plan.tipo==='ataque',ox=ata?p.ax:tx,oy=ata?p.ay:ty,cer=act?hyp(ox-p.x,oy-p.y):9;
    const A=enEj()&&ent.d!=='recibir'?2:u.ayuda,pon=act&&clavado(p,A),X=p.tx-p.x,Y=p.ty-p.y,D=hyp(X,Y);
    let gx=0,gy=0;            // hacia dónde lo lleva la ayuda
    if(act&&!plan.fuera&&!plan.zam&&(A>1||pon||cer<(ata?1:A?.5:.4))){const v=Math.min(p.vel*(pon?1.08:[.8,.86,1][A]),cer*9);if(cer>.04&&!(ata&&A<2&&plan.tj-S.t>.5)){gx=(ox-p.x)/cer*v;gy=(oy-p.y)/cer*v}}
    if(pal>.2&&!pon){
      vx=inp.x*p.vel*1.08;vy=inp.y*p.vel*1.08;
      const va=hyp(vx,vy),vg=hyp(gx,gy);if(A&&vg>.3&&(vx*gx+vy*gy)/(va*vg)>.1){const k=A>1?.7:.1;vx=lerp(vx,gx,k);vy=lerp(vy,gy,k)}   // si vas más o menos bien, la ayuda te endereza
      p.mx=S.t;if(!act||!A){p.tx=p.x;p.ty=p.y}}
    else if(act){vx=gx;vy=gy}
    else if(A>1&&!(p.esp>0)&&D>.1&&S.t-(p.mx||-9)>.25){const v=Math.min(p.vel*.85,D*6);vx=X/D*v;vy=Y/D*v}   // sin pelota: vuelve a su sitio
  }else{
  const mueveMano=mio&&!solo&&ra.fase==='juego'&&!(act&&(plan.tipo==='ataque'||plan.tipo==='pase'));
  if(mueveMano&&pal>.2){
    vx=inp.x*p.vel*1.08;vy=inp.y*p.vel*1.08;p.mx=S.t;
    if(!act){if(delantero(e,p))vx=(e.s*.6-p.x)*4;else p.tx=p.x;p.ty=p.y}  // en la net solo se desplaza de lado
  }else if(!(p.esp>0)){
    if(mueveMano&&act){const a=nivel().asis;if(!a||plan.fuera||plan.zam)vm=0;else vm*=a}
    const dx=tx-p.x,dy=ty-p.y,d=hyp(dx,dy);
    if(d>.04){const v=Math.min(vm,d*9);vx=dx/d*v;vy=dy/d*v}
  }}
  const ac=Math.min(1,dt*16);p.vx+=(vx-p.vx)*ac;p.vy+=(vy-p.vy)*ac;
  const x0=p.x,y0=p.y;p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x*e.s<.3)p.x=e.s*.3;
  if((ra.fase==='juego'||ra.fase==='saque'||ra.fase==='lanza')&&p!==ra.saq&&e.zon.includes(p))topaF(e,p,x0,y0);      // hasta ahí se puede salir a buscar una pelota
  if(dt>0){if(Math.abs(p.x-x0)<Math.abs(p.vx*dt)*.5)p.vx=(p.x-x0)/dt;if(Math.abs(p.y-y0)<Math.abs(p.vy*dt)*.5)p.vy=(p.y-y0)/dt}      // contra el borde se para: no corre en el sitio
  // orientación
  const v=hyp(p.vx,p.vy);let c=Math.atan2(b.y-p.y,b.x-p.x);
  if(ra.fase==='saque'||ra.fase==='lanza'||(act&&plan.tipo==='ataque')||(e.blq&&e.blq.includes(p)&&Math.abs(p.x)<1.2)||(solo&&inp.d&&Math.abs(p.x)<1.6)||vaBloq(e,p))c=e.s<0?0:Math.PI;
  else if(v>2.6&&(!act||plan.t-S.t>.4))c=Math.atan2(p.vy,p.vx);      // corre de frente y la cabeza busca la pelota; al llegar se cuadra
  if(act&&plan.tipo==='pase'&&!(v>2.6&&plan.t-S.t>.4))c=e.s<0?1.1:-2.04;
  if(fe&&hyp(p.fx-p.x,p.fy-p.y)<1)c=Math.atan2(p.fm[1]-p.y,p.fm[0]-p.x);
  let df=((c-p.cara+Math.PI*3)%(Math.PI*2))-Math.PI;p.cara+=df*Math.min(1,dt*(vaBloq(e,p)?18:10));
  daPaso(p,v,dt);
  if(['recibe','coloca','pega'].includes(p.pose)&&S.t-p.pt>.35)p.pose='listo';
  if(act&&ra.fase==='juego'){const f=plan.t-S.t;if((plan.tipo==='recibe'||plan.tipo==='manda')&&f<.3)p.pose='recibe',p.pt=S.t;if(plan.tipo==='pase'&&f<.35)p.pose=plan.bajo?'recibe':'coloca',p.pt=S.t}
}

/* ---------- Cámara ---------- */
const cv=$('c'),g=cv.getContext('2d');let VW=0,VH=0,DPR=1,cam=null,camModo='auto';
function camara(){
  VW=innerWidth;VH=innerHeight;DPR=Math.min(pref.ligero?1.25:2,devicePixelRatio||1,Math.max(1,Math.sqrt((tac()?1e6:1.8e6)/(VW*VH))));cv.width=VW*DPR;cv.height=VH*DPR;
  encuadres(VH>VW*1.05);
}
/* Cámara: una sola toma detrás de tu equipo que se desliza. `lejos` enseña toda la cancha; `cerca` se arrima a la net.
   Entre las dos hay un valor continuo, así que nunca salta de un encuadre a otro. [desde x, hasta x, inclinación acostado, parado] */
const ENC={lejos:[-10.2,9.2,40,48],cerca:[-7.6,9.2,37,46]};
let enc={},cs=null;
function encuadres(ret){
  const tc=tac(),men=S.modo==='demo',F=ret?VH*1.3:VH*2.2,k=L/9;
  const y0=ret?70:VH<480?16:40,y1=VH-(ret?(men?VH*.1:tc?215:80):VH<480?10:70),x0=ret?4:tc?VW*.05:8,x1=ret?VW-4:tc?VW*.9:VW-8;
  for(const n in ENC){
    const a=ENC[n][0]*k,z=ENC[n][1]*k,th=ENC[n][ret?3:2]*Math.PI/180,m=(a+z)/2,an=W+.2;let lo=4,hi=90,caja;
    const mide=d=>{cam=arma({x:m-d*Math.cos(th),y:0,z:d*Math.sin(th),th,cx:0,cy:0},F,ret);let q=[1e9,1e9,-1e9,-1e9];
      for(const x of[a,z])for(const y of[-an,an])for(const h of[0,x>5?1.9:0]){const s=P(x,y,h);q=[Math.min(q[0],s.x),Math.min(q[1],s.y),Math.max(q[2],s.x),Math.max(q[3],s.y)]}
      const s=P(0,0,3.3);q[1]=Math.min(q[1],s.y);return q};
    for(let i=0;i<26;i++){const d=(lo+hi)/2;caja=mide(d);if(caja[2]-caja[0]>x1-x0||caja[3]-caja[1]>y1-y0)lo=d;else hi=d}
    caja=mide(hi);enc[n]={x:m-hi*Math.cos(th),y:0,z:hi*Math.sin(th),th,cx:(x0+x1)/2,cy:ret?(y0+y1)/2-(caja[1]+caja[3])/2:VH-14-caja[3]};
  }
  cs={y:0,q:0,vq:0,vy:0,alto:0,va:0,F,ret};mezcla();
}
function arma(c,F,ret){const a=Math.cos(c.th),b_=Math.sin(c.th);return{C:[c.x,c.y,c.z],f:[a,0,-b_],r:[0,-1,0],u:[b_,0,a],F,cx:c.cx,cy:c.cy,ver:true,ret}}
function mezcla(){for(const v of['x','z','th','cx','cy'])cs[v]=lerp(enc.lejos[v],enc.cerca[v],cs.q);cam=arma(cs,cs.F,cs.ret)}
const suave=t=>t*t*(3-2*t);
// resorte sin rebote: arranca y frena despacio
function resorte(o,x,v,meta,w,dt){if(quieto){o[x]=meta;o[v]=0;return}dt=Math.min(dt,.05);o[v]+=(w*w*(meta-o[x])-2*w*o[v])*dt;o[x]+=o[v]*dt}
function mueveCam(dt){
  const viva=S.modo==='juego'&&camModo==='auto'&&(ra.fase==='juego'||ra.fase==='muerta'||ra.fase==='lanza');
  let q=0,y=0;
  if(ra.fase==='muerta'&&viva||enEj()&&ra.fase==='pre'&&ent.d!=='sacar'){q=cs.q;y=cs.y}
  else if(viva&&ra.fase==='juego'){
    // se arrima cuando tú y la pelota están cerca de la net; se aleja con tiempo si la pelota va a caer atrás
    const at=Math.min(ctl&&yo.puesto!==null?ctl.x:0,b.x,plan&&plan.e.i===0?plan.x:0,plan&&plan.e.i===1&&plan.tipo==='ataque'&&yo.def==='rec'?-L:0);
    q=suave(clamp((at+L*.72)/(L*.5),0,1))*(S.n===6?.4:1);
    y=clamp((b.y*.6+(ctl?ctl.y:0)*.4)*.3,-1.1,1.1);
  }
  resorte(cs,'q','vq',q,3.4,dt);resorte(cs,'y','vy',y,2.6,dt);mezcla();
  const s=P(b.x,b.y,b.z).y;resorte(cs,'alto','va',viva&&ra.fase!=='muerta'?clamp(30-s,0,VH*.16):viva?cs.alto:0,3.6,dt);cam.cy+=cs.alto;   // pelota muy alta: levanta la vista
}
function P(x,y,z){const c=cam,dx=x-c.C[0],dy=y-c.C[1],dz=z-c.C[2],d=Math.max(.5,dx*c.f[0]+dy*c.f[1]+dz*c.f[2]),k=c.F/d;
  return{x:c.cx+k*(dx*c.r[0]+dy*c.r[1]),y:c.cy-k*(dx*c.u[0]+dy*c.u[1]+dz*c.u[2]),k,d}}
function poli(c,pts,fill,st,w){c.beginPath();pts.forEach((q,i)=>{const s=P(...q);i?c.lineTo(s.x,s.y):c.moveTo(s.x,s.y)});c.closePath();if(fill){c.fillStyle=fill;c.fill()}if(st){c.strokeStyle=st;c.lineWidth=w;c.stroke()}}
function cinta(c,x0,y0,x1,y1,col='#fff'){const e=.035;x0===x1?poli(c,[[x0-e,y0,0],[x0+e,y0,0],[x0+e,y1,0],[x0-e,y1,0]],col):poli(c,[[x0,y0-e,0],[x1,y0-e,0],[x1,y0+e,0],[x0,y0+e,0]],col)}

/* ---------- Escenarios ---------- */
const ESC={
 seis:{piso:'#d9b483',pi2:'#d2aa77',fuera:'#2d7f84',campo:'#e58a5a',zona:'#dc7b4b',lin:'#ffffff',net:'#ffffff'},
 tres:{piso:'#c9a477',pi2:'#c19a6b',fuera:'#2f3a55',campo:'#e7a94f',zona:'#dd9a3f',lin:'#ffffff',net:'#ffffff'},
 playa:{piso:'#efcf95',pi2:'#e8c485',campo:'#f5dca8',lin:'#1f5fd0',net:'#ffd23c'}};ESC.gim=ESC.patio={piso:'#dca468',pi2:'#d59b5d',fuera:'#d59b5d',campo:'#dc924e',zona:'#cb7a38',lin:'#ffffff',net:'#ffffff'};
let sem=7;const rr=()=>(sem=(sem*16807)%2147483647)/2147483647;
const HUELLAS=Array.from({length:70},()=>[rr()*24-12,rr()*20-10,.1+rr()*.22,rr()]);
const NUB=[[.12,.62,1],[.45,.34,.7],[.8,.7,1.2],[1.15,.45,.8]];
function cielo(hz){
  if(hz<-10)return;const G_=g.createLinearGradient(0,Math.min(0,hz-VH*.4),0,hz);G_.addColorStop(0,'#4fb6e6');G_.addColorStop(1,'#d9f3f4');g.fillStyle=G_;g.fillRect(-12,-12,VW+24,hz+13);
  const dx=-cs.y*VW*.01,u=VH*.1;g.fillStyle='#fff8d8';g.beginPath();g.arc(VW*.2+dx,hz-u*.95,u*.42,0,7);g.fill();
  g.fillStyle='#ffffffd9';for(const[x,h,z]of NUB){const X=((x*VW+S.t*3*z)%(VW*1.3))-VW*.12+dx,Y=hz-u*2*h,r=u*.26*z;g.beginPath();g.ellipse(X,Y,r*2.6,r*.6,0,0,7);g.ellipse(X-r*.7,Y-r*.35,r,r*.75,0,0,7);g.ellipse(X+r*.6,Y-r*.5,r*1.2,r,0,0,7);g.fill()}
  g.fillStyle='#5aa38f';g.beginPath();g.moveTo(VW*.6+dx,hz+1);g.quadraticCurveTo(VW*.68+dx,hz-u*.75,VW*.76+dx,hz-u*.25);g.quadraticCurveTo(VW*.84+dx,hz-u*.6,VW*.95+dx,hz+1);g.fill();
}
const COLP=['#ff6a1f','#ffd23c','#1f5fd0','#e2263c','#fffdf6','#0f8a55','#1f9bb0'];
const PUB=Array.from({length:150},(_,i)=>{const f=i%6;return{f,x:15.2+f*1.5,y:(rr()-.5)*44,z:1.35+f*.95,c:COLP[rr()*7|0],p:PIEL[rr()*4|0],h:rr()*6.28}}).sort((a,b)=>b.f-a.f);
function gradas(){             // pared, gradas y público del coliseo
  const osc=S.fmt==='tres',A=S.gim?['#f3e6cd','#c98b4f','#b97a45']:osc?['#1b1838','#2c2857','#37326b']:['#0f3f49','#15565f','#1b6a73'];
  const s=P(13,0,1).y;g.fillStyle=A[0];g.fillRect(-12,-12,VW+24,s+13);
  for(let f=5;f>=0;f--){const x=14.6+f*1.5,z=.75+f*.95;poli(g,[[x+1.5,-30,z+.95],[x+1.5,30,z+.95],[x,30,z],[x,-30,z]],A[1+f%2]);
    for(const q of PUB)if(q.f===f){const salta=ra&&ra.fase==='muerta'?Math.abs(Math.sin(S.t*8+q.h))*.3:Math.sin(S.t*1.5+q.h)*.03,c=P(q.x,q.y,q.z+salta);if(c.y<-20||c.x<-20||c.x>VW+20)continue;const k=c.k;
      g.fillStyle=q.c;g.beginPath();g.ellipse(c.x,c.y+.34*k,.27*k,.36*k,0,0,7);g.fill();g.fillStyle=q.p;g.beginPath();g.arc(c.x,c.y-.12*k,.16*k,0,7);g.fill()}}
}
function pintaVivo(){
  const E=ESC[S.gim?'gim':S.fmt],mn=cam.C[0]+(1.2-cam.C[2]*-cam.f[2])/cam.f[0],q=(a,z,y0,y1,col)=>{a=Math.max(a,mn);if(z>a)poli(g,[[a,y0,0],[z,y0,0],[z,y1,0],[a,y1,0]],col)};
  g.fillStyle=E.piso;g.fillRect(-12,-12,VW+24,VH+24);
  const hz=cam.cy-cam.F*-cam.f[2]/cam.f[0];   // altura del horizonte en la pantalla
  if(S.arena){
    cielo(hz);
    // orilla: arena mojada, espuma y mar
    const t=S.t*.5,ola=(x0,col,am,f)=>{g.beginPath();for(let i=0;i<=24;i++){const y=60-i*5,s=P(x0+Math.sin(y*.55+f+t)*am+Math.sin(y*.21-t*.7)*am,y,0);i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y)}g.lineTo(VW*2,hz);g.lineTo(-VW,hz);g.closePath();g.fillStyle=col;g.fill()};
    ola(10.6,'#dcb878',.35,0);ola(11.6,'#ffffff',.3,1);ola(11.95,'#7fd6d2',.32,1.2);ola(14,'#3fb4bd',.4,3);ola(18,'#2694a8',.5,5);
    q(-L,L,-W,W,E.campo);
    for(const [x,y,r,c]of HUELLAS){if(x<mn+.2)continue;const s=P(x,y,0);g.fillStyle=c>.5?'#d9b06c55':'#fff3cf66';g.beginPath();g.ellipse(s.x,s.y,r*s.k,r*s.k*.34,0,0,7);g.fill()}
    for(const x of[-L,L])if(x>mn+.1)cinta(g,x,-W,x,W,E.lin);for(const y of[-W,W])cinta(g,Math.max(-L,mn),y,L,y,E.lin);
  }else{
    gradas();{const s=P(13,0,0).y;g.fillStyle=E.piso;g.fillRect(-12,s,VW+24,VH-s+12)}
    for(let y=-24;y<24;y+=2)if((y/2)%2)q(-14,13,y,y+1,E.pi2);
    q(-12,12,-7.4,7.4,E.fuera);q(-L,L,-W,W,E.campo);q(-3,3,-W,W,E.zona);
    g.globalAlpha=.07;for(let i=-1;i<2;i++)poli(g,[[8.8,i*3.4-1,0],[8.8,i*3.4+.7,0],[.4,i*3.9+1.3,0],[.4,i*3.9-1.3,0]],'#fff');g.globalAlpha=1;
    for(const x of[-L,-3,0,3,L])if(x>mn+.1)cinta(g,x,-W,x,W);for(const y of[-W,W])cinta(g,Math.max(-L,mn),y,L,y);
    // vallas al fondo
    poli(g,[[13,-26,0],[13,26,0],[13,26,1],[13,-26,1]],S.fmt==='tres'?'#f4e9d2':'#e8efe9');
  }
  DECO[S.arena?'playa':'sala'].forEach(o=>{if(P(o[1],o[2],0).d>3)o[0](...o.slice(1))});
}
function palma(x,y,h,f){const b0=P(x,y,0),t=P(x+.5,y+.5*Math.sign(y),h),K=t.k,m=P(x+.05,y,h*.5);
  g.fillStyle='#7a4a2055';g.beginPath();const so=P(x-.8,y+1.6*Math.sign(-y),0);g.ellipse(so.x,so.y,1.5*so.k,.5*so.k,0,0,7);g.fill();
  g.strokeStyle='#9a6838';g.lineWidth=.26*K;g.lineCap='round';g.beginPath();g.moveTo(b0.x,b0.y);g.quadraticCurveTo(m.x,m.y,t.x,t.y);g.stroke();
  g.strokeStyle='#b98350';g.lineWidth=.09*K;g.beginPath();g.moveTo(b0.x-.06*K,b0.y);g.quadraticCurveTo(m.x-.06*K,m.y,t.x-.06*K,t.y);g.stroke();
  const v=Math.sin(S.t*.9+f)*.05;for(let i=0;i<8;i++){const a=i/8*6.283+f+v,l=1.75*K,X=Math.cos(a)*l,Y=Math.sin(a)*l*.62+.35*K;
    g.fillStyle=i%2?'#2f8f5b':'#3fa869';g.beginPath();g.moveTo(t.x,t.y);g.quadraticCurveTo(t.x+X*.55-Y*.25,t.y+Y*.4-.55*K,t.x+X,t.y+Y);g.quadraticCurveTo(t.x+X*.5+Y*.12,t.y+Y*.45-.12*K,t.x,t.y);g.fill()}}
function sombrilla(x,y,c1,c2){const q=P(x,y,0),t=P(x,y,2.2),K=t.k,r=1.25*K;g.fillStyle='#7a4a2040';g.beginPath();g.ellipse(q.x-.5*K,q.y,r*.95,r*.36,0,0,7);g.fill();
  const a=P(x-.5,y-.9,0),b_=P(x-.5,y+.9,0),c=P(x-2.2,y+.9,0),d=P(x-2.2,y-.9,0);g.fillStyle=c1;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(b_.x,b_.y);g.lineTo(c.x,c.y);g.lineTo(d.x,d.y);g.fill();
  g.strokeStyle='#fff';g.lineWidth=.07*K;g.beginPath();g.moveTo(q.x,q.y);g.lineTo(t.x,t.y);g.stroke();
  for(let i=0;i<8;i++){const a0=i/8*6.283,a1=(i+1)/8*6.283;g.fillStyle=i%2?c1:c2;g.beginPath();g.moveTo(t.x,t.y-.32*K);g.lineTo(t.x+Math.cos(a0)*r,t.y+Math.sin(a0)*r*.55);g.quadraticCurveTo(t.x+Math.cos((a0+a1)/2)*r*1.06,t.y+Math.sin((a0+a1)/2)*r*.6,t.x+Math.cos(a1)*r,t.y+Math.sin(a1)*r*.55);g.fill()}}
function banco(x,y){const c=S.fmt==='tres'?'#f2c14e':'#f0673a';poli(g,[[x-1.6,y-.25,.5],[x+1.6,y-.25,.5],[x+1.6,y+.25,.5],[x-1.6,y+.25,.5]],c);poli(g,[[x-1.6,y-.25,0],[x-1.6,y+.25,0],[x-1.6,y+.25,.5],[x-1.6,y-.25,.5]],'#00000040')}
function silla(x,y){const f=(p,c)=>poli(g,p,c);const s=.35;f([[x-s,y-s,0],[x-s+.08,y-s,0],[x-s+.08,y-s,2],[x-s,y-s,2]],'#e8efe9');for(const d of[-s,s]){const a=P(x-s,y+d,0),c=P(x-s,y+d*.7,1.9);g.strokeStyle='#e8efe9';g.lineWidth=.07*c.k;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}
  f([[x-s,y-s,1.9],[x+s,y-s,1.9],[x+s,y+s,1.9],[x-s,y+s,1.9]],'#ffd23c');for(const z of[.5,1,1.45]){const a=P(x-s,y-s*.9,z),c=P(x-s,y+s*.9,z);g.lineWidth=.05*c.k;g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke()}}
const DECO={sala:[[banco,5.5,8.3],[banco,-5.5,8.3],[silla,0,-6.4]],
 playa:[[palma,9.4,-9,5,1],[palma,8.2,10,4.6,2],[sombrilla,6.6,-7.4,'#ff6a1f','#fffdf6'],[sombrilla,3,8.2,'#1f9bb0','#fffdf6'],[silla,0,-5.6],[sombrilla,-3.6,-7.6,'#e2263c','#ffd23c'],[palma,-3.4,9.4,4.4,4]]};

/* ---------- Dibujo de los jugadores ---------- */
// posturas en [adelante, derecha, arriba] para 1.85 m
const POSE={
 listo:{h:[-.14,0,.8],c:[.08,0,1.3],i:[.42,-.24,1],d:[.42,.24,1]},
 corre:{h:[0,0,.92],c:[.12,0,1.44],i:[.2,-.26,1.1],d:[.2,.26,1.1]},
 recibe:{h:[-.24,0,.64],c:[.1,0,1.12],i:[.62,-.04,.72],d:[.62,.04,.72]},
 coloca:{h:[0,0,.93],c:[.02,0,1.46],i:[.16,-.14,2.02],d:[.16,.14,2.02]},
 alza:{h:[0,0,.95],c:[-.02,0,1.46],i:[.35,-.1,1.95],d:[-.2,.28,1.2]},
 carga:{h:[.06,0,.98],c:[-.1,0,1.5],i:[.34,-.2,2.05],d:[-.36,.32,1.8]},
 agacha:{h:[-.2,0,.64],c:[.08,0,1.14],i:[.3,-.24,1.24],d:[.3,.24,1.24]},
 pega:{h:[-.08,0,.98],c:[.12,0,1.5],i:[.1,-.32,1.1],d:[.5,.05,1.75]},
 bloquea:{h:[0,0,.98],c:[.02,0,1.52],i:[.16,-.2,2.36],d:[.16,.2,2.36]},
 plancha:{h:[-.35,0,.24],c:[.2,0,.3],i:[.78,-.08,.1],d:[.78,.08,.1]},
 festeja:{h:[0,0,.95],c:[0,0,1.47],i:[.1,-.4,2.02],d:[.1,.4,2.02]},
 triste:{h:[-.08,0,.88],c:[.18,0,1.32],i:[.3,-.2,.74],d:[.3,.2,.74]},
 choca:{h:[0,0,.95],c:[.06,0,1.48],i:[.05,-.34,1.05],d:[.46,.03,1.92]},
 grupo:{h:[-.06,0,.93],c:[.16,0,1.42],i:[.34,-.5,1.42],d:[.34,.5,1.42]},
 habla:{h:[0,0,.94],c:[.05,0,1.46],i:[.05,-.28,.86],d:[.42,.3,1.22]},brazos:{h:[0,0,.94],c:[-.02,0,1.46],i:[.21,.045,1.15],d:[.25,-.045,1.21]},senala:{h:[0,0,.94],c:[.06,0,1.46],i:[.05,-.28,.86],d:[.58,.1,1.42]}};
const POS=Object.keys(POSE),GIRO={carga:[-.28,-.7],pega:[.05,.35],alza:[-.12,-.4],recibe:[.06,.03],plancha:[.1,.3],choca:[.1,.35],coloca:[-.1,.05]};
function codo(a,q,l,hint){const d=[q[0]-a[0],q[1]-a[1],q[2]-a[2]];let n=hyp(...d)||.01;if(n>2*l){const k=2*l*.995/n;q=[a[0]+d[0]*k,a[1]+d[1]*k,a[2]+d[2]*k];n=2*l*.995}
  const u=d.map(v=>v/(hyp(...d)||1)),h=Math.sqrt(Math.max(0,l*l-n*n/4)),dt=hint[0]*u[0]+hint[1]*u[1]+hint[2]*u[2];let p=hint.map((v,i)=>v-dt*u[i]);const pn=hyp(...p)||1;
  return[[a[0]+u[0]*n/2+p[0]/pn*h,a[1]+u[1]*n/2+p[1]/pn*h,a[2]+u[2]*n/2+p[2]/pn*h],q]}
const TIN='#1a1420',osc={};
const tono=(c,f)=>osc[c+f]||(osc[c+f]='#'+[1,3,5].map(i=>{const v=parseInt(c.slice(i,i+2),16);return Math.round(f<1?v*f:v+(255-v)*(f-1)).toString(16).padStart(2,'0')}).join(''));
// Ojo: nunca poner en `font` un tamaño que cambie en cada cuadro. Safari guarda cada tamaño y se queda sin memoria.
const nums={};
function numero(n,col){const k=n+col;if(nums[k])return nums[k];const q=nums[k]=document.createElement('canvas');q.width=q.height=96;const c=q.getContext('2d');c.font="800 48px 'M PLUS Rounded 1c',sans-serif";c.textAlign='center';c.textBaseline='middle';c.fillStyle=col;c.fillText(n,48,50);return q}
// Miembro con volumen: una silueta de ancho variable que pasa por varios puntos, con su lado en sombra.
function silueta(q,r,dx=0,dy=0){
  const n=q.length,A=[],B=[];
  for(let i=0;i<n;i++){const a=q[Math.max(0,i-1)],c=q[Math.min(n-1,i+1)];let x=c.x-a.x,y=c.y-a.y;const l=hyp(x,y)||1;x/=l;y/=l;const X=q[i].x+dx*r[i],Y=q[i].y+dy*r[i];A.push([X-y*r[i],Y+x*r[i]]);B.push([X+y*r[i],Y-x*r[i]])}
  g.beginPath();g.moveTo(...A[0]);
  for(let i=1;i<n-1;i++)g.quadraticCurveTo(A[i][0],A[i][1],(A[i][0]+A[i+1][0])/2,(A[i][1]+A[i+1][1])/2);
  const f=q[n-1],p=q[n-2],an=Math.atan2(f.y-p.y,f.x-p.x);g.lineTo(...A[n-1]);g.arc(f.x+dx*r[n-1],f.y+dy*r[n-1],r[n-1],an+Math.PI/2,an-Math.PI/2,true);
  for(let i=n-2;i>0;i--)g.quadraticCurveTo(B[i][0],B[i][1],(B[i][0]+B[i-1][0])/2,(B[i][1]+B[i-1][1])/2);
  g.lineTo(...B[0]);const s=q[1],a0=Math.atan2(q[0].y-s.y,q[0].x-s.x);g.arc(q[0].x+dx*r[0],q[0].y+dy*r[0],r[0],a0+Math.PI/2,a0-Math.PI/2,true);g.closePath();
}
function miembro(q,r,col){g.fillStyle=tono(col,.76);silueta(q,r);g.fill();g.fillStyle=col;silueta(q,r.map(v=>v*.78),-.24,-.1);g.fill()}
const med=(a,c,t)=>({x:lerp(a.x,c.x,t),y:lerp(a.y,c.y,t)});
/* Zancada de persona: caminar o correr según la velocidad v. f es la fase; vf y vr, cuánto va de frente y de lado.
   Cada pie pisa quieto en el piso, empuja con la punta, sube el talón y pasa hacia delante. Los brazos van al revés que las piernas, con los codos pegados y hacia atrás. */
const largoPaso=v=>.75+.42*v;           // metros que avanza en dos pasos
const talla=p=>altV(p)/1.85*(S.n<6?1.3:1.14);
const daPaso=(p,v,dt)=>{v/=talla(p);p.fase+=v*dt*4.19/largoPaso(v)};      // quien es más alto da pasos más largos: así el pie no patina
/* Carrera de verdad, con los ángulos de cadera y rodilla de una persona corriendo (en grados, durante el vuelo de la pierna; u va de 0, despega, a 1, pisa).
   En el apoyo la punta queda clavada en el piso; entre apoyo y apoyo hay un momento con los dos pies en el aire. */
const VUELO=[[0,.12,.3,.45,.62,.78,.9,1],[0,-23,2,28,47,47,37,0],[0,38,88,106,90,54,24,0]];
function curva(X,Y,u){let i=0;while(i<X.length-2&&u>X[i+1])i++;const d=X[i+1]-X[i],t=(u-X[i])/d,m=j=>j<1?(Y[1]-Y[0])/(X[1]-X[0]):j>X.length-2?(Y[j]-Y[j-1])/(X[j]-X[j-1]):(Y[j+1]-Y[j-1])/(X[j+1]-X[j-1]),a=t*t,c=a*t;
  return(2*c-3*a+1)*Y[i]+(c-2*a+t)*d*m(i)+(3*a-2*c)*Y[i+1]+(c-a)*d*m(i+1)}
function corre(o,f,v,k,ac){       // k: cuánto se mezcla con lo que ya había; ac: arrancando (+) o frenando (-)
  const V=6.2832,PI=Math.PI,L_=.47,sl=largoPaso(v),ds=clamp(.8/sl,.28,.42),am=clamp((v-1.6)/3,0,1),cad=c=>.957-.03*Math.cos(2*V*(c-ds/2)),mez=(q,w)=>w.forEach((x,i)=>q[i]=lerp(q[i],x,k));
  const pisa=c=>{const e=c/ds,t=e<.5?-.1*(1-e*2):.92*Math.pow((e-.5)*2,1.5),b=.39-sl*c,g=Math.max(t,0);return[b-.13*Math.cos(g)+.075*Math.sin(g),.075*Math.cos(g)+.13*Math.sin(g)+Math.max(0,-t)*.06,t]};
  const ang=c=>{const[x,z]=pisa(c),y=cad(c)-z,n=Math.min(.935,hyp(x,y)),kn=2*Math.acos(n/2/L_);return[(Math.atan2(x,y)+kn/2)*180/PI,kn*180/PI]},A0=ang(ds),A1=ang(1e-6);
  [[o.pi,-1,f],[o.pd,1,f+PI]].forEach(([q,l,g],n)=>{
    const c=((((g+PI/2)/V-.71+ds/2)%1)+1)%1;let x,z,t;
    if(c<ds)[x,z,t]=pisa(c);else{const u=(c-ds)/(1-ds),Y=VUELO[1].slice(),R=VUELO[2].map(a=>a*lerp(.78,1.05,am));for(let i=3;i<7;i++)Y[i]*=lerp(.78,1.06,am);Y[0]=A0[0];R[0]=A0[1];Y[7]=A1[0];R[7]=A1[1];
      const a=curva(VUELO[0],Y,u)*PI/180,b=a-Math.max(4,curva(VUELO[0],R,u))*PI/180;x=L_*(Math.sin(a)+Math.sin(b));z=cad(c)-L_*(Math.cos(a)+Math.cos(b));
      const t0=.92+A0[0]*PI/180-A0[1]*PI/180,t1=-.1+A1[0]*PI/180-A1[1]*PI/180;t=-b+lerp(t0,t1,u*u*(3-2*u))}
    mez(q,[x,l*.05,Math.max(0,z-.075)]);o.pu[n]=lerp(o.pu[n],t,k)});
  const s=Math.sin(f),me=V*.71-PI/2,c_=(((f+PI/2)/V-.71+ds/2)%1+1)%1,hz=cad(c_),in_=lerp(.09,.15,am)+clamp(ac,-1,1)*.09;
  mez(o.h,[0,-Math.cos(f-me)*.012,hz]);mez(o.c,[in_,-Math.cos(f-me)*.004,hz+.52-in_*in_]);mez(o.g,[-s*.17,s*.27,0]);
  [[o.i,-1,-s],[o.d,1,s]].forEach(([q,l,w])=>{const a=lerp(-.2,-.24,am)+w*lerp(.5,.72,am),b=1.6+w*.22,gi=l*Math.sin(o.g[1])*.185,ho=[o.c[0]+gi,l*.185*Math.cos(o.g[1]),o.c[2]-.03],af=.12-.05*w,an=-.06-.26*Math.max(0,w);      // el codo va doblado: atrás abre un poco, delante la mano sube hacia el pecho
    mez(q,[ho[0]+.305*Math.sin(a)+.265*Math.sin(a+b),ho[1]+l*(.305*af+.265*an),ho[2]-.305*Math.cos(a)*.99-.265*Math.cos(a+b)*.97])})
}
function marcha(o,f,v,vf,vr,manos,ac=0){
  const r=clamp((v-1.2)/2.6,0,1),m=(a,b)=>a+(b-a)*r,D=m(.42,.64),A=Math.min(.4,(1-D)*largoPaso(v)/2),V=6.2832,s=Math.sin(f),fr=Math.abs(vf);
  [[o.pi,-1,f],[o.pd,1,f+Math.PI]].forEach(([q,l,g],n)=>{
    const h=(((g+Math.PI/2)/V)%1+1)%1,w=h<D,u=w?h/D:(h-D)/(1-D),x=w?-A*Math.cos(Math.PI*u):A*(1-2*u);
    let t=w?m(.45,.95)*Math.max(0,1-u*1.5)-.28*Math.max(0,(u-.72)/.28):u<.18?-.28*(1-u/.18):m(.45,.75)*Math.max(0,(u-.62)/.38)**1.4;
    const z=w?m(.1,.36)*Math.sin(Math.PI*Math.pow(u,.78))*(.45+.55*Math.max(fr,.3)):0;t*=vf;
    q[0]=x*vf;q[1]=l*m(.1,.075)+x*vr*.85+l*Math.abs(vr)*.09;q[2]=z+Math.max(0,Math.sin(Math.abs(t)))*.13*(w?Math.max(0,1-u*2):1);o.pu[n]=t});
  const me=V*(D+(1-D)/2)-Math.PI/2,bo=Math.cos(2*(f-me));      // en medio del apoyo el cuerpo baja al correr y sube al caminar
  o.h=[0,Math.cos(f-me)*-m(.022,.012),m(.962,.905)-bo*m(-.012,.03)];o.c=[m(.035,.13)*(vf>0?vf:vf*.6),vr*.08*r+o.h[1]*.4,m(1.482,1.415)-bo*m(-.012,.032)];
  o.g[0]=-s*m(.1,.17)*vf;o.g[1]=s*m(.1,.24)*vf;if(manos)return;
  [[o.i,-1,-s],[o.d,1,s]].forEach(([q,l,w])=>{
    const e=m(.32,.62)*(.35+.65*fr),a=m(.02,-.16)+w*e*(vf<0?-1:1),c=m(.28,1.42)+Math.max(0,w)*m(.12,.3),ho=[o.c[0]+l*Math.sin(o.g[1])*.185,l*.185*Math.cos(o.g[1]),o.c[2]-.03],b_=l*m(.1,.13),an=l*m(.02,-.2);
    q[0]=ho[0]+.305*Math.sin(a)+.265*Math.sin(a+c);q[1]=ho[1]+.305*b_+.265*an;q[2]=ho[2]-.305*Math.cos(a)*.99-.265*Math.cos(a+c)*.97});
  const k=r*clamp((vf-.35)/.45,0,1);if(k>0)corre(o,f,v,k,ac)      // de lado y hacia atrás se queda en pasos cortos, como se defiende
}
/* El toque, cuadro a cuadro. t: segundos desde que la mano toca la pelota (negativo, antes). B: la pelota vista desde el cuerpo [adelante, derecha, arriba]; u: hacia dónde sale.
   En t=0 la palma queda apoyada en la pelota, por el lado contrario a donde sale; antes el brazo viene de atrás con el codo por delante, y después sigue el viaje y baja cruzado. */
const sua=(a,c,x)=>{const t=clamp((x-a)/(c-a),0,1);return t*t*(3-2*t)},v3={n(a){const l=hyp(...a)||1;return a.map(q=>q/l)},m:(a,c,k)=>a.map((q,i)=>q+c[i]*k),p:(a,c)=>a[0]*c[0]+a[1]*c[1]+a[2]*c[2]};
const trazo=(X,Y,t)=>{t=clamp(t,X[0],X[X.length-1]);return Y[0].length?Y[0].map((_,i)=>curva(X,Y.map(q=>q[i]),t)):curva(X,Y,t)};
const aprieta=(h,p)=>rep.on&&p===rep.h&&h===0?rep.ap:Math.exp(-h/.022)*Math.cos(h*75);      // cuánto está hundida la pelota: se aplasta y rebota un poquito
function apoya(B,u,ho,r){       // muñeca y mano para que la palma quede en la pelota, mirando hacia donde sale
  let W=v3.m(B,u,-r-.022),F,Y,mu=0;for(let i=0;i<3;i++){F=v3.n(v3.m(W,ho,-1));const q=clamp(v3.p(u,F),-1,1);mu=clamp(-Math.asin(q),-.6,1);let N=v3.m(u,F,-q);if(hyp(...N)<.2)N=v3.m(N,v3.m([0,0,1],F,-F[2]),-.3);N=v3.n(N);      // N: a dónde mira la palma sin doblar la muñeca
    const n=v3.m(N.map(v=>v*Math.cos(mu)),F,-Math.sin(mu));Y=v3.m(F.map(v=>v*Math.cos(mu)),N,Math.sin(mu));W=v3.m(v3.m(B,n,-r-.022),Y,-.082)}      // si la muñeca no da más, la mano toca la pelota por otro lado, pero no se mete dentro
  return{W,mu,t:[u[0],-u[1],u[2]],a:{B,u,r,W,mu}}}
function gesto(tipo,t,B,u,o,aire,r){
  if(tipo==='bloqueo'){
    const n0=v3.n([u[0]+.55,u[1]*.4,u[2]*.8]),X=[-.3,-.13,0,.04,.12,.3],c=[.03,clamp(B[1],-.4,.4)*.45,1.52],q={c,h:[0,c[1]*.3,.98],g:[0,0,0],m:[],pa:[]};
    [['i',-1],['d',1]].forEach(([k,l],j)=>{const n=v3.n([n0[0],n0[1]-l*.6,n0[2]]),s=apoya(B,n,[c[0],c[1]+l*.185,c[2]-.03],r*.93),W=s.W;q.pa[j]=s.a;q[k]=trazo(X,[[.24,l*.2,1.92],v3.m(W,n,-.05),W,v3.m(W,n,-.06),v3.m(W,n,.15),[.34,l*.2,1.9]],t);q.m[j]=[[n[0],-n[1],n[2]],.12,.06,trazo(X,[0,s.mu*.6,s.mu,s.mu-.1,s.mu+.35,.1],t)]});return q}
  if(tipo==='coloca'){
    const X=[-.26,-.09,0,.06,.16,.34],ba=clamp(1.95-B[2],0,.3)*trazo(X,[.4,1,1,.75,.35,.2],t),q={m:[],pa:[],h:[-.07-ba*.25,0,.94-ba],c:[.03,0,1.47-ba*1.05]};o={c:q.c};      // se agacha debajo de la pelota y empuja con las piernas
   [['i',-1],['d',1]].forEach(([k,l],j)=>{const a=v3.n([-.5,l*.72,-.5]),s=apoya(B,a.map(v=>-v),[o.c[0],o.c[1]+l*.185,o.c[2]-.03],r),W=s.W;q.pa[j]=s.a;
      q[k]=trazo(X,[[.24,l*.2,1.62],v3.m(W,u,-.09),W,v3.m(W,u,.1),v3.m(W,u,.2),[.28,l*.2,1.9]],t);q.m[j]=[s.t,.42,.35,trazo(X,[s.mu-.15,s.mu-.2,s.mu,s.mu+.3,s.mu+.4,.1],t)]});return q}
  if(tipo==='recibe'){
    const X=[-.24,-.07,0,.07,.2,.42],ba=o.c[2]>.8?clamp(o.c[2]-.34-B[2],0,.42):0,bk=ba*trazo(X,[.5,1,1,.8,.4,0],t),c=[o.c[0]+ba*.5,o.c[1],o.c[2]-ba*1.05],n=v3.n([u[0],u[1],Math.abs(u[2])+.6]),sm=[c[0],c[1],c[2]-.04],P_=v3.m(B,n,-r-.05),F=v3.n(v3.m(P_,sm,-1)),W=v3.m(P_,F,.1),q=ba?{h:[o.h[0]-bk*.2,o.h[1],o.h[2]-bk*.75],c:[o.c[0]+bk*.5,o.c[1],o.c[2]-bk*1.05]}:{},y=trazo(X,[v3.m(W,n,-.24),v3.m(W,n,-.13),W,v3.m(W,n,.06),v3.m(W,n,.11),W],t);q.i=[y[0],y[1]-.036,y[2]];q.d=[y[0],y[1]+.036,y[2]];return q}
  // remate, saque y finta
  const X=[-.42,-.24,-.1,-.045,0,.05,.13,.26],c=trazo(X,[[-.02,0,1.46],[-.11,0,1.5],[-.07,0,1.51],[.03,0,1.51],[.1,.01,1.5],[.15,.01,1.49],[.21,0,1.47],[.25,0,1.44]],t),s=apoya(B,u,[.1+.19*Math.sin(.3),.19*Math.cos(.3),1.47],r),W=s.W,fi=tipo==='finta'?.35:1;
  const q={c,g:trazo(X,[[-.1,-.3,0],[-.32,-.78,0],[-.14,-.48,0],[.04,-.02,0],[.12,.3,0],[.18,.42,0],[.22,.55*fi,0],[.22,.58*fi,0]],t),h:trazo(X,[[0,0,.97],[.07,0,.97],[.06,0,.97],[0,0,.98],[-.04,0,.98],[-.07,0,.97],[-.09,0,.96],[-.08,0,.95]],t),
    d:trazo(X,[[-.12,.34,1.2],[-.33,.36,1.72],[-.26,.33,1.86],v3.m(W,u,-.2),W,v3.m(W,u,.2*fi),fi<1?v3.m(W,u,.16):[.52,-.03,1.3],fi<1?[.4,.12,1.5]:[.34,-.2,.92]],t),
    i:trazo(X,[[.2,-.26,1.5],[.36,-.18,2.04],[.34,-.2,1.9],[.25,-.24,1.6],[.16,-.27,1.36],[.09,-.29,1.2],[.02,-.32,1.1],[-.05,-.34,1.1]],t)};
  if(aire){q.pi=trazo(X,[[-.2,-.12,.1],[-.5,-.12,.42],[-.45,-.12,.38],[-.2,-.13,.2],[.02,-.14,.1],[.1,-.14,.07],[.12,-.14,.05],[.03,-.15,.02]],t);q.pd=trazo(X,[[-.25,.13,.14],[-.56,.13,.5],[-.5,.13,.44],[-.28,.14,.26],[-.08,.15,.15],[.02,.15,.1],[.08,.15,.07],[.03,.15,.03]],t)}
  q.pa=[0,s.a];q.m=[0,[trazo(X,[[.3,.9,0],[.6,.6,.4],[.9,.2,.4],s.t,s.t,s.t,[.4,.6,-.6],[.1,.9,-.3]],t),trazo(X,[.5,.4,.32,.24,.2,.3,.45,.5],t),trazo(X,[.35,.3,.22,.14,.1,.2,.35,.4],t),trazo(X,[0,-.35,-.5,s.mu-.4,s.mu,s.mu+.4*fi,.6*fi,.2],t)]];
  return q}
const TIG={remate:'remate',saque:'remate',finta:'finta',bloqueo:'bloqueo',recibe:'recibe',pase:'coloca'};
function toqueDe(p){             // el toque que manda ahora en su cuerpo
  if(!rep.on){const o=p.to;return o&&S.modo!=='demo'&&S.t>=o.t&&S.t-o.t<.5&&o.u?o:null}
  let m=null;for(const o of rep.toq)if(o.p===p&&!o.x&&o.u){const h=S.t-o.t;if(h>-.42&&h<.5&&(!m||Math.abs(h)<Math.abs(S.t-m.t)))m=o}return m}
const DEB={remate:[.34,.16,2.03],bloqueo:[.32,0,2.2],coloca:[.27,0,1.93],recibe:[.56,0,.95],plancha:[.8,0,.24]};      // dónde queda la pelota, vista desde el cuerpo, en un toque bien hecho
function pega(p,to,o,k){
  const h=S.t-to.t,re=rep.on,bajo=to.tipo==='pase'&&(to.b[2]-to.q[2])/k<1.5,g_=bajo?'recibe':TIG[to.tipo];if(!g_)return null;
  const cf=Math.cos(to.cara),sf=Math.sin(to.cara),loc=(x,y,z)=>[x*cf+y*sf,x*sf-y*cf,z],pl=p.pose==='plancha'&&g_==='recibe',D=DEB[pl?'plancha':g_==='finta'?'remate':g_],ai=to.q[2]>.05;
  // el cuerpo se acomoda unos centímetros para que el brazo llegue estirado y no doblado
  const l=loc(to.b[0]-to.q[0],to.b[1]-to.q[1],0),d=[l[0]-D[0]*k,l[1]-(g_==='bloqueo'?clamp(l[1],-.3,.3):D[1]*k),ai?to.b[2]-to.q[2]-D[2]*k:0],n=hyp(d[0],d[1]),M=re?pl?.45:.5:g_==='bloqueo'?.36:g_==='recibe'?pl?.5:.32:.12,z=re?clamp(d[2],-.85,.15):clamp(d[2],-.3,.1);{const c=Math.min(n,M),q=re||c<=.12?c:.12+(c-.12)*sua(-.01,.045,h);if(n>q){d[0]*=q/n;d[1]*=q/n}}
  const pz=ai?.02+Math.max(0,p.z<.3?p.z*.3:.1):0,dz=ai?Math.max(z,pz-to.q[2]):0,be=(re?sua(-.42,-.08,h):1)*(1-sua(.12,.48,h));
  const B=[(l[0]-d[0])/k,(l[1]-d[1])/k,(to.b[2]-to.q[2]-dz)/k],u=v3.n(loc(...to.u)),ap=aprieta(Math.max(0,h),p),q=gesto(g_,re?h:Math.max(0,h),B,u,o,ai,(.17*(re?.86:1)*(1-.3*Math.max(0,ap)))/k);
  const w=(re?sua(g_==='remate'||g_==='finta'?-.42:-.26,g_==='remate'||g_==='finta'?-.26:-.09,h):1)*(1-sua(.26,.5,h)),J={...p.J};
  for(const n of['h','c','i','d','pi','pd','g'])if(q[n])J[n]=p.J[n].map((v,i)=>lerp(v,q[n][i],w));
  if(q.m){const nat=l=>{const s=l?J.d:J.i,a=sua(J.c[2]-.1,J.c[2]+.22,s[2]);return p.J.m&&p.J.m[l]||[[a+.12,(l?1:-1)*(1-a*.75),-.1*a],.5-.38*a,.3-.2*a,0]};J.m=[0,1].map(l=>{const a=nat(l),c=q.m[l];return c?[a[0].map((v,i)=>lerp(v,c[0][i],w)),lerp(a[1],c[1],w),lerp(a[2],c[2],w),lerp(a[3]||0,c[3],w)]:p.J.m&&p.J.m[l]})}
  if(q.pa){const v=w*sua(-.2,-.05,h)*(1-sua(.04,.16,h));if(v>.01)J.pa=q.pa.map(a=>a&&{...a,w:v})}
  return{J,o:[(d[0]*cf+d[1]*sf)*be,(d[0]*sf-d[1]*cf)*be,dz*be],pz:0,ca:p.cara+((to.cara-p.cara+Math.PI*3)%(Math.PI*2)-Math.PI)*(re?be:0)}}
function jugador(e,p,dt){
  if(!en3()&&P(p.x,p.y,1).d<1.6){p.cz=null;return}   // quedó detrás de la cámara
  const v=hyp(p.vx,p.vy);let nm=p.pose;if(nm==='listo'&&v>1.3)nm='corre';
  const T=POSE[nm]||POSE.listo,o={h:[...T.h],c:[...T.c],i:[...T.i],d:[...T.d],pi:[0,-.17,0],pd:[0,.17,0],g:[...(GIRO[nm]||[0,0]),0],pu:[0,0,0],ab:[0,0,0]};      // pu: puntas de los pies; ab: codos abiertos; g: giro de la cadera y de los hombros
  if(nm==='listo'){o.pi=[.08,-.24,0];o.pd=[-.04,.24,0];const y=Math.sin(S.t*3+p.i)*.012;o.c[2]+=y;o.i[2]+=y;o.d[2]+=y;const q=Math.sin(S.t*1.5+p.i*1.9)*.022;o.h[1]+=q;o.c[1]-=q*.4;o.g[0]=q*2;o.g[1]=-q*2.6;if(v>.3){o.pi[2]=Math.max(0,Math.sin(p.fase*2))*.12;o.pd[2]=Math.max(0,-Math.sin(p.fase*2))*.12}
    if(ra.fase==='juego'&&Math.abs(p.x)<1.3){o.h[2]=.92;o.c[2]=1.42;o.i=[.25,-.25,1.6];o.d=[.25,.25,1.6]}
    if(ra.fase==='pre'||ra.fase==='muerta'){o.h=[0,0,.975];o.c=[.015,0,1.495];o.i=[.07,-.225,.885];o.d=[.07,.225,.885];o.pi=[.03,-.13,0];o.pd=[-.02,.13,0]}}
  const cf=Math.cos(p.cara),sf=Math.sin(p.cara),vf=v>.2?(p.vx*cf+p.vy*sf)/v:1,vr=v>.2?(p.vx*sf-p.vy*cf)/v:0;   // hacia dónde va, visto desde su cuerpo: de frente y de lado
  const vk=v/talla(p),ve=nm==='corre'||(nm==='festeja'&&v>1.4);p.cm=clamp((p.cm||0)+(ve?dt*7:-dt*9),0,1);      // cm: cuánto lleva corriendo, para entrar y salir de la carrera sin tirón
  if(ve)marcha(o,p.fase*1.5,vk,vf,vr,nm==='festeja',(v-(p.v_??v))*.45);
  else if(nm==='listo'&&v>.35&&(ra.fase==='pre'||ra.fase==='muerta'))marcha(o,p.fase*1.5,vk,vf,vr);
  {const n=Math.floor(p.fase*1.5/Math.PI);if(n!==p.pisa){if(v>1.6&&!(p.z>.02)&&!(p.caido>0)&&p.pisa!==undefined)son_('paso',(p===ctl?1:.35)*clamp(v/5,.4,1));p.pisa=n}
    if(!S.arena&&p===ctl&&(p.v_||0)-v>1.7&&!(p.z>.02))son_('chirrido');p.v_=(p.v_||0)+(v-(p.v_||0))*Math.min(1,dt*9)}
  if(nm==='recibe'){o.pi=[.12,-.3,0];o.pd=[-.08,.3,0]}
  const ga=S.t-p.pt,ma=p.mano&&S.t>=p.mano.h?S.t-p.mano.h:9;     // lo que pasó desde el gesto y desde que soltó la pelota
  if(nm==='recibe'&&ma<.28){o.i[2]=o.d[2]=1.02;o.h[2]=.74;o.c[2]=1.22}                          // acompaña la pelota con las piernas
  if(nm==='coloca'&&ma<.28){o.i=[.32,-.2,2.08];o.d=[.32,.2,2.08];o.h[2]=.97;o.c[2]=1.5}           // termina el pase con los brazos estirados
  if(nm==='pega'&&ga>.1){const q=Math.min(1,(ga-.1)/.16);o.g=[.22*q,.35+.35*q,0];o.d=[lerp(.5,.42,q),lerp(.05,-.2,q),lerp(1.75,.98,q)];o.i=[-.08,-.34,1.18];o.c[0]=.12+.12*q}   // el brazo termina abajo, cruzado
  if(nm==='plancha'){o.pi=[-1.1,-.14,.22];o.pd=[-1.05,.14,.12];
    if(p.caido>0&&p.caido<.45){o.h=[-.16,0,.52];o.c=[.14,0,1];o.i=[.5,-.2,p.caido>.22?.1:.62];o.d=[.3,.24,.8];o.pi=[-.42,-.15,.03];o.pd=[.24,.17,0]}}               // se levanta apoyando una rodilla
  if(nm==='triste'){const f=p.fes_;if(f===1){o.h=[-.2,0,.84];o.c=[.24,0,1.2];o.i=[.32,-.17,.6];o.d=[.32,.17,.6]}else if(f===2){o.c=[.02,0,1.4];o.i=[-.02,-.17,1.78];o.d=[-.02,.17,1.78]}else if(f===0){o.c=[.04,0,1.42];o.i=[.02,-.26,.98];o.d=[.02,.26,.98]}}
  if(p.z>.05)p.vo=1;else if(p.vo){p.vo=0;p.cae_=S.t}
  if(!p.aire&&p.cae_!==undefined){const q=(S.t-p.cae_)/.32;if(q>=0&&q<1){const k=Math.sin(q*Math.PI)*.17;o.h[2]-=k;o.c[2]-=k*1.15;o.c[0]+=k*.5;o.pi[1]-=k*.4;o.pd[1]+=k*.4}}   // amortigua la caída
  if(p.aire){const k=p.vz>0?1:.4;o.pi=[-.3*k,-.14,.22*k];o.pd=[-.42*k,.14,.36*k]}
  if(nm==='bloquea'&&p.man){const m=-p.man*cf,a=Math.abs(m);o.i[1]+=m*.3;o.d[1]+=m*.3;o.i[2]-=a*(m>0?.1:.03);o.d[2]-=a*(m<0?.1:.03);o.c[1]+=m*.09}      // se estira hacia el lado de las manos
  if(nm==='festeja'){const s=Math.abs(Math.sin((S.t-p.pt)*7+p.i));p.zf=s*.22;o.i[2]+=s*.1;o.d[2]+=s*.1;const f=p.fes_;if(f===0){p.zf=0;o.i=[.2,-.3,.95];o.d=[.34,.1,1.62]}else if(f===2){p.zf=0;o.i=[.1,-.5,1.75+s*.06];o.d=[.1,.5,1.75+s*.06];o.c[0]=.06}else if(f===3){p.zf=0;o.i=[-.05,-.72,1.4+s*.12];o.d=[-.05,.72,1.4-s*.12+.12];o.c[0]=.16}}else if(nm==='grupo'){const s=Math.abs(Math.sin(S.t*6.5));p.zf=s*.24;o.i[2]+=s*.05;o.d[2]+=s*.05}else p.zf=0;
  if(b.en===p){o.i=[.3,-.12,1.08];o.d=[.3,.12,1.08];o.h[2]=.93;o.c[2]=1.44;o.c[0]=0}
  const k=talla(p);let zz=p.z+p.zf;
  if(p.mano&&S.t<p.mano.h){const m=p.mano,dx=m.x-p.x,dy=m.y-p.y,q=[(dx*cf+dy*sf)/k,(dx*sf-dy*cf)/k,(m.z-zz)/k-.06];if(nm==='pega')o.d=q;else{o.i=[q[0],q[1]-.08,q[2]];o.d=[q[0],q[1]+.08,q[2]]}}
  {const T=nm==='carga'&&p.aire&&!rep.on?plan&&plan.p===p&&plan.tipo==='ataque'?plan.t:ra.fase==='lanza'&&ra.saq===p?ra.tc:0:0;if(T){const q=gesto('remate',clamp(S.t-T,-.4,-.07),[.34,.16,2.03],[.85,0,-.5],o,1,.13);for(const n in q)if(o[n])o[n]=[...q[n]]}}      // arma el brazo antes de pegarle
  if(!p.J)p.J=o;else{const a=nm==='corre'?lerp(Math.min(1,dt*22),1,p.cm*p.cm):Math.min(1,dt*(nm==='pega'||nm==='plancha'?30:17));const mu=nm!=='pega'&&nm!=='plancha'&&!(p.mano&&S.t<p.mano.h)&&dt>0;p.JV=p.JV||{i:[0,0,0],d:[0,0,0]};
    for(const n in o)for(let i=0;i<3;i++){if(mu&&p.JV[n]){const n_=Math.ceil(dt/.012),h=dt/n_,V=p.JV[n],w=nm==='corre'?lerp(25,60,p.cm):19;for(let j=0;j<n_;j++){V[i]+=((o[n][i]-p.J[n][i])*w*w-1.45*w*V[i])*h;p.J[n][i]+=V[i]*h}}   // los brazos van con resorte: arrancan suave y se pasan un poquito
      else{p.J[n][i]+=(o[n][i]-p.J[n][i])*a;if(p.JV[n])p.JV[n][i]=0}}}
  p.J.m=p.cm>.02?[-1,1].map(l=>[[.3,l*.9,0],lerp(.42,1.45,p.cm),lerp(.3,1.35,p.cm),0]):undefined;      // corriendo, el puño flojo
  const to=toqueDe(p),gz=to?pega(p,to,o,k):null;let J=p.J;if(gz){J=gz.J;zz=Math.max(gz.pz,zz+gz.o[2])}
  const ox=gz?gz.o[0]:0,oy=gz?gz.o[1]:0,A=q=>P(p.x+ox+(cf*q[0]+sf*q[1])*k,p.y+oy+(sf*q[0]-cf*q[1])*k,zz+q[2]*k);
  const up=[J.c[0]-J.h[0],J.c[1]-J.h[1],J.c[2]-J.h[2]],un=hyp(...up)||1,ux=up.map(q=>q/un),en=t=>[J.h[0]+up[0]*t,J.h[1]+up[1]*t,J.h[2]+up[2]*t];
  const hi=[J.c[0],J.c[1]-.185,J.c[2]-.03],hd=[J.c[0],J.c[1]+.185,J.c[2]-.03],ci=[J.h[0],J.h[1]-.085,J.h[2]],cd=[J.h[0],J.h[1]+.085,J.h[2]];
  const cab=[J.c[0]+ux[0]*.25+.03,J.c[1],J.c[2]+Math.max(.05,ux[2]*.25)];
  if(en3()){{const c0=p.cara;if(gz)p.cara=gz.ca;R3.jugador(p,e,J,p.x+ox,p.y+oy,zz,k,b,dt,v);p.cara=c0}const c=A([cab[0],cab[1],cab[2]+.04]);p.cz=c;p.K=c.k*k;return}
  const [ki,fi]=codo(ci,J.pi,.47,[1,-.12,.2]),[kd,fd]=codo(cd,J.pd,.47,[1,.12,.2]);
  const [ei,mi]=codo(hi,J.i,.34,J.i[2]<J.c[2]?[-1,-.25,-.35]:[-.3,-1,-.5]),[ed,md]=codo(hd,J.d,.34,J.d[2]<J.c[2]?[-1,.25,-.35]:[-.3,1,-.5]);
  const K=A(J.c).k*k,cam_=p.rol==='LIB'?e.lib:e.cam,ar=S.arena,m=(q,r,col)=>miembro(q,r.map(v=>v*K),col);
  const rrx=sf*cam.r[0]-cf*cam.r[1],fx_=cf*cam.r[0]+sf*cam.r[1];         // cuánto se ve de frente y cuánto de lado
  g.lineCap=g.lineJoin='round';
  const pierna=(a,r,f)=>{const q=[A(a),A(r),A(f)],pu=A([f[0]+.19,f[1],Math.max(0,f[2])+.01]),ta=A([f[0]-.05,f[1],Math.max(0,f[2])+.02]),to=med(q[1],q[2],.88);return{d:q[1].d,f(){
    m([q[0],med(q[0],q[1],.5),q[1],med(q[1],q[2],.34),q[2]],[.088,.083,.055,.062,.034],p.piel);
    if(!ar)m([med(q[1],q[2],.5),q[2]],[.058,.043],'#ffffff');
    m([ta,med(ta,pu,.5),pu],ar?[.036,.038,.03]:[.046,.05,.04],ar?p.piel:e.id?'#ffd23c':'#e2263c');
    if(!ar)m([med(q[0],q[1],.9),med(q[1],q[2],.12)],[.066,.064],'#2a2430');
    m([q[0],med(q[0],q[1],.3),med(q[0],q[1],ar?.62:.5)],[.1,.104,.104],e.sho)}}};
  const brazo=(a,r,h)=>{const q=[A(a),A(r),A(h)],pu={x:q[2].x+(q[2].x-q[1].x)*.3,y:q[2].y+(q[2].y-q[1].y)*.3};return{d:(q[1].d+q[2].d)/2,f(){
    m([q[0],med(q[0],q[1],.45),q[1],med(q[1],q[2],.3),q[2]],[.054,.053,.039,.042,.026],p.piel);
    m([q[2],med(q[2],pu,.5),pu],[.03,.041,.026],p.piel);
    if(!ar)m([q[0],med(q[0],q[1],.55)],[.068,.069],cam_)}}};
  const an=(w,d)=>hyp(w*rrx,d*fx_),tor={d:A(en(.55)).d,f(){
    const q=[-.06,.22,.55,.85,1.03].map(t=>A(en(t)));
    m([A(en(.95)),A(cab)],[.058,.05],p.piel);
    m(q,[an(.148,.115),an(.132,.105),an(.165,.125),an(.196,.12),an(.115,.075)],cam_);
    m([A(en(-.1)),A(en(.06))],[an(.145,.11),an(.15,.115)],e.sho);
    const c=A(en(.62));
    if(Math.abs(rrx)>.35&&K>18){g.save();g.translate(c.x,c.y);g.scale(clamp(Math.abs(rrx),.35,1),1);const z=K*.56;g.drawImage(numero(p.num,p.rol==='LIB'&&e.id?TIN:'#ffffff'),-z/2,-z/2,z,z);g.restore()}
  }};
  const cz=A(cab),cabeza={d:cz.d-.02,f(){cabezaDib(g,cz.x,cz.y,.14*K,p,fx_,-(cf*cam.f[0]+sf*cam.f[1]),rrx,nm)}};
  [pierna(ci,ki,fi),pierna(cd,kd,fd),tor,cabeza,brazo(hi,ei,mi),brazo(hd,ed,md)].sort((a,c)=>c.d-a.d).forEach(q=>q.f());
  p.cz=cz;p.K=K;
}
function cabezaDib(c,x,y,r,p,fx,fd,rr,nm){  // fx: hacia la derecha de la pantalla, fd: hacia la cámara
  const e=p.est,som=tono(p.piel,.76);c.save();c.translate(x,y);c.lineJoin='round';
  // cráneo y mandíbula, orejas
  const s=clamp((fd+.45)/.8,0,1),ox=fx*r*.22;
  c.fillStyle=som;c.beginPath();c.ellipse(ox*.6,r*.1,r*.8,r*1.02,0,0,7);c.fill();
  if(Math.abs(rr)>.35)for(const q of[-1,1]){c.beginPath();c.ellipse(q*r*.82*Math.abs(rr)-fx*r*.2,r*.22,r*.15,r*.24,0,0,7);c.fill()}
  // pelo: corto a los lados y con volumen arriba, con la frente despejada
  const vo=[.3,.34,.24,.3,.1,.26,.16,.08,.12,.1,.02,.3][e],X0=-fx*r*.14,hl=lerp(.7,-.3,s);
  if(e===7||e===8||e===9){c.fillStyle=tono(p.pc,.8);c.beginPath();if(e===8)c.roundRect(X0-r*1.02,-r*.6,r*2.04,r*2.3,r*.5);else if(e===7)c.ellipse(-fx*r*1.1-r*.75,r*.35,r*.24,r*.95,.35,0,7);else c.arc(X0,-r*1.16,r*.38,0,7);c.fill()}
  const alto=u=>1.02+vo*Math.max(0,Math.sin(u*Math.PI))**.7*(e===3?1.25-.5*u:1),bor=u=>{const a=Math.PI*(1+u);return[X0+Math.cos(a)*r*.92,Math.sin(a)*r*altV(u)+r*.05]};
  const masa=()=>{c.beginPath();c.moveTo(X0-r*.92,r*lerp(.55,.12,s));for(let q=0;q<=20;q++)c.lineTo(...bor(q/20));c.lineTo(X0+r*.92,r*lerp(.55,.12,s));c.quadraticCurveTo(X0,r*(hl*1.6+.9*(1-s)),X0-r*.92,r*lerp(.55,.12,s));c.closePath()};
  masa();c.fillStyle=e===10?tono(p.pc,1.25):p.pc;c.fill();
  if(s>.05){
    c.fillStyle=p.piel;c.beginPath();const fw=r*.74*Math.max(.62,s);c.moveTo(ox-fw,-r*.12);c.bezierCurveTo(ox-fw*1.02,r*.72,ox-fw*.78,r*1.1,ox+fx*r*.06,r*1.12);c.bezierCurveTo(ox+fw*.78,r*1.1,ox+fw*1.02,r*.72,ox+fw,-r*.12);c.quadraticCurveTo(ox,-r*.75,ox-fw,-r*.12);c.fill();
    // nacimiento del pelo, por encima de la cara: frente despejada y patillas
    c.fillStyle=e===10?tono(p.pc,1.25):p.pc;c.beginPath();c.moveTo(ox-fw*1.04,r*.3);c.quadraticCurveTo(ox-fw*.98,-r*.28,ox-fw*.5,-r*.4);c.quadraticCurveTo(ox,-r*.52,ox+fw*.5,-r*.4);c.quadraticCurveTo(ox+fw*.98,-r*.28,ox+fw*1.04,r*.3);c.lineTo(X0+r*.93,0);c.lineTo(X0+r*.8,-r*.7);c.lineTo(X0-r*.8,-r*.7);c.lineTo(X0-r*.93,0);c.closePath();c.fill();
    if(e===5){c.fillStyle='#1f5fd0';c.fillRect(ox-r*.86*s,-r*.5,r*1.72*s,r*.17)}
    for(const q of[-1,1]){const X=fx*r*.62+q*Math.abs(rr)*r*.33;if(Math.abs(rr)<.3&&q*fx<0)continue;
      c.fillStyle='#fff';c.beginPath();c.ellipse(X,r*.28,r*.15,r*.095,0,0,7);c.fill();c.fillStyle='#4a2f20';c.beginPath();c.arc(X+fx*r*.03,r*.28,r*.085,0,7);c.fill();c.fillStyle=TIN;c.beginPath();c.arc(X+fx*r*.03,r*.28,r*.045,0,7);c.fill();
      c.strokeStyle=tono(p.pc,.7);c.lineWidth=Math.max(.8,r*.07);c.beginPath();const t=nm==='triste'?-.06:.015;c.moveTo(X-r*.17,r*(.05+(q<0?-t:t)));c.lineTo(X+r*.17,r*(.05+(q<0?t:-t)));c.stroke()}
    c.strokeStyle=som;c.lineWidth=Math.max(.8,r*.08);c.beginPath();c.moveTo(fx*r*.72,r*.38);c.lineTo(fx*r*.82+r*.03,r*.56);c.stroke();
    const bx=fx*r*.6;if(nm==='festeja'||nm==='pega'){c.fillStyle='#7a1f2b';c.beginPath();c.ellipse(bx,r*.78,r*.17,r*.12,0,0,7);c.fill()}else{c.strokeStyle='#7a3a2e';c.beginPath();c.moveTo(bx-r*.13,r*.77);c.lineTo(bx+r*.13,r*.77);c.stroke()}
  }
  if(e===2){for(let q=0;q<26;q++){const u=(q%13)/12,f=q<13?1:.8,[x_,y_]=bor(u);c.fillStyle=tono(p.pc,q%3?1:1.3);c.beginPath();c.arc(X0+(x_-X0)*f,y_*f-(q<13?0:r*.02),r*.17,0,7);c.fill()}}
  else if(e!==10&&r>14){c.strokeStyle=tono(p.pc,1.16);c.lineWidth=r*.05;c.lineCap='round';for(let q=1;q<8;q++){const u=q/8+(e===1?.03*(q%2):0),[x_,y_]=bor(u),k=e===3?.35:.06;c.beginPath();c.moveTo(X0+(x_-X0)*.62-k*r*.5,y_*.62);c.quadraticCurveTo(X0+(x_-X0)*.86-k*r*.3,y_*.72,X0+(x_-X0)*.9+k*r*.3,y_*.92);c.stroke()}}
  c.restore();
}

/* ---------- Efectos ---------- */
const fx={part:[],txt:[],marca:null,est:[],lin:0,sac:0,conf:[]};
function impacto(q,f){cola('imp',[+q.x.toFixed(2),+q.y.toFixed(2),+q.z.toFixed(2),f]);if(!S.red&&S.modo==='juego')hielo=.03+.06*f;if(quieto||pref.ligero)return;fx.lin=f;fx.sac=f*7;for(let i=0;i<10;i++){const a=rnd(6.28);fx.part.push({x:q.x,y:q.y,z:q.z,a,v:rnd(60,190)*f,t:0,d:rnd(.2,.4)})}}
function onoma(q,t){cola('ono',[q.x,q.y,q.z,t]);fx.txt.push({x:q.x,y:q.y,z:q.z+.5,t:0,d:.75,s:t,on:1})}
function voz(p,s){cola('voz',[p.s<0?0:1,p.i,s]);const gr=GRI.has(s);if(gr&&!S.red){rep.voz.push({t:S.t,p,s});if(rep.voz.length>8)rep.voz.shift()}if(S.modo==='juego'&&(p.s<0||gr))fx.txt.push({p,t:0,d:gr?1.1:.8,s,gr})}
const CZ=['#ff4757','#ffc928','#2ee07a'],unoDe=q=>q[Math.floor(Math.random()*q.length)];
/* Lo que sale al rematar, y lo que grita cada quien */
const MSG=[['¡Muy mal!','¡Te faltó tiempo!','¡Muy tarde!'],['¡Casi!','¡Por poquito!','¡Casi, casi!'],['¡Remate perfecto!','¡Qué remate!','¡Imparable!']],MSP=['¡Muy pronto!','¡Te adelantaste!'],MSF=['¡Te faltó pegarle!'],
 GRR=['¡Toma!','¡Guárdala!','¡Ahí te va!','¡Cógela!','¡Pa’ ti!'],GRD=['¡Aquí estoy!','¡La tengo!','¡Por aquí no!','¡Eso no es nada!'],GRB=['¡Por aquí no!','¡Cerrado!','¡Pa’ tu casa!'],GRI=new Set([...GRR,...GRD,...GRB]);
const colM=s=>s==='¡Perfecto!'||s==='Regular'||MSG[1].includes(s)?'#ffd23c':s==='¡Saque perfecto!'||MSG[2].includes(s)?'#5dff9b':MSG[0].includes(s)||MSP.includes(s)||MSF.includes(s)?'#ff6b6b':'#fff';
function cartel(s,u=yo){if(u!==yo){cola('car',[s,u.id]);return}const n=MSG.findIndex(q=>q.includes(s)),m=n>=0?n:MSP.includes(s)||MSF.includes(s)?0:-1;      // cómo salió el remate: va debajo del círculo, que se queda de ese color
  if(m>=0&&u.ctl){anR.n=m;anR.fin=performance.now()+1000;fx.txt.push({x:u.ctl.x,y:u.ctl.y,z:0,t:0,d:1,s,ca:colM(s),pie:1});return}
  fx.txt.push({x:b.x,y:b.y,z:Math.max(b.z,.6)+.5,t:0,d:.9,s,ca:colM(s)})}
const anR={n:0,fin:0};
let hielo=0;                 // el golpe fuerte congela la imagen un instante
function polvo(q){cola('po',[q.x,q.y,q.z]);if(quieto||pref.ligero)return;for(let i=0;i<7;i++)fx.part.push({x:q.x,y:q.y,z:q.z,a:rnd(6.28),v:rnd(30,80),t:0,d:rnd(.15,.3)})}
/* Viñeta de quien hizo el punto: se abre de un tajo, con su cara de cerca, el apodo letra a letra y la frase. */
const DLU=1.6,LUJ={h:[0,0,.95],c:[.05,0,1.46],i:[.3,-.3,1.16],d:[.3,.36,1.6],pi:[.05,-.15,0],pd:[-.05,.15,0]};
function luce(ei,pi,fr){cola('luce',[ei,pi,fr]);const e=S.eq[ei],p=e.j[pi];if(S.modo!=='juego')return;
  {const a=$('aviso');a.classList.add('arr');a.style.setProperty('--ar',Math.max(66,Math.round(VH*(VW>VH?.5:.41)-altoLuce()*.63-46))+'px')}       // el cartel sube: abajo va la viñeta, que ya dice quién fue
  const q=fx.luce={e,p,f:p.fr[fr]||p.fr[0],t:0,im:null,s:ei?-1:1},w=Math.min(VW,560),h=altoLuce(),k=Math.min(2,DPR),fo=document.createElement('canvas');fo.width=w*k;fo.height=h*k;fondoLuce(fo.getContext('2d'),fo.width,fo.height,e.cam,ei?.7:.3);
  const plano=()=>{caraPlana(fo,e,p,ei);q.im=fo};
  if(en3())R3.retrato({p,fondo:fo,lado:ei?1:-1,J:LUJ,k:altV(p)/1.85*(S.n<6?1.3:1.14),ge:[3,1,2,3][p.fes_]||1,listo(o){q.im=o}});else plano()}
function caraPlana(fo,e,p,ei){const c=fo.getContext('2d'),H=fo.height,X=fo.width*(ei?.72:.28),r=H*.3;c.fillStyle=tono(e.cam,.7);silueta_(c,X,H*.8,r*1.5,H*.5);c.fillStyle=tono(p.piel,.76);c.fillRect(X-r*.4,H*.55,r*.8,r*.9);cabezaDib(c,X,H*.44,r,p,.35*(ei?-1:1),.92,ei?.85:-.85,'festeja')}      // sin 3D: la cabeza dibujada
function silueta_(c,x,y,a,h){c.beginPath();c.moveTo(x-a,y+h);c.quadraticCurveTo(x-a,y-h*.2,x,y-h*.25);c.quadraticCurveTo(x+a,y-h*.2,x+a,y+h);c.fill()}
const altoLuce=()=>Math.round(clamp(VH*.27,120,230));
function fondoLuce(c,w,h,col,fx_){   // rayos desde la cara, trama de puntos y un degradado del color del equipo al morado
  const a=c.createLinearGradient(0,0,w,h);a.addColorStop(0,tono(col,.55));a.addColorStop(.5,col);a.addColorStop(1,'#2b261f');c.fillStyle=a;c.fillRect(0,0,w,h);
  const X=w*fx_,Y=h*.45;for(let i=0;i<46;i++){const g_=i/46*6.283+(i*37%10)*.012,an=.012+(i*53%9)*.0055,r0=h*(.62+(i*29%7)*.05);c.fillStyle=i%3?'#ffffff30':'#ffffff66';c.beginPath();c.moveTo(X+Math.cos(g_)*r0,Y+Math.sin(g_)*r0);c.lineTo(X+Math.cos(g_-an)*w*1.3,Y+Math.sin(g_-an)*w*1.3);c.lineTo(X+Math.cos(g_+an)*w*1.3,Y+Math.sin(g_+an)*w*1.3);c.fill()}
  c.fillStyle='#16141055';const p=h/17;for(let y=0;y<9;y++)for(let x=0;x<w/p;x++){const r=p*.42*(1-y/9);c.beginPath();c.arc((x+(y%2)/2)*p,h-y*p*.86,r,0,7);c.fill()}}
function pintaLuce(dt){
  const q=fx.luce;if(!q)return;q.t+=dt;const t=q.t;if(t>DLU||S.modo!=='juego'){fx.luce=null;return}
  const s=q.s,H=altoLuce(),ab=quieto?1:1-Math.pow(1-clamp((t-.07)/.2,0,1),3),sa=quieto?0:Math.pow(clamp((t-DLU+.2)/.2,0,1),2),al=Math.max(.02,ab*(1-sa)),in_=H*.13*-s,cy=VH*(VW>VH?.5:.41);
  g.save();g.translate(0,cy);
  const forma=(m,k=al)=>{const a=H/2*k+m;g.beginPath();g.moveTo(-20,-a+in_);g.lineTo(VW+20,-a-in_);g.lineTo(VW+20,a-in_*.55);g.lineTo(-20,a+in_*.55);g.closePath()};
  if(t<.16){const k=t/.16;g.fillStyle='#fff';g.globalAlpha=1-k*.4;g.beginPath();const x=s>0?-40+k*(VW+200):VW+40-k*(VW+200);g.moveTo(s>0?-20:VW+20,s>0?in_:-in_);g.lineTo(x,-5*(1-k)-4);g.lineTo(x,5*(1-k)+4);g.fill();g.globalAlpha=1}   // el tajo de luz
  if(t>.07){
    forma(9);g.fillStyle='#14120e';g.fill();forma(6);{const a=g.createLinearGradient(0,0,VW,0);a.addColorStop(0,'#ffb52b');a.addColorStop(.5,'#ffffff');a.addColorStop(1,'#ff8a00');g.fillStyle=a}g.shadowColor='#ffb52b';g.shadowBlur=pref.ligero?0:16;g.fill();g.shadowBlur=0;
    forma(0);g.save();g.clip();
    const z=1.16-.1*Math.min(1,t/.45)-.03*t,te=t<.4?Math.sin(t*90)*(1-t/.4)*4:0,w=Math.max(VW,H*1.2)*z*1.02,h_=H*1.3*z;
    if(q.im){const r=Math.max(w/q.im.width,h_/q.im.height),X=VW/2-q.im.width*r/2-s*(1-ab)*60-s*t*7;g.drawImage(q.im,X+te,-q.im.height*r/2,q.im.width*r,q.im.height*r)}else{g.fillStyle=q.e.cam;g.fillRect(-20,-H,VW+40,H*2)}
    g.fillStyle='#ffffff66';for(let i=0;i<8;i++){const L_=60+i*41%120,X=((i*197-t*1500*s)%(VW+300)+VW+300)%(VW+300)-150,y=(i%2?1:-1)*H*(.27+(i*31%20)/100);g.fillRect(X,y,L_,2+i%2)}         // líneas que corren
    {const a=g.createLinearGradient(s>0?VW*.36:VW*.64,0,s>0?VW:0,0);a.addColorStop(0,'#17151100');a.addColorStop(.45,'#17151199');a.addColorStop(1,'#171511cc');g.fillStyle=a;g.fillRect(-20,-H,VW+40,H*2)}
    if(t<.3){g.globalAlpha=1-t/.3;g.fillStyle='#fff';g.fillRect(-20,-H,VW+40,H*2);g.globalAlpha=1}
    g.restore();
    // apodo, letra a letra
    g.save();const x0=VW*(s>0?.95:.05),an=VW*.5,ti=q.p.ap.toUpperCase();g.globalAlpha=1-sa;g.translate(x0-s*0,-H*.02);g.transform(1,-.05*s,-.14,1,0,0);g.textBaseline='alphabetic';g.textAlign='left';g.lineJoin='round';
    let fs=40;g.font=`400 ${fs}px 'Dela Gothic One',Impact,sans-serif`;fs=Math.min(40,fs*an/g.measureText(ti).width);g.font=`400 ${fs}px 'Dela Gothic One',Impact,sans-serif`;const tw=g.measureText(ti).width;let x=s>0?-tw:0;const a=g.createLinearGradient(0,-fs*.8,0,4);a.addColorStop(0,'#fff');a.addColorStop(.55,'#fff');a.addColorStop(1,'#ffc83d');
    [...ti].forEach((l,i)=>{const lw=g.measureText(l).width,k=clamp((t-.2-i*.028)/.16,0,1);if(k>0){const e=quieto?1:1+(1-k)*1.3-Math.sin(k*Math.PI)*.14;g.save();g.globalAlpha*=k;g.translate(x+lw/2,-fs*.3);g.scale(e,e);g.lineWidth=fs*.2;g.strokeStyle='#14100b';g.strokeText(l,-lw/2,fs*.3);g.fillStyle=a;g.translate(0,fs*.3);g.fillText(l,-lw/2,0);g.restore()}x+=lw});
    // la frase, en una cinta blanca que entra después
    const k=clamp((t-.42)/.18,0,1);if(k>0){const e=quieto?1:1-Math.pow(1-k,3);let f=18;g.font=`800 ${f}px 'M PLUS Rounded 1c',sans-serif`;const mx=VW*.6;f=Math.min(18,f*mx/(g.measureText(q.f).width+24));g.font=`800 ${f}px 'M PLUS Rounded 1c',sans-serif`;const w=g.measureText(q.f).width+24,X=(s>0?-w:0)+s*(1-e)*VW*.6,Y=12;
      g.fillStyle='#ffc83d';g.fillRect(X+4*s,Y+4,w,f*1.75);g.fillStyle='#fff';g.fillRect(X,Y,w,f*1.75);g.fillStyle='#14100b';g.fillText(q.f,X+12,Y+f*1.24)}
    g.restore();
    // chispas
    if(!quieto)for(let i=0;i<9;i++){const u=(t*1.1+i*.137)%1,X=VW*((i*.618)%1)+s*u*50,y=(i%2?1:-1)*(H/2+4+u*26),r=(1-u)*4*(1-sa);g.fillStyle=i%3?'#ffe08a':'#ffc83d';g.beginPath();g.moveTo(X,y-r*2);g.lineTo(X+r*.6,y);g.lineTo(X,y+r*2);g.lineTo(X-r*.6,y);g.fill()}}
  g.restore();
}
function marcaPiso(x,y,d){cola('mk',[x,y,d]);fx.marca={x,y,d,t:0}}
function emite(t,i){cola(t,[i]);if(t==='gana'){son_(i===0?'publico':'publico2');if(i===0)confeti()}}
function confeti(){if(S.modo!=='juego')return;if(quieto||pref.ligero)return;for(let i=0;i<46;i++)fx.conf.push({x:rnd(VW),y:rnd(-VH*.4,0),v:rnd(120,260),a:rnd(6),c:['#1f5fd0','#e2263c','#ffd23c','#fff'][i%4],t:0})}
function pelota(){
  const q=P(b.x,b.y,b.z),r=Math.max(7.5,.17*q.k);
  // estela
  if(!b.en)fx.est.push({x:b.x,y:b.y,z:b.z,v:hyp(b.vx,b.vy,b.vz)});else fx.est.length=0;if(fx.est.length>14)fx.est.shift();
  const nE=fx.est.length,le=rep.on&&rep.vel<.6?.3:1;g.lineCap='round';for(let i=1;i<nE;i++){const s=fx.est[i],s0=fx.est[i-1];if(s.v<(b.flo?6:12))continue;const a=P(s0.x,s0.y,s0.z),c=P(s.x,s.y,s.z),f=i/nE,d=clamp((s.v-12)/14,0,1);
    g.globalAlpha=f*(.3+.45*d)*le;g.strokeStyle=b.flo?'#8fe3ff':d>.75?'#ff5a1f':d>.4?'#ffb52e':'#fff';g.lineWidth=r*(.5+1.3*f)*(.45+.55*le);g.beginPath();g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke();if(d>.4){g.strokeStyle='#fff6d0';g.lineWidth*=.42;g.stroke()}}
  g.globalAlpha=1;
  if(en3()){const n=b.en?null:rep.on?rep.toq.reduce((m,o)=>o.t<=S.t&&(!m||o.t>m.t)?o:m,null):ra.ult&&ra.ult.p&&ra.ult.p.to,h=n?S.t-n.t:9;R3.pelota(b,S.dt3||0,n&&n.u&&h>=0&&h<.12?{u:n.u,f:aprieta(h,n.p)}:null,rep.on?.86:1);return}
  g.save();g.translate(q.x,q.y);const v=hyp(b.vx,b.vz,b.vy);if(v>14){const a=P(b.x+b.vx*.02,b.y+b.vy*.02,b.z+b.vz*.02),an=Math.atan2(a.y-q.y,a.x-q.x);g.rotate(an);g.scale(1+Math.min(.35,(v-14)*.03),1-Math.min(.15,(v-14)*.015));g.rotate(-an)}
  g.rotate(b.rot);g.beginPath();g.arc(0,0,r,0,7);g.fillStyle='#ffd23c';g.fill();g.save();g.clip();g.fillStyle='#1d3f9e';for(const a of[0,2.09,4.19]){g.save();g.rotate(a);g.beginPath();g.moveTo(0,0);g.quadraticCurveTo(r*.7,-r*.2,r*1.1,r*.35);g.lineTo(r*.6,r*1.1);g.quadraticCurveTo(r*.5,r*.4,0,0);g.fill();g.restore()}
  g.restore();g.beginPath();g.arc(0,0,r,0,7);g.lineWidth=Math.max(1,r*.08);g.strokeStyle='#14285f';g.stroke();g.restore();
}
function fueraDeVista(){ // pelota por encima de la pantalla: señala su columna
  const q=P(b.x,b.y,b.z);if(q.y>4)return;const x=clamp(q.x,20,VW-20);g.fillStyle='#ffd23c';g.beginPath();g.moveTo(x,4);g.lineTo(x-11,20);g.lineTo(x+11,20);g.closePath();g.fill();}
function aroPiso(x,y,r,col,w=3){if(en3()){R3.aro(x,y,r,col,w,g.globalAlpha);return}g.beginPath();for(let i=0;i<=28;i++){const a=i/28*6.283,q=P(x+Math.cos(a)*r,y+Math.sin(a)*r,.01);i?g.lineTo(q.x,q.y):g.moveTo(q.x,q.y)}g.strokeStyle='#0003';g.lineWidth=w+1.5;g.stroke();g.strokeStyle=col;g.lineWidth=w;g.stroke()}
function net(){
  const to=S.t-onda.t,a=to>=0&&to<4?onda.a*Math.exp(-to*4)*Math.cos(to*13):0,M=W+.25,PO=W+.75;
  const bx=(y,z)=>a*Math.exp(-((y-onda.y)**2)/1.6)*Math.sin(clamp((z-NB)/(NET-NB),0,1)*2.4+.35);
  const lin=(p,col,w)=>{g.beginPath();p.forEach((q,i)=>{const s=P(...q);i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y)});g.strokeStyle=col;g.lineWidth=w;g.stroke()};
  g.lineCap='butt';const k=P(0,0,2).k;
  for(const y of[PO,-PO]){lin([[0,y,0],[0,y,1.3]],S.arena?'#1f9bb0':'#ff6a1f',k*.26);lin([[0,y,0],[0,y,2.52]],'#e8efe9',k*.11);lin([[-.02,y-.03,1.3],[-.02,y-.03,2.52]],'#9fb3b0',k*.035)}
  for(const z of[NB+.05,NET-.04])lin([[0,-PO,z],[0,PO,z]],TIN,1.5);
  g.beginPath();const va=(q,i)=>{const s=P(...q);i?g.lineTo(s.x,s.y):g.moveTo(s.x,s.y)};
  for(let y=-M;y<=M+.01;y+=.25)[0,.5,1].forEach((t,i)=>{const z=lerp(NB,NET,t);va([bx(y,z),y,z],i)});
  for(let z=NB;z<NET;z+=.2)for(let i=0;i<=8;i++){const y=-M+i*M/4;va([bx(y,z),y,z],i)}
  g.strokeStyle='#1a142077';g.lineWidth=1;g.stroke();
  for(const [z0,z1]of[[NET-.09,NET],[NB,NB+.05]]){const p=[];for(let i=0;i<=16;i++){const y=-M+i*M/8;p.push([bx(y,z1),y,z1])}for(let i=16;i>=0;i--){const y=-M+i*M/8;p.push([bx(y,z0),y,z0])}poli(g,p,ESC[S.fmt].net)}
  for(const y of[-W,W]){lin([[0,y,NB],[0,y,NB+1.8]],'#e2263c',Math.max(2.5,k*.05));g.beginPath();for(let i=1;i<9;i+=2){va([0,y,NB+i*.2],0);va([0,y,NB+i*.2+.2],1)}g.strokeStyle='#fff';g.stroke()}
}
let momB=null;
function etiqueta(x,y,t,bg,co,z=12){g.font=`800 ${z}px 'M PLUS Rounded 1c',sans-serif`;const w=g.measureText(t).width+8;g.fillStyle=bg;g.beginPath();g.roundRect(x-w/2,y-z*.7,w,z*1.4,4);g.fill();g.fillStyle=co;g.textAlign='center';g.textBaseline='middle';g.fillText(t,x,y+.5)}
/* Por dónde va el pase escogido. */
function curvas(){
  const e=plan.e,h=plan.op[plan.eleg];if(!h)return;
  const A={x:plan.x,y:plan.y,z:plan.z},q=destino(e,h,plan.eleg,A),B={x:e.s*q.lx,y:-e.s*q.ly,z:q.ch},a=Math.sqrt(Math.max(.05,q.ap-A.z)),c=Math.sqrt(Math.max(.05,q.ap-B.z));
  g.lineCap='round';g.setLineDash([3,9]);g.beginPath();
  for(let i=0;i<=20;i++){const t=i/20,u=t*(a+c)-a,p=P(lerp(A.x,B.x,t),lerp(A.y,B.y,t),q.ap-u*u);i?g.lineTo(p.x,p.y):g.moveTo(p.x,p.y)}
  g.lineWidth=4;g.strokeStyle='#ffd400';g.stroke();g.setLineDash([]);
}
/* tres.js pinta el mundo en 3D debajo y aquí quedan guías y letreros. Si no carga o el teléfono no puede, todo sigue en 2D (?2d lo fuerza). */
let R3=null;const quiere3=!/[?&]2d\b/.test(location.search);
const en3=()=>R3&&R3.vivo;
/* Dónde va a caer la pelota: una cruz pequeña en el piso. Se calcula aquí mismo, así sale igual en todos los teléfonos. */
const cd={x:0,y:0,fin:0,k:-9,g:-1};
/* Al soltar, la aguja se queda clavada casi un segundo donde cayó: en el verde brilla y suena. */
const me_={k:'',cla:0,ca:false};
function medidor(saco){
  const F=$('fz'),n=performance.now(),mi=ra.saq===ctl,c=ra.carga;
  if(saco&&c)me_.ca=true;else if(me_.ca){me_.ca=false;if(mi&&ra.fase!=='saque'&&ra.fase!=='pre'){const k=KS[ra.tipo]&&S.red!=='cli'?KS[ra.tipo]:ra.kz||'a';me_.cla=n+950;me_.f=ra.fz;me_.kk=k;const z=zonaS(ra.fz,k);F.dataset.cla=z;son_(['zrojo','zama','zverde'][z]);if(z&&navigator.vibrate)try{navigator.vibrate(z>1?[18,30,40]:12)}catch{}}}
  const cl=n<me_.cla&&S.modo==='juego'&&!c;if(!cl&&F.dataset.cla)delete F.dataset.cla;
  const ya=saco||cl||ra.fase==='pre'&&mi&&!enEj();F.hidden=!ya;F.style.opacity=saco||cl?1:.45;if(!ya)return;
  const k=cl?me_.kk:c?c.k||'a':me_.k||'a',f=cl?me_.f:c?c.f:0;
  if(k!==me_.k){me_.k=k;const[v,a]=ZS[k],p=t=>{const q=Math.PI*(1-t);return(100+Math.cos(q)*78).toFixed(1)+' '+(100-Math.sin(q)*78).toFixed(1)},T=[0,.5-a,.5-v,.5+v,.5+a,1];F.querySelectorAll('g path[class]').forEach((e,i)=>e.setAttribute('d',`M${p(T[i]+(i?.004:0))}A78 78 0 0 1 ${p(T[i+1]-(i<4?.004:0))}`))}
  $('fzA').setAttribute('transform',`rotate(${(f*180).toFixed(1)} 100 100)`);const z=c||cl?String(zonaS(f,k)):'';if(F.dataset.z!==z)F.dataset.z=z}
function caida(){
  if(ra.fase!=='juego'||b.en||tut&&tut.f!=='haz')return;
  if(S.t-cd.k>.08||S.t<cd.k||cd.g!==ra.golpes){cd.g=ra.golpes;cd.k=S.t;const q=predecir(b).cae;cd.x=q.x;cd.y=q.y;cd.fin=S.t+q.t}
  if(b.flo||cd.fin-S.t<.03||Math.abs(cd.x)>L+6||Math.abs(cd.y)>W+5)return;
  const r=.15,q=[[-r,-r],[r,r],[-r,r],[r,-r]].map(([x,y])=>P(cd.x+x,cd.y+y,.02));g.lineCap='round';
  for(const[c,w]of[['#1a142066',4],[Math.abs(cd.x)>L+R||Math.abs(cd.y)>W+R?'#ff8a94':'#ffffffe0',2]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.moveTo(q[0].x,q[0].y);g.lineTo(q[1].x,q[1].y);g.moveTo(q[2].x,q[2].y);g.lineTo(q[3].x,q[3].y);g.stroke()}}
/* Repetición en cámara lenta. Mientras juegas se guardan los últimos segundos de lo que se ve; tras un puntazo se vuelve a dibujar despacio y de cerca.
   La simulación espera. Solo jugando contra bots: en línea nadie puede parar el partido de los demás. */
const rep={on:false,buf:[],toq:[],est:'',vel:1,ap:0,nE:0,k:-1,ult:-9,t:0,fin:0,cx:0,cy:0,z:1,u:0,voz:[],to:null,n:0,vis:{}},RC=['x','y','z','vx','vy','vz','fase','cara','pose','pt','aire','caido','mano','man'];
function repGraba(ya){
  if(!ya)rumbo();  if(S.modo!=='juego'||S.red||tut||ent||pref.rep===0||pausa)return;const B=rep.buf,l=B[B.length-1];if(l&&S.t<l.t)B.length=0;else if(l&&!ya&&S.t-l.t<.012)return;
  B.push({t:S.t,b:[b.x,b.y,b.z,b.vx,b.vy,b.vz,b.rot],en:b.en,o:{...onda},p:S.eq.map(e=>e.j.map(p=>RC.map(k=>p[k])))});while(B.length&&S.t-B[0].t>5)B.shift()}
/* Tomas de la repetición. La jugada pasa una sola vez y la cámara corta en el momento: justo antes del golpe y, si la pelota vuela un rato, otra vez en el aire.
   Cada toma dice dónde se pone la cámara: w es el lado de quien ganó el punto. Solo en 3D: en 2D se repite desde tu lado. */
const TOM={
 atras:{f:.95,c:(w,y)=>[w*(L+2.4),y*.35,3]},
 frente:{f:.95,c:(w,y)=>[-w*(L+2.6),y*.35,3.1]},
 derecha:{f:.95,c:(w,y)=>[w*1.6,W+(S.fmt==='tres'?3.4:7),S.fmt==='tres'?4.2:4.6]},
 izquierda:{f:.95,c:(w,y)=>[w*1.6,-W-(S.fmt==='tres'?3.4:7),S.fmt==='tres'?4.2:4.6]},
 net:{f:.74,c:(w,y)=>[w*-1.7,(y>0?-1:1)*(W+.2),3.6]},
 alta:{f:.9,c:(w,y)=>[w*4.6,y*.5,8.4]},
 bajo:{f:.95,c:(w,y)=>[w*-2.6,(y>0?-1:1)*(W+(S.fmt==='tres'?3.2:4.5)),1.7]},
 antena:{f:.9,c:(w,y)=>[w*-6.2,y*.55,2.7]},
 piso:{f:.8,c:(w,y)=>[-w*4.6,y>0?y-2.6:y+2.6,.75]}},
 TOMS=[['atras','derecha','frente'],['frente','derecha','alta'],['izquierda','frente','atras'],['alta','net','derecha'],['atras','frente','izquierda'],['derecha','net','alta'],['piso','izquierda','frente'],['frente','net','atras']];
function camA(C,T,F){const n=v=>{const l=hyp(...v)||1;return v.map(q=>q/l)},f=n([T[0]-C[0],T[1]-C[1],T[2]-C[2]]),r=n([f[1],-f[0],0]),u=[r[1]*f[2],-r[0]*f[2],r[0]*f[1]-r[1]*f[0]];return{C,f,r,u,F,cx:VW/2,cy:VH*.47,ver:true,ret:cam.ret}}
function repToma(){const h=rep.h,f=rep.buf.find(f=>f.t>=h.tg)||rep.buf[rep.buf.length-1];rep.C=null;rep.foco=0;rep.y=rep.est==='raro'?ra.bp[1]:f.p[h.s<0?0:1][h.i][1];rep.t0=rep.t}      // la cámara se coloca según dónde le pegó
function repToca(){            // ¿este punto merece repetirse?
  if(rep.on||S.modo!=='juego'||S.red||tut||ent||pref.rep===0||ra.fase!=='muerta'||S.fin||rep.buf.length<20)return;
  const n=S.hist.length,d=S.t-ra.tf;if(rep.k===n||d<(ra.finSet?1.7:1.62))return;rep.k=n;
  const of=ra.blq&&ra.blq.e===ra.gana?ra.blq:ra.ofe,bon=of&&of.e===ra.gana&&/remate|bloqueo|Bloqueo|As |Finta/.test(ra.txt);
  const ry=ra.raro&&ra.ult&&ra.ult.p&&((rep.vis[ra.txt]||0)<2||n-rep.ult>=3)&&ra.ult.p.to&&S.t-ra.ult.p.tg<4.5;if(ry){rep.vis[ra.txt]=(rep.vis[ra.txt]||0)+1;repRaro(n);return}
  if(!bon||!(ra.finSet||n-rep.ult>=4&&(ra.golpes>=8||of.tipo==='bloqueo'||of.p.u)))return;
  rep.ult=n;rep.t=Math.max(rep.buf[0].t,ra.tf-1.35);rep.ini=rep.t;rep.fin=ra.tf+.5;rep.tf=ra.tf;rep.mk=fx.marca;rep.on=true;rep.z=1;rep.w=ra.gana?ra.gana.s:-1;rep.h=of.p;if(!rep.voz.some(v=>v.p===of.p&&v.t>ra.tf-1.3))rep.voz.push({t:of.p.tg,p:of.p,s:unoDe(of.tipo==='bloqueo'?GRB:GRR)});rep.n=0;{const r=of.p.to,tp=of.tipo;if(!r||r.t!==of.p.tg)rep.toq.push({p:of.p,tipo:tp,t:of.p.tg,b:[b.x,b.y,b.z],q:[of.p.x,of.p.y,of.p.z],cara:of.p.cara,u:null,x:1})}
  // dos maneras de repetir: 'golpe' va lento hasta que la mano toca la pelota y ahí ¡pum!, sale a velocidad normal; 'lenta' es toda en cámara lenta
  rep.est=of.tipo==='finta'?'lenta':rep.nE++%3===2?'lenta':'golpe';rep.hu=rep.est==='golpe'?.15:.2;rep.hq=0;rep.pum=false;rep.ap=0;rep.tipo=of.tipo;fx.part.length=fx.est.length=0;of.e.j.concat(otro(of.e).j).forEach(p=>{p.J=null;p.JV=null});
  rep.t=rep.ini=Math.max(rep.buf[0].t,of.p.tg-(rep.est==='golpe'?1.15:1.05));
  {const c=of.p.tg-.45,q=of.p.tg+(rep.est==='golpe'?.34:.24);rep.cor=[c];if(rep.fin-q>.34)rep.cor.push(q)}      // nunca corta cerca del golpe
  rep.to=en3()?TOMS[rep.vez=((rep.vez??Math.floor(Math.random()*8))+1+Math.floor(Math.random()*3))%8]:[''];if(ra.tf-of.p.tg>1.2&&rep.to[2])rep.to=[rep.to[0],rep.to[1]==='alta'?'net':rep.to[1],'alta'];repToma();rep.u=performance.now();rep.foco=0;document.body.classList.add('repe');son_('susto',.5)}
function repRaro(n){            // la falta otra vez, despacio, con la imagen parada donde pasó
  const u=ra.ult,t=ra.txt;rep.ult=n;rep.est='raro';rep.tipo=u.tipo;rep.h=u.p;rep.w=ra.gana.s;rep.tf=ra.tf;rep.fin=ra.tf+.3;rep.t=rep.ini=Math.max(rep.buf[0].t,u.p.tg-.75,ra.tf-2.1);rep.on=true;rep.z=1;rep.n=0;rep.hu=.25;rep.hq=0;rep.ht=0;rep.ap=0;rep.mk=fx.marca;const ro=t==='¡Bloqueo y fuera!';if(ro){rep.tf=1e9;rep.hu=1.5;rep.fin=Math.min(ra.tf+.3,u.p.tg+1.5)}      // aquí lo que cuenta es el roce con las manos
  fx.part.length=fx.est.length=0;S.eq.forEach(e=>e.j.forEach(p=>{p.J=null;p.JV=null}));const c=ro?u.p.tg+.35:ra.tf-.5;rep.cor=c>u.p.tg+.3?[c]:[];
  rep.to=!en3()?['']:t==='Por debajo de la net'?['bajo']:t==='¡Bloqueo y fuera!'?['net','alta']:['antena'];repToma();rep.u=performance.now();rep.foco=0;document.body.classList.add('repe');son_('susto',.5)}
function repPum(){            // soltó la pelota
  son_(rep.tipo==='bloqueo'?'bloqueo':'remate',rep.est==='golpe'?1:.55);if(rep.est!=='golpe'||quieto||pref.ligero)return;fx.lin=1;fx.sac=8;if(navigator.vibrate)try{navigator.vibrate(28)}catch{}
  for(let i=0;i<14;i++)fx.part.push({x:b.x,y:b.y,z:b.z,a:rnd(6.28),v:rnd(90,230),t:0,d:rnd(.22,.45)})}
function repCorta(){if(!rep.on)return;rep.on=false;if(rep.mk)fx.marca=rep.mk;S.eq.forEach(e=>e.j.forEach(p=>{p.J=null;p.JV=null}));document.body.classList.remove('repe')}
function repDibuja(dt){
  const dr=dt,rr=rep.est==='raro';{const h=rep.t-rep.h.tg,df=rep.t-rep.tf,du=rep.est==='golpe',s=sua(-.5,-.14,h);let v=rr?h<0?lerp(.7,.4,s):df<0?lerp(clamp((rep.tf-rep.h.tg)/1.7,.4,1),.16,sua(-.3,-.06,df)):.35:du?h>=0?Math.max(lerp(1,.5,sua(.16,.42,h)),Math.min(1,(rep.fin-rep.h.tg)/2.6)):lerp(.75,.16,s):h<0?lerp(.6,.2,s):h<.07?.2:Math.max(.3,Math.min(1,(rep.fin-rep.h.tg)/2.9));if(!rr&&df>0)v=Math.min(v,.4);      // si la pelota tarda en caer, no se hace eterno
    if(h<0&&h+dt*v>=0){rep.t=rep.h.tg;v=0}else if(h===0&&rep.hq<1){rep.hq=Math.min(1,rep.hq+dt/rep.hu);v=0;if(rep.hq===1)repPum()}
    if(rr&&v&&df<0&&df+dt*v>=0){rep.t=rep.tf;v=0}else if(rr&&df===0&&rep.ht<1){rep.ht=Math.min(1,rep.ht+dt/1.5);v=0}      // parada en la falta
    if(rep.mk)fx.marca=rep.t>=ra.tf?rep.mk:null;if(rep.mk&&rep.t<ra.tf)rep.mk.t=.05;
    rep.vel=v;rep.t+=dt*v;rep.ap=h===0||rep.t===rep.h.tg?sua(0,.7,rep.hq):0;dt*=v}      // en el toque la imagen se aguanta mientras la mano hunde la pelota
  if(rep.n<rep.to.length-1&&rep.t>=rep.cor[rep.n]){rep.n++;repToma()}if(rep.t>=rep.fin||rep.buf.length<2){repCorta();return dibuja(dt)}
  const B=rep.buf;let i=1;while(i<B.length-1&&B[i].t<rep.t)i++;const q=B[i],a=B[i-1],k=clamp((rep.t-a.t)/(q.t-a.t||1),0,1),js=S.eq.map(e=>e.j);
  const v={t:S.t,b:{...b},o:{...onda},cam,f:ra.fase,tx:fx.txt,co:fx.conf,p:js.map(j=>j.map(p=>RC.map(c=>p[c])))};
  S.t=rep.t;Object.assign(onda,q.o);['x','y','z','vx','vy','vz','rot'].forEach((c,n)=>b[c]=lerp(a.b[n],q.b[n],k));b.en=q.en;ra.fase='juego';fx.conf=[];
  for(const o of rep.toq)if(o.b2&&o.tipo==='bloqueo'&&rep.t>o.t&&rep.t<o.t+.16){const w=(1-sua(0,.16,rep.t-o.t))*(a.t<=o.t?k:1);b.x+=(o.b[0]-o.b2[0])*w;b.y+=(o.b[1]-o.b2[1])*w;b.z+=(o.b[2]-o.b2[2])*w}      // sale de las manos, no de un poco más allá

  fx.txt=rep.voz.filter(v=>rep.t>=v.t+.12&&rep.t<v.t+.74).slice(-1).map(v=>({p:v.p,s:v.s,gr:1,rep:1,d:9,t:rep.t-v.t-.12}));      // lo que gritaron, en su momento
  js.forEach((j,e)=>j.forEach((p,n)=>RC.forEach((c,m)=>{const x=a.p[e][n][m],y=q.p[e][n][m];p[c]=m<7?lerp(x,y,k):y})));
  const to=TOM[rep.to[rep.n]];
  if(to){      // apunta entre quien hizo la jugada y la pelota, y abre lo justo para que quepan los dos
    const h=rep.h,A=[h.x,h.y,1.05+h.z*.8],B=[b.x,b.y,b.z],q=clamp((rep.t-h.tg)*3,0,1),T=A.map((v,i)=>lerp(v,B[i],.4+.2*q)),m=rep.C?1-Math.exp(-dr*(rep.est==='golpe'&&rep.t>h.tg?13:7)):1,ce=rr&&rep.tipo!=='bloqueo'?0:sua(-.42,-.12,rep.t-h.tg)*(1-sua(.03,.3,rep.t-h.tg));if(rr&&(rep.n||rep.to.length<2)){const w=rep.n?1:sua(-.9,-.2,rep.t-rep.tf),N=rep.n?B:[0,ra.bp[1],1.9];T.forEach((v,i)=>T[i]=lerp(v,lerp(B[i],N[i],.35),w))}if(ce)T[2]=lerp(T[2],h.z+(rep.tipo==='bloqueo'?2.5:2.2),ce*.75);
    rep.C??=[...T];T.forEach((v,i)=>rep.C[i]+=(v-rep.C[i])*m);const C=to.c(rep.w,rep.y);cam=camA(C,rep.C,1);{const f=cam.f,d=v3.p(v3.m(B,C,-1),f);if(d<4){const q=Math.min(9,4-d);C[0]-=f[0]*q;C[1]-=f[1]*q;C[2]=Math.max(.7,C[2]-f[2]*q);cam=camA(C,rep.C,1)}}      // la pelota nunca queda detrás de la cámara
    let an=.01,al=.01;for(const v of rr&&(rep.n||rep.t>rep.tf-.4)?[B,[B[0],B[1],B[2]+1.6],rep.n?[Math.sign(B[0])*Math.min(L,Math.abs(B[0])),clamp(B[1],-W,W),0]:[0,ra.bp[1],NET+.9]]:[[h.x,h.y,h.z+ce*1.35],[h.x,h.y,h.z+lerp(2.4,3,ce)],B]){const s=P(...v);an=Math.max(an,Math.abs(s.x-VW/2));al=Math.max(al,Math.abs(s.y-VH*.47))}
    const F=clamp(Math.min(VW*.33/an,VH*.3/al),VH*.5,VH*to.f*lerp(1.25,2.5,ce));rep.F=m===1?F:rep.F+(F-rep.F)*m;cam.F=rep.F*(1+Math.min(.12,(rep.t-rep.t0)*.16))}      // se arrima un poquito mientras dura la toma
  else{rep.z+=(1.5-rep.z)*Math.min(1,dr*3);cam={...cam,F:cam.F*rep.z};const s=P(b.x*.75,b.y*.8,b.z*.5+.6),X=VW/2-s.x,Y=VH*.46-s.y,w=rep.foco?Math.min(1,dr*4):1;rep.foco=1;rep.cx+=(X-rep.cx)*w;rep.cy+=(Y-rep.cy)*w;cam.cx+=rep.cx;cam.cy+=rep.cy;}
  dibuja(dt);
  {const to_=rep.t===rep.h.tg&&rep.tf>1e8;if(rr&&(rep.t>=rep.tf||to_)){const s=P(b.x,b.y,b.z),m=Math.min(1,(to_?rep.hq:rep.ht)*9),r=(en3()?.3:.34)*s.k*(1.5-.5*m)+6,l=Math.sin(performance.now()/110)*2;g.setTransform(DPR,0,0,DPR,0,0);g.globalAlpha=m;for(const[c,w]of[['#1b1813',9],['#ffd23c',5]]){g.strokeStyle=c;g.lineWidth=w;g.beginPath();g.arc(s.x,s.y,r+l,0,7);g.stroke()}g.globalAlpha=1}}      // un aro señala la pelota en la falta
  S.t=v.t;Object.assign(b,v.b);Object.assign(onda,v.o);cam=v.cam;ra.fase=v.f;fx.txt=v.tx;fx.conf=v.co;js.forEach((j,e)=>j.forEach((p,n)=>RC.forEach((c,m)=>p[c]=v.p[e][n][m])))}
addEventListener('pointerdown',()=>{if(rep.on&&performance.now()-rep.u>350)repCorta()},true);
addEventListener('keydown',()=>{if(rep.on&&performance.now()-rep.u>350)repCorta()},true);
function dibuja(dt){
  g.setTransform(DPR,0,0,DPR,0,0);const d3=en3();S.dt3=dt;if(d3){g.clearRect(0,0,VW,VH);R3.empieza(S,L,W)}
  fx.sac*=Math.exp(-dt*9);const sx=rnd(-1,1)*fx.sac,sy=rnd(-1,1)*fx.sac;
  g.translate(sx,sy);if(!d3)pintaVivo();
  const ju=S.modo==='juego'&&!rep.on,mia=ju&&suya(yo)&&ra.fase==='juego',solo=yo.puesto!==null;
  if(fx.marca){const m=fx.marca;m.t+=dt;if(m.t>3)fx.marca=null;else{g.globalAlpha=clamp(3-m.t,0,1);aroPiso(m.x,m.y,.18+Math.min(.25,m.t),m.d?'#ffd23c':'#e2263c');g.globalAlpha=1}}
  // sombras
  const som=(x,y,r,z)=>{const q=P(x,y,0),k=clamp(1-z*.12,.35,1);g.fillStyle=`rgba(40,14,20,${.34*k})`;g.beginPath();g.ellipse(q.x,q.y,r*q.k*k,r*q.k*k*.42,0,0,7);g.fill()};
  const todos=S.eq.flatMap(e=>e.j.map(p=>({e,p})));if(!d3){todos.forEach(({p})=>{if(P(p.x,p.y,0).d>1.6)som(p.x,p.y,p.caido>.2?.6:.36,p.z)});som(b.x,b.y,.17,b.z*.4)}
  // guías
  if(ju&&ctl&&ra.fase!=='muerta')aroPiso(ctl.x,ctl.y,.5,'#ffd23c',3);
  if(mia&&plan.tipo!=='ataque'&&!b.flo){aroPiso(plan.x,plan.y,.42,plan.fuera?'#e2263c':'#fff',3);if(plan.fuera){const q=P(plan.x,plan.y,0);etiqueta(q.x,q.y+16,'¿Fuera?','#e2263c','#fff',14)}}
  if(mia&&solo&&!b.flo&&(plan.tipo!=='ataque'||!ctl.aire)){           // camino hasta donde hay que llegar
    const X=plan.tipo==='ataque'?ctl.ax:plan.x,Y=plan.tipo==='ataque'?ctl.ay:plan.y,d=hyp(X-ctl.x,Y-ctl.y);if(plan.tipo==='ataque')aroPiso(X,Y,.42,'#fff',3);
    if(d>1.1&&d3){for(let i=.7;i<d-.5;i+=.42)R3.aro(lerp(ctl.x,X,i/d),lerp(ctl.y,Y,i/d),.09,'#fff',5,.85)}else if(d>1.1){g.strokeStyle='#fffc';g.lineWidth=3;g.setLineDash([7,7]);g.beginPath();const a=P(lerp(ctl.x,X,.55/d),lerp(ctl.y,Y,.55/d),0),c=P(lerp(X,ctl.x,.45/d),lerp(Y,ctl.y,.45/d),0);g.moveTo(a.x,a.y);g.lineTo(c.x,c.y);g.stroke();g.setLineDash([])}}
  if(ju)caida(dt);
  if(tut&&tut.bl&&tut.f!=='ok'){const q=tut.bl,l=1+Math.sin(performance.now()/160)*.06;aroPiso(q.x,q.y,q.r*l,'#ff6a1f',5);aroPiso(q.x,q.y,q.r*.45*l,'#ffd23c',4)}
  if(ent)pintaDianas();
  if(ju&&solo&&ctl&&!mia&&!tut&&ra.fase==='juego'&&plan&&ctl.gx!==undefined&&!ctl.aire&&hyp(ctl.gx-ctl.x,ctl.gy-ctl.y)>1){g.globalAlpha=.55;aroPiso(ctl.gx,ctl.gy,.34,'#fff',2);g.globalAlpha=1}
  // momento del remate: rojo, amarillo o verde a los pies de quien remata. Solo lo ve su equipo
  const pr=ju&&ra.fase==='juego'&&plan&&plan.tipo==='ataque'&&plan.e===S.eq[yo.eq]&&(plan.p.u||plan.p.nom)?plan.p:null;if(pr){const n=momRem(pr),x=pr.x,y=pr.y;aroPiso(x,y,.6,CZ[n],11);
    momB={x,y,n}}else momB=null;
  if(ju&&ctl&&!momB){const n=performance.now();if(n<me_.cla)aroPiso(ctl.x,ctl.y,.6,CZ[zonaS(me_.f,me_.kk)],11);else if(n<anR.fin)aroPiso(ctl.x,ctl.y,.6,CZ[anR.n],11)}      // recién sacó o remató: el círculo dice cómo le salió
  const apunta=ju&&ctl&&((ra.saq===ctl&&(ra.fase==='saque'||ra.fase==='lanza'))||(mia&&plan.tipo==='ataque'&&(!solo||ctl.aire)));
  if(apunta){const a=.34+Math.sin(performance.now()/130)*.04;aroPiso(mira.x,mira.y,a,'#ffd23c',4);aroPiso(mira.x,mira.y,.08,'#fff',3)}
  // de atrás hacia delante, con la net en medio
  const it=todos.map(({e,p})=>({x:p.x,d:P(p.x,p.y,1).d,f:()=>jugador(e,p,dt)}));it.push({x:b.x,d:P(b.x,b.y,b.z).d-.35,f:pelota});
  it.sort((a,c)=>c.d-a.d);it.filter(o=>o.x>0).forEach(o=>o.f());if(!d3)net();it.filter(o=>o.x<=0).forEach(o=>o.f());if(d3)R3.termina(S,cam,onda,ra,VW,VH,DPR,dt,sx,sy);
  if(!rep.on)fueraDeVista();
  // el puesto se lee solo entre puntos, en letra suelta bajo los pies
  if(ju&&S.n===6&&!enEj()&&(ra.fase==='pre'||ra.fase==='saque'))S.eq[0].zon.forEach(p=>{const q=P(p.x,p.y,0);g.font="800 12px 'M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fffc';g.fillText(p.rol,q.x,q.y+q.k*.2+9)});
  const pico=(p,col,z)=>{if(!p.cz)return;const x=p.cz.x,y=p.cz.y-p.K*.36;if(z>10){g.fillStyle='#0004';g.beginPath();g.moveTo(x-z-2.5,y-z*1.3-2);g.lineTo(x+z+2.5,y-z*1.3-2);g.lineTo(x,y+3.5);g.closePath();g.fill()}g.fillStyle=col;g.beginPath();g.moveTo(x-z,y-z*1.3);g.lineTo(x+z,y-z*1.3);g.lineTo(x,y);g.closePath();g.fill()};
  if(mia&&plan.tipo==='pase'&&!plan.zam){const h=plan.op[plan.eleg];for(const o in plan.op)if(plan.op[o]!==h)pico(plan.op[o],'#fff',11);if(h)pico(h,'#ffd400',16)}   // blancos; el escogido, amarillo
  else if(ju&&ctl)pico(ctl,'#ffd23c',8);
  if(ju&&S.red)S.eq.forEach(e=>e.j.forEach(p=>{if(p.nom&&p!==ctl&&p.cz){g.font="800 12px 'M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#1a1420aa';g.strokeText(p.nom,p.cz.x,p.cz.y-p.K*.3);g.fillStyle='#fff';g.fillText(p.nom,p.cz.x,p.cz.y-p.K*.3)}}));
  if(mia&&plan.tipo==='pase'&&!plan.zam&&plan.p===ctl&&plan.eleg)curvas();
  // aro de tiempo
  if(ju&&ra.fase==='juego'&&plan&&ctl){let ti=null;
    if(mia)ti=plan.tipo==='ataque'?(plan.salto?null:plan.tj):plan.t-.04;
    else if(plan.e.i===1&&plan.tipo==='ataque'&&!ctl.aire&&yo.def!=='rec'&&Math.abs(ctl.x)<2.2)ti=plan.t-tSube(.6)*.72;
    if(ti!==null){const f=ti-S.t;if(f>-.12&&f<.9){const q=P(b.x,b.y,b.z),r=14+Math.max(0,f)*85;g.beginPath();g.arc(q.x,q.y,r,0,7);g.lineWidth=5;g.strokeStyle='#0003';g.stroke();g.lineWidth=3;g.strokeStyle=f<.13?'#ffd23c':'#fff';g.stroke()}}}
  // partículas y rótulos
  fx.part=fx.part.filter(q=>(q.t+=dt)<q.d);g.lineCap='round';fx.part.forEach(q=>{const s=P(q.x,q.y,q.z),d=q.v*q.t+12,k=1-q.t/q.d;g.strokeStyle='#fff';g.lineWidth=4*k;g.beginPath();g.moveTo(s.x+Math.cos(q.a)*d,s.y+Math.sin(q.a)*d);g.lineTo(s.x+Math.cos(q.a)*(d+22*k),s.y+Math.sin(q.a)*(d+22*k));g.stroke()});
  fx.txt=fx.txt.filter(q=>(q.t+=dt)<q.d);fx.txt.forEach(q=>{
    let s=q.p?q.p.cz&&{x:q.p.cz.x+q.p.K*.6,y:q.p.cz.y-q.p.K*.75}:P(q.x,q.y,q.z);if(!s)return;const e=Math.min(1,q.t*9);
    if(q.p){g.textAlign='center';if(q.rep){      // en la repetición sale en un globo de historieta
      const k=Math.min(1,.5+q.t*7),x0=q.p.cz.x,y0=Math.max(150,q.p.cz.y-q.p.K*.3);g.save();g.font="800 21px 'M PLUS Rounded 1c',sans-serif";const a=g.measureText(q.s).width+30,x=clamp(x0+a*.3,a/2+10,VW-a/2-10);g.translate(x,y0-34);g.scale(k,k);g.lineJoin='round';g.beginPath();g.roundRect(-a/2,-21,a,42,20);g.moveTo(x0-x-3,19);g.lineTo(x0-x-6,36);g.lineTo(x0-x+15,19);g.strokeStyle='#1b1813';g.lineWidth=6;g.stroke();g.fillStyle='#fff';g.fill();g.fillStyle='#1b1813';g.textBaseline='middle';g.fillText(q.s,0,1);g.restore();return}
      if(q.gr){const k=1.25-.25*e,x=clamp(s.x,72,VW-72),y=Math.max(70,s.y-14-q.t*10);g.save();g.translate(x,y);g.scale(k,k);g.globalAlpha=clamp((q.d-q.t)*5,0,1);g.font="800 17px 'M PLUS Rounded 1c',sans-serif";g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#1a1420cc';g.strokeText(q.s,0,0);g.fillStyle=q.p.s<0?'#fff':'#ffd9b0';g.fillText(q.s,0,0);g.restore();return}
      g.font="800 13px 'M PLUS Rounded 1c',sans-serif";g.fillStyle='#fff';g.fillText(q.s,clamp(s.x,30,VW-30),s.y-12);return}
    g.save();const ray=q.on&&q.s.length>9,mg=ray?138:q.pie?152:70;if(q.pie)g.translate(clamp(s.x,Math.min(mg,VW/2),Math.max(VW-mg,VW/2)),Math.min(VH-150,s.y+54));else g.translate(clamp(s.x,mg,VW-mg),Math.max(90,s.y-20-q.t*18));if(q.on)g.rotate(-.1);const z=1.5-.5*e;g.scale(z,z);if(ray)g.scale(.68,.68);g.font=q.on?"400 26px 'Dela Gothic One',Impact,sans-serif":"400 20px 'Dela Gothic One',Impact,sans-serif";g.textAlign='center';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#1a142099';g.strokeText(q.s,0,q.on?-20:0);g.fillStyle=ray?'#ffd23c':q.ca||'#ff6a1f';g.fillText(q.s,0,q.on?-20:0);g.restore()});
  // líneas de velocidad
  if(fx.lin>.05){fx.lin*=Math.exp(-dt*5);const q=P(b.x,b.y,b.z),D=hyp(VW,VH);g.fillStyle=`rgba(255,255,255,${fx.lin*.18})`;for(let i=0;i<34;i++){const a=i/34*6.283+rnd(.12),r=D*rnd(.3,.45);g.beginPath();g.moveTo(q.x+Math.cos(a)*r,q.y+Math.sin(a)*r);g.lineTo(q.x+Math.cos(a-.02)*D,q.y+Math.sin(a-.02)*D);g.lineTo(q.x+Math.cos(a+.02)*D,q.y+Math.sin(a+.02)*D);g.fill()}}
  if(!rep.on)pintaLuce(dt);
  fx.conf=fx.conf.filter(q=>(q.y+=q.v*dt)<VH+10);fx.conf.forEach(q=>{q.a+=dt*5;g.save();g.translate(q.x,q.y);g.rotate(q.a);g.fillStyle=q.c;g.fillRect(-5,-3*Math.cos(q.a*2),10,6*Math.cos(q.a*2));g.restore()});
}

/* ---------- Sonido ---------- */
let ac=null,mudo=false,rui=null;const ult_={};
function son(n,v=1){cola('son',[n,+v.toFixed(2)]);son_(n,v)}
function son_(n,v=1){
  if(!ac||mudo||S.modo!=='juego'||ac.state!=='running')return;const t=ac.currentTime;if(t-(ult_[n]??-1)<.07)return;ult_[n]=t;
  const ton=(f0,f1,d,vol,ty='sine')=>{const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+d);a.gain.setValueAtTime(vol*v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d);o.onended=()=>{o.disconnect();a.disconnect()}};
  const rud=(f,q,d,vol,at=.002)=>{const s=ac.createBufferSource(),w=ac.createBiquadFilter(),a=ac.createGain();s.buffer=rui;s.loop=true;w.type='bandpass';w.frequency.value=f;w.Q.value=q;a.gain.setValueAtTime(.001,t);a.gain.linearRampToValueAtTime(vol*v,t+at);a.gain.exponentialRampToValueAtTime(.001,t+d);s.connect(w).connect(a).connect(ac.destination);s.start(t,rnd(1));s.stop(t+d);s.onended=()=>{s.disconnect();w.disconnect();a.disconnect()}};
  if(n==='golpe'){ton(210,90,.12,.4);rud(900,1,.06,.25)}
  if(n==='zverde'){ton(150,48,.22,.8);ton(784,784,.35,.16,'triangle');ton(1175,1175,.5,.16,'triangle');ton(1568,1568,.6,.1)}
  if(n==='zama'){ton(190,90,.12,.45);ton(520,500,.12,.1,'triangle')}
  if(n==='zrojo')ton(140,70,.2,.35,'sawtooth');
  if(n==='pase'){ton(330,220,.08,.2);rud(1800,1,.04,.1)}
  if(n==='remate'){ton(210,42,.26,1);rud(1600,.5,.14,.85);rud(300,.8,.2,.4)}
  if(n==='defensa'){ton(150,70,.16,.7);rud(2100,.8,.07,.35)}
  if(n==='susto')rud(850,.6,1.1,.16,.35);
  if(n==='bloqueo'){ton(140,60,.18,.7);rud(700,.8,.14,.6)}
  if(n==='bote'){ton(120,55,.16,.6)}
  if(n==='net'){rud(500,.7,.22,.35)}
  if(n==='salto'){rud(3200,9,.09,.1)}
  if(n==='pito'){ton(2350,2300,.3,.07,'square');rud(2400,6,.28,.14)}
  if(n==='paso'){if(S.arena)rud(620,.7,.09,.09,.01);else{rud(2300,2.5,.035,.05);ton(150,85,.04,.07)}}
  if(n==='chirrido'&&t-(ult_.ch||-9)>.7){ult_.ch=t;ton(1700,2500,.08,.025,'triangle')}
  if(n==='palma'){rud(1350,.7,.08,.75);rud(420,.9,.06,.4)}
  if(n==='publico'){rud(1000,.5,2.2,.24,.25);rud(2300,.4,1.7,.09,.3);const m=ra&&ra.finSet?26:12;for(let i=0;i<m;i++)setTimeout(()=>{if(ac&&!mudo&&S.modo==='juego')palmada()},150+i*85+Math.random()*70);if(ra&&ra.finSet)for(const[i,f]of[523,659,784,1047].entries())setTimeout(()=>{if(ac&&!mudo&&S.modo==='juego')nota(f,.2)},200+i*120)}
  if(n==='bola'||n==='bola2'){const k=n==='bola'?3:5;for(let i=0;i<k;i++){setTimeout(()=>ac&&rud(150,.8,.16,.5,.01),i*330);setTimeout(()=>ac&&rud(1500,.8,.09,.22,.005),i*330+165)}rud(850,.5,k*.36,.17,.4)}   // bombo, palmas y el público subiendo
  if(n==='publico2'){rud(600,.7,1.3,.13,.2);ton(300,205,.7,.035,'triangle')}
}
function palmada(){const t=ac.currentTime,s=ac.createBufferSource(),w=ac.createBiquadFilter(),a=ac.createGain();s.buffer=rui;w.type='bandpass';w.frequency.value=rnd(1100,2000);w.Q.value=1.1;a.gain.setValueAtTime(rnd(.03,.09),t);a.gain.exponentialRampToValueAtTime(.001,t+.07);s.connect(w).connect(a).connect(ac.destination);s.start(t,rnd(1.8));s.stop(t+.08);s.onended=()=>{s.disconnect();w.disconnect();a.disconnect()}}
function nota(f,d){const t=ac.currentTime,o=ac.createOscillator(),a=ac.createGain();o.type='triangle';o.frequency.value=f;a.gain.setValueAtTime(.12,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d);o.onended=()=>{o.disconnect();a.disconnect()}}
/* Fondo que no para: olas en la playa, gente en la cancha y el estadio. Sube cuando la jugada se alarga. Es un solo ruido con filtro. */
let amb=null,ambT=0;
function fondo(){
  const n=performance.now();if(!ac||n-ambT<200)return;ambT=n;musica();
  const v=S.modo!=='juego'||pausa||S.fin||mudo||document.hidden?0:S.arena?.026*(1+.75*Math.sin(n*.00075)):(S.fmt==='seis'?.03:.017)+Math.min(8,ra&&ra.fase==='juego'?ra.golpes:0)*.0045;
  if(!amb){if(!v)return;const s=ac.createBufferSource(),w=ac.createBiquadFilter(),a=ac.createGain();s.buffer=rui;s.loop=true;w.type='lowpass';w.Q.value=.3;a.gain.value=0;s.connect(w).connect(a).connect(ac.destination);s.start();amb={w,a}}
  amb.a.gain.setTargetAtTime(v,ac.currentTime,v?.35:.08);amb.w.frequency.setTargetAtTime(S.arena?520+240*Math.sin(n*.00075):900,ac.currentTime,.4)}
/* Música del menú: cuatro acordes, bajo, guitarra punteada y un ritmo suave. Se compone sola, sin archivos, y se calla al jugar. */
let mus=null;const ACO=[[43,[59,62,66,69]],[40,[59,62,64,67]],[36,[55,59,64,67]],[38,[57,60,62,66]]],PUN=[0,2,1,3,2,1,3,0],ME={0:78,3:76,6:74,10:71,14:74,16:76,19:74,22:71,26:67,32:71,35:72,38:74,42:76,46:79,48:78,52:74,56:69,60:72};
function musica(){
  const v=!window.enIntro&&S.modo==='demo'&&!mudo&&pref.mus!==0&&!document.hidden&&ac&&ac.state==='running';
  if(!mus){if(!v)return;const o=ac.createGain(),f=ac.createBiquadFilter();f.type='lowpass';f.frequency.value=3400;o.gain.value=0;o.connect(f).connect(ac.destination);mus={o,n:0,t:0,on:false}}
  if(v!==mus.on){mus.on=v;mus.o.gain.cancelScheduledValues(ac.currentTime);mus.o.gain.setTargetAtTime(v?.5:0,ac.currentTime,v?.6:.12);if(v)mus.t=0}
  if(!v)return;const c=ac.currentTime,paso=60/92/4;if(mus.t<c){mus.t=c+.08}
  const toca=(m,t,d,vol,ty)=>{const o=ac.createOscillator(),a=ac.createGain();o.type=ty;o.frequency.value=440*2**((m-69)/12);a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(vol,t+.008);a.gain.exponentialRampToValueAtTime(.0004,t+d);o.connect(a).connect(mus.o);o.start(t);o.stop(t+d+.02);o.onended=()=>{o.disconnect();a.disconnect()}};
  const ruid=(t,f,d,vol)=>{const s=ac.createBufferSource(),w=ac.createBiquadFilter(),a=ac.createGain();s.buffer=rui;w.type='bandpass';w.frequency.value=f;w.Q.value=.8;a.gain.setValueAtTime(vol,t);a.gain.exponentialRampToValueAtTime(.0004,t+d);s.connect(w).connect(a).connect(mus.o);s.start(t,Math.random());s.stop(t+d+.02);s.onended=()=>{s.disconnect();w.disconnect();a.disconnect()}};
  while(mus.t<c+.75){const n=mus.n%64,q=n%16,[ba,ac_]=ACO[n>>4],t=mus.t+(n%2?paso*.16:0),vu=(mus.n/64|0)%4;
    if(q===0||q===6||q===10)toca(ba,t,.5,.34,'sine'),toca(ba+12,t,.3,.07,'triangle');
    if(n%2===0)toca(ac_[PUN[(n>>1)%8]],t,.55,.1,'triangle');
    if(vu&&ME[n])toca(ME[n],t,.7,.085,'sine');
    if(q%8===0)toca(28,t,.13,.5,'sine');if(q%8===4)ruid(t,1500,.12,.16);if(n%2===0)ruid(t,6500,.035,q%4===2?.06:.03);
    mus.n++;mus.t+=paso}}
const txMus=()=>$('musB').lastElementChild.textContent='Música: '+(pref.mus!==0&&!mudo?'sí':'no');
addEventListener('click',()=>{if(!ac||ac.state==='suspended')audio()});
function audio(){if(ac){ac.resume();return}try{ac=new(window.AudioContext||window.webkitAudioContext)();rui=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=rui.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch{ac=null}}

/* ---------- Marcador y ayudas ---------- */
const NOMOP={4:'Punta',3:'Rápida',2:'Opuesto',6:'Zaguero'},NOMOPC={4:'Izquierda',3:'Rápida',2:'Derecha',6:'Zaguero'};
const tac=()=>document.body.classList.contains('tactil');
const PS='¡Punto de set!',PP='¡Punto de partido!';
function aviso(t,s=''){cola('av',[t,s]);$('porq').hidden=true;const a=$('aviso'),q=t===PS||t===PP;a.textContent=t;a.className='';if(q){void a.offsetWidth;a.className='bola';son_(t===PP?'bola2':'bola')}if(s){const k=document.createElement('small');k.textContent=s;a.append(k)}}
function hudMarca(){
  if(S.modo!=='juego')return;const[a,c]=S.eq;$('pA').textContent=a.pts;$('pB').textContent=c.pts;$('sets').textContent=a.sets+' – '+c.sets;$('setN').textContent='Set '+S.set;
  $('nA').textContent=a.nom;$('nB').textContent=c.nom;$('mA').style.setProperty('--e',a.cam);$('mB').style.setProperty('--e',c.cam);
  $('mA').classList.toggle('saca',S.saca===0);$('mB').classList.toggle('saca',S.saca===1);$('mA').classList.toggle('bola',!tut&&aUno(a));$('mB').classList.toggle('bola',!tut&&aUno(c));
  $('rota').hidden=S.n<6||!!ent;if(S.n===6)$('rota').innerHTML=[3,2,1,4,5,0].map((z,i)=>{const p=a.zon[z];return`<span class="${i>2?'z':''}${p===yo.ctl&&yo.puesto!==null?' yo':''}">${p.rol}<br>${p.num}</span>`}).join('');
}
// dibujos de los botones, en una rejilla de 24
const IC={sal:'M12 9a3 3 0 100 6 3 3 0 000-6M6 7l6-5 6 5M8 21l4-4 4 4',rec:'M4 13l8 5 8-5M12 4a3 3 0 100 6 3 3 0 000-6',col:'M12 4a3 3 0 100 6 3 3 0 000-6M5 19l4-6M19 19l-4-6',fin:'M7 4a3 3 0 100 6 3 3 0 000-6M12 8c5 0 6 4 6 10M14 15l4 4 4-4',rem:'M13 5a3 3 0 105 4M11 10l-6 9M5 13v6h6',blo:'M7 20V7M12 20V4M17 20V7M4 12h16',saq:'M12 8a4 4 0 100 8 4 4 0 000-8M12 2v3M4 6l2 2M20 6l-2 2'};
let vistas={},pisA='',vista='def',vistaA='def',vistaT=0;
const bots=new Map();         // dedo → {q: acción que pulsó, k: botón}, para soltar la misma aunque el botón haya cambiado
// Juegos de botones. Cada acción vive siempre en el mismo sitio dentro de su juego: [tecla, texto, dibujo]
const BOT={
 def:{d:['a','Recibir','rec'],b:['b','Colocar','col'],c:['d','Bloquear','blo']},
 atq:{d:['d','Rematar','rem'],b:['b','Finta','fin'],c:['a','Recibir','rec'],a:['c','Saltar','sal']},
 apoyo:{d:['d','Rematar','rem'],b:['b','Colocar','col'],c:['a','Recibir','rec'],a:['c','Saltar','sal']},     // segundo toque marcado para otro: si le caes cerca, la colocas tú
 pase:{d:['d','Rematar','rem'],b:['b','Colocar','col']},      // segundo toque: la colocas o la rematas de sorpresa
 pase2:{d:['d','Pasar','rec'],b:['b','Colocar','col']},     // colocador de atrás en 6x6: no puede rematar delante
 saque:{d:['d','Remate','rem'],b:['c','Flotante','saq'],c:['a','Normal','saq']}};
function tocaVista(){
  if(tut)return TUT[tut.i].v;{const v=ent&&vistaEnt();if(v)return v}
  if(ra.saq===ctl&&(ra.fase==='pre'||ra.fase==='saque'))return'saque';
  if(ra.fase==='muerta')return vista;
  if(ra.fase!=='juego'||!plan)return ra.fase==='juego'&&vista!=='saque'?vista:'def';
  if(conjunto()!=='atq')return'def';
  return suya(yo)&&plan.tipo==='pase'?delantero(plan.e,ctl)||Math.abs(plan.x)>3?'pase':'pase2':plan.tipo==='pase'&&!enEj()?'apoyo':'atq';
}
function pintaBots(){
  const v=tocaVista();
  if(v!==vista&&(!bots.size||v==='saque')){
    vistaA=vista;vista=v;vistaT=performance.now();
    // al llegar tu saque, el dedo que ya estaba puesto pasa a pulsar lo que ahora dice ese botón
    if(v==='saque')for(const[id,o]of[...bots]){suelta(o.q);const B=BOT.saque[o.k];if(B){bots.set(id,{q:B[0],k:o.k});pulsa(B[0])}else bots.delete(id)}
  }
  const O=document.body;if(O.dataset.vista===vista)return;O.dataset.vista=vista;
  for(const q of'abcd'){const n=$('b'+q),v=BOT[vista][q];n.hidden=!v;if(v)n.innerHTML=`<svg viewBox="0 0 24 24"><path d="${IC[v[2]]}"/></svg>${v[1]}`}
}
function hudVivo(){
  let k='';const t=tac(),mio=suya(yo),ju=ra.fase==='juego',saco=ra.fase==='saque'&&ra.saq===ctl,solo=yo.puesto!==null,cerca=ctl&&Math.abs(ctl.x)<2.6;
  if(saco)k='saque';
  else if(ju&&plan){if(mio)k=plan.tipo==='manda'?'recibe':plan.tipo;else if(plan.e.i===1&&(plan.tipo==='ataque'||plan.tipo==='pase')&&(!solo||cerca))k='bloqueo'}
  if(enEj()&&ent.d==='bloquear'&&k!=='bloqueo')k='';
  pintaBots();
  const tq=(a,c)=>t?a:c;
  const PI={
   saque:tq('Apunta con la palanca. Mantén un saque y suelta en el verde','Apunta y mantén: Z normal, C flotante, Espacio remate. Suelta en el verde'),
   recibe:tq('Pulsa Recibir cuando se cierre el aro. Corre tú hasta la cruz, que es donde cae la pelota','Pulsa Z cuando se cierre el aro. Corre tú hasta la cruz, que es donde cae la pelota'),
   pase:tq('Con la palanca pones en amarillo a quién se la pasas, y toca Colocar. O sorprende: Rematar la manda directo al otro lado','Con las flechas pones en amarillo a quién se la pasas, y pulsa X. O sorprende: Espacio remata directo'),
   ataque:tq('Toca Rematar para saltar y vuélvelo a tocar arriba para pegarle. Finta la deja caer','Espacio salta y Espacio otra vez remata. X la deja caer. Apunta con las flechas'),
   bloqueo:tq('Ponte frente al rematador y toca Bloquear cuando salte','Ponte frente al rematador y pulsa Espacio cuando salte')};
  if(k!==pisA){pisA=k;if(k)vistas[k]=(vistas[k]||0)+1;const v=k&&vistas[k]<=2;$('pista').hidden=!v;$('pista').className=k==='pase'?'alta':k==='saque'?'alta saq':'';if(v)$('pista').textContent=PI[k]}
  const ops=mio&&plan.tipo==='pase',O=$('opc'),N6=S.n===6;
  const pl=$('pal'),v=ops&&t&&plan.p===ctl?'col e'+plan.eleg+(plan.op[6]?' z':''):'';if(pl.dataset.v!==v){pl.dataset.v=v;pl.classList.remove('col','e2','e3','e4','e6','z');if(v)pl.classList.add(...v.split(' '));document.body.classList.toggle('coloca',!!v)}
  const hr=S.modo==='juego'&&ra.fase==='juego'&&hayRayo(plan)&&plan.e.i===0&&ctl&&plan.t>S.t,ay=hr&&(plan.p===ctl?plan.e.zon.some(p=>p!==ctl&&p.aire)?'rayoC':'':plan.t-S.t<=RY&&vaRayo(ctl)?'rayoR':'')||(tut&&tut.f==='haz'&&TUT[tut.i].t==='Bloquear'&&!tut.sal&&plan&&plan.tipo==='ataque'&&plan.t-S.t<.42?'blo':'');
  if(document.body.dataset.r!==ay){document.body.dataset.r=ay}
  if(ops&&!t){const m=Object.keys(plan.op).join()+plan.eleg;if(O.dataset.m!==m||O.hidden){O.dataset.m=m;O.hidden=false;O.innerHTML=(N6?['4','3','2','6']:['4','3','2']).map((o,i)=>{const p=plan.op[o];return`<button data-o="${o}" ${p?'':'disabled'} class="${o===plan.eleg?'on':''}">${t?'':(i+1)+'. '}${(N6?NOMOP:NOMOPC)[o]}<small>${p?p.n:'—'}</small></button>`}).join('')}}else if(!O.hidden)O.hidden=true;
  $('rota').style.opacity=ju?.3:1;medidor(saco);
  if(tut)$('pista').hidden=true;else if(enEj());else if(saco&&S.red!=='cli'){const q=Math.ceil(ra.carga?AGU-(S.t-ra.carga.t):8-(S.t-ra.ts));if(q<=3)aviso(String(q));else if(q>7)aviso('')}else if(saco)aviso('');
}

/* ---------- Juego en línea ----------
   Quien crea la sala simula el partido y manda la foto del estado; los demás mandan solo su palanca y sus botones.
   Todo son estados completos, nunca diferencias: si un mensaje se pierde, el siguiente lo arregla. */
const red={t:null,host:false,cod:'',sala:null,yoEn:null,seq:0,ev:[],evV:0,eco:{},idas:0,rtt:.12,qn:0,ped:null,ult:0,env:0,pub:0,ms:{},hay:false,js:null,camb:0};
let miId;try{miId=sessionStorage.getItem('remate-id')}catch{}if(!miId){miId=Math.random().toString(36).slice(2,10);try{sessionStorage.setItem('remate-id',miId)}catch{}}
const corto=(t,n=12)=>String(t??'').replace(/[^\p{L}\p{N} _.-]/gu,'').trim().slice(0,n);
function cola(t,a){if(S.red==='host')red.ev.push([++red.seq,S.t,t,a])}
const num=(v,d=2)=>+(+v).toFixed(d),fin_=v=>typeof v==='number'&&isFinite(v)?v:0;
// Dos medios de transporte con la misma forma: el servidor propio (/sala/…) o la sala en vivo de la página en Claude.
/* El juego también vive en GitHub, que abre en redes donde la dirección del servidor no abre. Desde ahí las salas y las cuentas se piden al servidor de siempre. */
const LEJOS=/\.github\.io$/.test(location.hostname),SRV=LEJOS?'https://remate.ramonabrahamlabrada.workers.dev/':'';
const pideSalas=()=>{const a=new AbortController(),t=setTimeout(()=>a.abort(),9000);return fetch(SRV+'salas',{signal:a.signal}).then(r=>r.ok&&r.json()).catch(()=>null).finally(()=>clearTimeout(t))};
async function medio(){
  if(red.medio)return red.medio;
  if(window.claude&&claude.use){const c=await Promise.race([claude.use('room'),new Promise(r=>setTimeout(r,8000))]).catch(()=>null);return red.medio=c?medioClaude(c):null}
  if(/^https?:$/.test(location.protocol)){const ok=await pideSalas();if(Array.isArray(ok))return red.medio=medioWS()}
  return null;
}
function medioWS(){
  const base=new URL(SRV||'.',location.href);
  return{enlace:true,salas:()=>pideSalas().then(l=>l||[]),
   abre(cod,host,f){
    /* El servidor presenta a los teléfonos y queda de respaldo. En cuanto se puede, cada invitado abre un canal directo (WebRTC)
       con quien creó la sala: sin orden ni reenvíos, porque una foto vieja no sirve. Por el servidor: '#' = señales, '?' y '=' = ping. */
    let w,vivo=true,falla=0,listo,oido=0,abro=0;const gente=new Map(),ya=()=>performance.now();      // en el invitado hay uno solo: 'h'
    const sano=p=>!!p.dc&&p.dc.readyState==='open'&&ya()-p.oi<1500,quien=id=>{let p=gente.get(id);if(!p)gente.set(id,p={id,dc:null,pc:null,oi:-9e9,ms:0,n:0,cola:[]});return p};
    const porWS=(id,m)=>{if(w.readyState===1)w.send(host?'@'+id+'|'+m:m)};
    const mide=(p,t,dir)=>{const d=ya()-t;if(!(d>=0&&d<8000)||(!dir&&sano(p)))return;p.ms=p.ms?p.ms+(d-p.ms)*(d<p.ms?.35:.2):d;if(f.ms)f.ms(p.id,p.ms,dir)};
    const recibe=(p,m,dir)=>{
      if(dir)p.oi=ya();
      if(m[0]==='?'){const q='='+m.slice(1);if(dir){try{p.dc.send(q)}catch{}}else porWS(p.id,q);return}
      if(m[0]==='='){mide(p,+m.slice(1),dir);return}
      if(m[0]==='#'){try{senal(p,JSON.parse(m.slice(1))).catch(()=>{})}catch{}return}
      try{f.llega(p.id,JSON.parse(m))}catch{}};
    const canal=(p,dc)=>{p.dc=dc;dc.onopen=()=>{if(p.dc===dc)p.oi=ya()};dc.onmessage=e=>{if(p.dc===dc)recibe(p,String(e.data),true)}};
    const conecta=(p,n)=>{if(p.pc)p.pc.close();p.n=n;p.cola=[];p.dc=null;const pc=p.pc=new RTCPeerConnection({iceServers:[{urls:['stun:stun.cloudflare.com:3478','stun:stun.l.google.com:19302']}]});
      pc.onicecandidate=e=>{if(e.candidate&&p.pc===pc)porWS(p.id,'#'+JSON.stringify({n,c:e.candidate}))};return pc};
    const llama=async()=>{if(host||!vivo||!window.RTCPeerConnection)return;const p=quien('h');if(sano(p))return;p.tl=ya();p.va=(p.va||0)+1;
      try{const pc=conecta(p,Date.now());canal(p,pc.createDataChannel('j',{ordered:false,maxRetransmits:0}));await pc.setLocalDescription(await pc.createOffer());porWS('h','#'+JSON.stringify({n:p.n,d:pc.localDescription}))}catch{}};
    const senal=async(p,o)=>{if(!window.RTCPeerConnection||!o)return;
      if(o.d&&host){const pc=conecta(p,o.n);pc.ondatachannel=e=>canal(p,e.channel);await pc.setRemoteDescription(o.d);await pc.setLocalDescription(await pc.createAnswer());if(p.pc!==pc)return;porWS(p.id,'#'+JSON.stringify({n:o.n,d:pc.localDescription}))}
      else if(o.n!==p.n||!p.pc)return;else if(o.d)await p.pc.setRemoteDescription(o.d);
      if(o.c){if(p.pc.remoteDescription)p.pc.addIceCandidate(o.c).catch(()=>{});else p.cola.push(o.c)}
      else for(const c of p.cola.splice(0))p.pc.addIceCandidate(c).catch(()=>{})};
    const con=()=>{const u=new URL('sala/'+cod+'?id='+miId+(host?'&host=1':''),base);u.protocol=u.protocol.replace('http','ws');const yo_=w=new WebSocket(u);abro=ya();
     w.onopen=()=>{if(w!==yo_)return;falla=0;listo=true;oido=ya();f.abierto();if(!host&&!sano(quien('h')))llama()};
     w.onmessage=e=>{if(w!==yo_)return;oido=ya();const m=String(e.data);if(m==='pong')return;if(m[0]==='!'){const[c,a,z]=m.slice(1).split('|');if(c==='sale'){const p=gente.get(a);if(p&&!z&&sano(p))return;if(p){if(p.pc)p.pc.close();gente.delete(a)}f.sale(a)}else if(c==='error'){vivo=false;fuera();f.error(a)}return}
       const i=host?m.indexOf('|'):-1;recibe(quien(host?m.slice(0,i):'h'),m.slice(i+1),false)};
     w.onclose=e=>{if(!vivo||w!==yo_)return;if(e.reason==='otra'){vivo=false;fuera();f.error('Abriste esta sala en otra ventana. Sigue jugando allá.');return}w=yo_;if(++falla>12){vivo=false;fuera();f.error(listo?'Se perdió la conexión':'No se pudo conectar');return}setTimeout(()=>vivo&&con(),Math.min(2000,400*falla))}};
    let vez=0;const late_=setInterval(()=>{vez++;
      if(w.readyState===1){if(vez%4===0)w.send('ping');if(ya()-oido>6000){const v=w;con();v.close()}}       // cable muerto sin avisar (pasa al cambiar de wifi a datos): se abre otro
      else if((w.readyState===0||w.readyState===2)&&ya()-Math.max(abro,oido)>6000){const v=w;con();v.close()}
      const m='?'+ya().toFixed(1);
      for(const p of gente.values()){if(p.dc&&p.dc.readyState==='open')try{p.dc.send(m)}catch{}
        if(!host&&!sano(p)&&p.va<4&&ya()-p.tl>7000)llama()}
      if(!host&&(vez%8===0||!sano(quien('h'))))porWS('h',m)},500);          // por el servidor también, para que no lo cierren por inactivo
    const fuera=()=>{clearInterval(late_);for(const p of gente.values())if(p.pc)p.pc.close()};
    con();
    return{directo:id=>{const p=gente.get(id||'h');return!!p&&sano(p)},todos:()=>gente.size>0&&[...gente.values()].every(sano),
     manda(o,imp){           // si el canal va lleno se bota la foto: la próxima trae todo de nuevo
       const m=JSON.stringify(o);let ws=!gente.size;for(const p of gente.values()){if(sano(p)){if(imp||p.dc.bufferedAmount<4000)try{p.dc.send(m)}catch{ws=true}}else ws=true}
       if(ws&&w.readyState===1&&w.bufferedAmount<(imp?30000:1200))w.send(m)},
     publica(o){if(w.readyState===1)w.send('!pub|'+JSON.stringify(o))},cierra(){vivo=false;fuera();try{w.close(4000,'fin')}catch{w.close()}}}}};
}
function medioClaude(c){
  return{enlace:false,async salas(){return c.peers().map(p=>p.presence.sala).filter(Boolean)},
   abre(cod,host,f){let r=null,cerrado=false,hay=false;const ids={};
    c.join('v-'+cod.toLowerCase()).then(x=>{if(cerrado){x.leave();return}r=x;f.abierto();
      if(!host)setTimeout(()=>{if(!hay&&!cerrado)f.error('No encuentro esa sala')},7000);
      r.onPeers(q=>{for(const p of[...q.joined,...q.updated]){const d=p.presence.d;if(p.sameTab||!d||typeof d!=='object')continue;if(host){if(!d.h&&d.id){ids[p.peer]=d.id;f.llega(String(d.id),d)}}else if(d.h){hay=true;f.llega('h',d)}}
        for(const p of q.left){if(host){if(ids[p.peer])f.sale(ids[p.peer])}else if(p.presence.d&&p.presence.d.h)f.error('Se fue quien creó la sala')}},()=>f.error('Se perdió la conexión'))
    }).catch(()=>f.error('No se pudo abrir la sala'));
    return{manda(o){if(r)r.presence({d:o}).catch(()=>{})},publica(o){c.presence({sala:o}).catch(()=>{})},cierra(){cerrado=true;c.presence({sala:null}).catch(()=>{});if(r)r.leave().catch(()=>{})}}}};
}
/* --- quien crea la sala --- */
const LET='ABCDEFGHJKMNPQRSTUVWXYZ';
async function creaSala(cod,en,to,li){
  const m=await medio();if(!m)return diOnl('No llego al servidor. Si estás en Cuba, activa el VPN y prueba otra vez.');
  cierraRed();red.host=true;red.cod=cod||Array.from({length:4},()=>LET[Math.random()*LET.length|0]).join('');
  if(to){usaTor(TGO);if(!tor||tor.fin)nuevoTorneo()}
  if(li){usaLig(LGO);if(!lig)nuevaLiga()}
  red.sala={f:'sala',un:[EQ[0].nom,EQ[0].cam,EQ[0].sho,EQ[0].lib],...(en?{en:{d:en.d,r:en.r}}:{}),...(to?{to:tor}:{}),...(li?{li:lig}:{}),fmt:to?tor.f:li?lig.f:en?en.f:pref.fmt,largo:pref.largo?1:0,as:null,nom:{[miId]:nombre()},pj:{[miId]:miPj()},apa:{[miId]:miAp()}};asientos();
  red.t=m.abre(red.cod,true,{abierto(){publica();mandaSala()},llega:recibeCli,sale:seFue,ms(id,v){red.ms[id]=Math.round(v)},error(e){salaFuera(e)}});ver('sala');pintaSala();
}
function asientos(){const n=FMT[red.sala.fmt].n===6?7:FMT[red.sala.fmt].n,v=red.sala.as?red.sala.as.flat().filter(Boolean):[miId];red.sala.as=[Array(n).fill(0),Array(n).fill(0)];v.forEach(sienta);sientaTodos()}
function sientaTodos(){Object.keys(red.sala.nom).forEach(id=>{if(!donde(id))sienta(id)})}      // quien se quedó sin puesto toma el que se libere
const ladosDe=()=>red.sala.to||red.sala.li?[0]:[0,1];      // en el torneo y en la liga todas las personas van en el mismo equipo
function sienta(id){for(const e of ladosDe())for(let i=0;i<red.sala.as[e].length;i++)if(!red.sala.as[e][i]){red.sala.as[e][i]=id;return true}return false}
function donde(id){for(const e of[0,1]){const i=red.sala.as[e].indexOf(id);if(i>=0)return[e,i]}return null}
function mueveA(id,e,i){const s=red.sala.as;if(!s[e]||s[e][i]!==0||!ladosDe().includes(e))return;const d=donde(id);if(d)s[d[0]][d[1]]=0;s[e][i]=id;mandaSala();pintaSala()}
function libres(){return ladosDe().flatMap(e=>red.sala.as[e]).filter(q=>!q).length}
function publica(){if(red.host&&red.t){red.pub=performance.now();red.t.publica(S.red&&!ent?null:{c:red.cod,fmt:red.sala.fmt,n:(red.sala.en?'*':red.sala.to?'+':red.sala.li?'#':'')+nombre(),l:libres()})}}
const msDe=(s,id)=>{const v=red.host?red.ms[id]:id===miId?red.ms.h:s.ms&&s.ms[id];return v?`, ${Math.max(10,Math.round(v/10)*10)} ms`:''};
function mandaSala(){if(red.host&&red.t&&!S.red)red.t.manda({h:1,...red.sala,ms:red.ms,x:++red.env},true)}
function seFue(id){if(!red.sala)return;delete red.sala.nom[id];delete red.ms[id];const d=donde(id);if(d)red.sala.as[d[0]][d[1]]=0;if(!S.red)sientaTodos();
  const u=us.find(u=>u.id===id);if(u&&S.red){us=us.filter(q=>q!==u);const p=S.eq[u.eq].j[u.puesto];p.du=null;p.nom='';vistePj(p,'');control();aviso('',(u.nom||'Alguien')+' salió: sigue un bot')}
  mandaSala();pintaSala()}
function recibeCli(id,m){
  id=corto(id,12);if(!id||!red.sala)return;const nue=!(id in red.sala.nom);red.sala.nom[id]=corto(m.n)||'Invitado';red.sala.pj[id]=clamp(fin_(m.pj)|0,0,3);(red.sala.apa||={})[id]='';
  if(nue){if(!donde(id))sienta(id);if(S.red)entra(id);else mandaSala();pintaSala()}
  if(!S.red){if(Array.isArray(m.q)&&m.q[2]!==red.eco['q'+id]){red.eco['q'+id]=m.q[2];mueveA(id,m.q[0]?1:0,m.q[1]|0)}return}
  const u=us.find(u=>u.id===id);if(!u||!Array.isArray(m.i))return;
  const s=u.eq?-1:1;u.vis=performance.now();u.rtt=clamp(fin_(m.r)/1000,0,.6);if(m.r>0&&!(red.t.directo&&red.t.directo(id)))red.ms[id]=clamp(fin_(m.r)|0,1,9999);red.eco[id]=fin_(m.pt);let x=clamp(fin_(m.i[0]),-1,1),y=clamp(fin_(m.i[1]),-1,1);const n=hyp(x,y);if(n>1){x/=n;y/=n}u.inp.x=x*s;u.inp.y=y*s;
  ['a','b','c','d'].forEach((k,i)=>{const c=m.c?.[i]|0,on=!!(m.k>>i&1),t=clamp(fin_(m.t?.[i]),S.t-.35,S.t);
    if(u.cnt[k]===undefined){u.cnt[k]=c;return}
    if(c>u.cnt[k]){u.cnt[k]=c;baja(k,u,t)}if(!on&&u.inp[k])sube(k,u)});
  if(m.e&&plan&&plan.p===u.ctl&&plan.tipo==='pase'&&plan.op&&Object.hasOwn(plan.op,m.e))plan.eleg=String(m.e);
}
const apar=q=>q?[q.num,q.fem?1:0,q.est,HPC.indexOf(q.pc),q.piel,CARAS.findIndex(c=>c[0]===q.ca),q.cu|0].join('.'):'';
function leeAp(t){if(typeof t!=='string'||!/^\d{1,2}(\.\d{1,2}){6}$/.test(t))return null;const[n,f,e,c,p,a,u]=t.split('.').map(Number),C=CARAS[a]||CARAS[0];return{num:clamp(n,1,99),fem:f?1:0,est:clamp(e,0,HPEL.length-1),pc:HPC[c]||HPC[0],piel:PIEL[p]||PIEL[0],cab:C[2]!==(f?0:1)?C[0]:'',gr:(CUER[u]||CUER[0])[1]}}
function vistePj(p,t){t=t||'';if((p.apv||'')===t)return;const q=leeAp(t);p.ap0=p.ap0||{num:p.num,fem:p.fem,est:p.est,pc:p.pc,piel:p.piel,cab:p.cab,gr:p.gr};p.apv=t;Object.assign(p,q||p.ap0)}
const miAp=()=>soyYo()?apar(hi):'';
function persona(id,e,i){return{apa:red.sala.apa&&red.sala.apa[id]||'',id,nom:red.sala.nom[id],eq:e,puesto:i,inp:nuevoInp(),mira:{x:6,y:0,s:1},def:null,ctl:null,pide:-9,ayuda:AYUDA,cnt:{},vis:performance.now()}}
function entra(id){const d=donde(id);if(!d)return;const u=persona(id,...d),p=S.eq[d[0]].j[d[1]];us.push(u);p.du=u;p.nom=u.nom;vistePj(p,u.apa);control();aviso('',u.nom+' entró al partido')}
function empiezaRed(){
  const to=red.sala.to;if(to){if(tor.fin){nuevoTorneo(red.sala.fmt);red.sala.to=tor;mandaSala();pintaSala();return}sientaTodos();red.sala.largo=tor.r===3?1:0}
  const li=red.sala.li;if(li){if(lig.fin){otraTemp(red.sala.fmt);red.sala.li=lig;mandaSala();pintaSala();return}sientaTodos();red.sala.largo=0}
  const d=donde(miId);if(!d)return;if(d[0]===1){red.sala.as.reverse();d[0]=0}     // quien crea la sala juega siempre de este lado
  yo.eq=0;yo.puesto=d[1];yo.nom=nombre();yo.apa=miAp();us=[yo];red.sala.as.forEach((q,e)=>q.forEach((id,i)=>{if(id&&id!==miId)us.push(persona(id,e,i))}));
  red.ev=[];audio();S.dif=to&&tor.r===3?2:1;S.largo=red.sala.largo;S.parciales=[];vistas={};pisA='';nuevo(false,{tor:li?{r:nivL(),rv:rivL(),lig:1}:to&&sTor(),fmt:red.sala.fmt,red:'host',ros:red.sala.as.map(q=>{const v=[];q.forEach((id,i)=>{let k=id?red.sala.pj[id]??-1:-1;if(v.includes(k))k=-1;v.push(k)});return v})});us.forEach(u=>{const p=S.eq[u.eq].j[u.puesto];p.nom=u.nom;vistePj(p,u.apa)});if(red.sala.en)abreEnt(red.sala.en.d,red.sala.en.r);publica();entraCancha();if(li)duelo(txLiga(lig));else if(to)dueloTor();if(ent)pintaEnt();
}
function foto(){
  const J=p=>[num(p.x),num(p.y),num(p.z),num(p.vx,1),num(p.vy,1),num(p.vz,1),num(p.cara),POS.indexOf(p.pose),num(S.t-p.pt,1),num(p.caido),p.mano&&S.t<p.mano.h?1:0,p.man?num(p.man):0];
  const ix=p=>p?[p.s<0?0:1,p.i]:null,q=plan;red.ev=red.ev.filter(e=>S.t-e[1]<.7).slice(-24);
  const o={h:1,f:'juego',fmt:S.fmt,lg:S.largo,ro:S.eq.map(e=>e.ros),x:++red.env,t:num(S.t,3),ph:ra.fase,sc:S.saca,sq:ra.saq.i,tq:ra.toq,go:ra.golpes,u:ra.ult?[...ix(ra.ult.p),ra.ult.tipo]:null,
   b:[num(b.x,3),num(b.y,3),num(b.z,3),num(b.vx),num(b.vy),num(b.vz),num(b.wx,1),num(b.wy,1),b.flo,num(b.fa),num(b.t),b.en?ix(b.en):0,num(b.sus||0)],
   p:S.eq.map(e=>e.j.map(J)),z:S.eq.map(e=>e.zon.map(p=>p.i)),m:[S.eq[0].pts,S.eq[1].pts,S.eq[0].sets,S.eq[1].sets,S.set],
   pl:q?[q.tipo,q.e.i,q.p.i,num(q.t,3),num(q.x),num(q.y),num(q.z),num(q.tj||0,3),q.eleg||0,q.op?Object.fromEntries(Object.entries(q.op).map(([k,p])=>[k,p.i])):0,q.salto?1:0,q.fuera?1:0,q.bajo?1:0,num(q.p.ax||0),num(q.p.ay||0),q.rayo?1:0,q.zam?1:0]:0,
   w:Object.fromEntries(us.map(u=>[u.id,[u.eq,u.puesto,u.nom,num(u.mira.x),num(u.mira.y),u.def,red.eco[u.id]||0,num(u.ctl?.gx||0),num(u.ctl?.gy||0),u.apa||'']])),ca:ra.carga?num(ra.carga.f):-1,ck:ra.carga?ra.carga.k:KS[ra.tipo]||'a',fz:num(ra.fz||0),ev:red.ev.map(e=>[e[0],e[2],e[3]])};
  if(S.tor)o.to=[S.tor.r,S.tor.rv,S.tor.te?1:0,S.tor.lig?1:0];if(ent)o.en=fotoEnt();if(S.fin)o.fin=red.fin;return o;
}
/* --- quien entra --- */
async function entraSala(cod){
  cod=corto(cod,4).toUpperCase();if(!/^[A-Z]{4}$/.test(cod))return diOnl('El código son 4 letras, sin números.');
  const m=await medio();if(!m)return diOnl('No llego al servidor. Si estás en Cuba, activa el VPN y prueba otra vez.');
  cierraRed();red.host=false;red.cod=cod;red.sala=null;diOnl('Entrando…');
  red.t=m.abre(cod,false,{abierto(){mandaYo(true)},llega(_,o){if(!red.t||!o||!(o.x>red.ult))return;red.ult=o.x;red.lleg=performance.now();o.f==='sala'?llegaSala(o):llegaFoto(o)},sale(){},ms(_,v){red.hay=true;red.ms.h=Math.round(v);red.rtt=v/1000},error(e){salaFuera(e)}});
}
function llegaSala(o){if(!FMT[o.fmt]||!Array.isArray(o.as))return;o.to=o.to?torDe(o.to):null;o.li=o.li?ligDe(o.li):null;{const a=red.sala&&red.sala.li;if(o.li&&o.li.fin==='campeon'&&a&&!a.fin){pref.ligas=(pref.ligas|0)+1;guarda()}}o.un=Array.isArray(o.un)&&o.un.slice(1,4).filter(c=>/^#[0-9a-f]{6}$/i.test(c)).length===3?[corto(o.un[0])||'Equipo',...o.un.slice(1,4)]:null;red.sala=o;if(S.red){S.red=null;inicio(true)}ver('sala');pintaSala()}
const cta={a:0,b:0,c:0,d:0},tPul=[0,0,0,0];
function mandaYo(ya){
  if(!red.t||red.host)return;const n=performance.now(),k=['a','b','c','d'].reduce((s,q,i)=>s|(inp[q]?1<<i:0),0);
  const o={id:miId,n:nombre(),q:red.ped,pj:miPj(),ap:miAp(),i:[num(inp.x),num(inp.y)],k,c:Object.values(cta),t:tPul,e:red.eleg||0},f=JSON.stringify(o);
  if(f!==red.fir)red.camb=n;const dir=red.t.directo&&red.t.directo();
  if(!ya&&n-red.idas<(dir?30:45)||!ya&&n-red.camb>(dir?200:0)&&f===red.fir&&n-red.idas<(dir?120:400))return;red.fir=f;red.idas=n;o.pt=num(n/1000,3);o.r=Math.round(red.rtt*1000);red.t.manda(o,ya);
}
function llegaFoto(o){
  const w=o.w&&o.w[miId];if(!FMT[o.fmt])return;
  if(S.fin&&!o.fin)S.red=null;S.largo=o.lg?1:0;   // revancha
  if(S.red!=='cli'){ // empieza el partido para quien entró
    const inv=!!(w&&w[0]);red.inv=inv;red.evV=o.ev.length?o.ev[o.ev.length-1][0]:0;yo.eq=0;yo.puesto=w?w[1]:0;us=[yo];audio();vistas={};pisA='';nuevo(false,{tor:Array.isArray(o.to)?{r:clamp(o.to[0]|0,0,3),rv:clamp(o.to[1]|0,1,RIV.length),te:o.to[2]?1:0,...(o.to[3]?{lig:1}:{})}:null,fmt:o.fmt,red:'cli',inv,un:red.sala&&red.sala.un,ros:o.ro&&(inv?[o.ro[1],o.ro[0]]:o.ro)});entraCancha();if(S.tor&&o.t<2){if(!S.tor.lig)dueloTor();else if(red.sala&&red.sala.li&&!red.sala.li.fin)duelo(txLiga(red.sala.li))}S.t=o.t}
  if(o.fmt!==S.fmt)return;
  const v=red.inv,s=v?-1:1,E=i=>S.eq[v?1-i:i],pj=q=>q?E(q[0]).j[q[1]]:null,pi=v?Math.PI:0;
  if(w){const r=performance.now()/1000-fin_(w[6]);if(!red.hay&&w[6]!==red.eco0&&w[6]&&r>0&&r<2){red.rtt+=(r-red.rtt)*.2;red.ms.h=Math.round(red.rtt*1000)}red.eco0=w[6];yo.puesto=w[1];if(!(suya(yo)&&plan.tipo==='ataque'&&ctl.aire)){mira.x=w[3];mira.y=w[4]}yo.def=w[5]}
  // reloj: el del anfitrión, adelantado lo que tarda en llegar
  const T=o.t+Math.min(.22,red.rtt/2)*RITMO;if(Math.abs(T-S.t)>.35)S.t=T;else S.t+=(T-S.t)*.12;
  const fa=ra.fase;S.saca=v?1-o.sc:o.sc;
  S.eq.forEach((e,i)=>{const k=v?1-i:i;e.pts=o.m[k];e.sets=o.m[2+k];e.zon=o.z[k].map(n=>e.j[n]);e.j.forEach((p,n)=>{p.nom='';const q=o.p[k][n];p.n_={x:q[0]*s,y:q[1]*s,z:q[2],vx:q[3]*s,vy:q[4]*s,vz:q[5],t:o.t};p.vx=q[3]*s;p.vy=q[4]*s;p.vz=q[5];p.aire=q[2]>.001;p.caraN=q[6]+pi;const po=POS[q[7]]||'listo';if(po!==p.pose||q[8]<S.t-p.pt-.4){p.pose=po;p.pt=o.t-q[8]}p.caido=q[9];p.man=(q[11]||0)*s;if(q[10]&&!(p.mano&&S.t<p.mano.h))(p.mano={x:o.b[0]*s,y:o.b[1]*s,z:o.b[2],h:S.t+.1},p.to={p,tipo:({pega:'remate',bloquea:'bloqueo',coloca:'pase'})[p.pose]||'recibe',t:S.t,b:[p.mano.x,p.mano.y,p.mano.z],q:[p.n_.x,p.n_.y,p.n_.z],cara:p.caraN,u:v3.n([o.b[3]*s,o.b[4]*s,o.b[5]])})})});
  {const v=new Map();for(const id in o.w){const q=o.w[id],p=E(q[0]).j[q[1]];p.nom=corto(q[2]);v.set(p,q[9])}S.eq.forEach(e=>e.j.forEach(p=>vistePj(p,v.get(p))))}
  if(o.en||ent)tomaEnt(o.en,v);
  const nm=S.set;S.set=o.m[4];ra.fase=o.ph;ra.saq=E(o.sc).j[o.sq]||ra.saq;ra.toq=v?[o.tq[1],o.tq[0]]:o.tq;ra.golpes=o.go;
  ra.ult=o.u?{p:pj(o.u),e:E(o.u[0]),tipo:o.u[2]}:null;if(ra.ult)ra.ult.p.tg=ra.ult.p.tg||0;ra.carga=o.ca>=0?{f:o.ca,k:ZS[o.ck]?o.ck:'a'}:null;ra.kz=ZS[o.ck]?o.ck:'a';ra.fz=fin_(o.fz);if(ra.fase==='saque'&&fa!=='saque')ra.ts=S.t;
  const q=o.pl;plan=null;if(q){const e=E(q[1]);plan={tipo:q[0],e,p:e.j[q[2]],t:q[3],x:q[4]*s,y:q[5]*s,z:q[6],tj:q[7],eleg:q[8]?String(q[8]):null,op:q[9]?Object.fromEntries(Object.entries(q[9]).map(([k,i])=>[k,e.j[i]])):{},salto:!!q[10],fuera:!!q[11],bajo:!!q[12],rayo:!!q[15],zam:!!q[16]};plan.p.ax=q[13]*s;plan.p.ay=q[14]*s;
    if(plan.tipo==='pase'&&red.eleg&&plan.op[red.eleg])plan.eleg=red.eleg}
  if(!plan||plan.tipo!=='pase'){red.eleg=null}if(!plan||plan.tipo!=='ataque')red.pt0=S.t;
  control();if(w&&ctl){ctl.gx=w[7]*s;ctl.gy=w[8]*s}
  // pelota: se adelanta con la misma física hasta el reloj local; el salto se reparte en unos cuadros
  const B=o.b,ax=b.x,ay=b.y,az=b.z,n={x:B[0]*s,y:B[1]*s,z:B[2],vx:B[3]*s,vy:B[4]*s,vz:B[5],wx:B[6]*s,wy:B[7]*s,flo:B[8],fa:B[9],t:B[10],sus:B[12]||0};
  for(let h=clamp(S.t-o.t,0,.3);h>0&&!B[11];h-=H)paso(n,H);Object.assign(b,n);b.en=B[11]?pj(B[11]):null;const dx=ax-b.x,dy=ay-b.y,dz=az-b.z,dd=hyp(dx,dy,dz);red.of=dd<1.6?{x:dx,y:dy,z:dz}:{x:0,y:0,z:0};
  const mk=[S.eq[0].pts,S.eq[1].pts,S.saca,S.set,S.eq[0].zon.map(p=>p.i)].join();if(mk!==red.mk){red.mk=mk;hudMarca()}
  for(const [i,t,a]of o.ev){if(i<=red.evV)continue;red.evV=i;suceso(t,a,s,v)}
  if(o.fin&&!S.fin){S.fin=true;const w=v?1-o.fin[0]:o.fin[0];S.parciales=o.fin[1].map(q=>v?[q[1],q[0]]:q);o.fin[2].forEach((q,i)=>E(i).j.forEach((p,k)=>{[p.est2.r,p.est2.b,p.est2.a]=q[k]}));final(S.eq[w])}
}
function suceso(t,a,s,v){
  if(t==='son')son_(a[0],a[1]);else if(t==='imp')impacto({x:a[0]*s,y:a[1]*s,z:a[2]},a[3]);else if(t==='ono')onoma({x:a[0]*s,y:a[1]*s,z:a[2]},String(a[3]).slice(0,12));
  else if(t==='voz'){const e=S.eq[v?1-a[0]:a[0]];if(e&&e.j[a[1]])voz(e.j[a[1]],String(a[2]).slice(0,18))}
  else if(t==='car'){if(a[1]===miId)cartel(String(a[0]).slice(0,40))}else if(t==='mk')marcaPiso(a[0]*s,a[1]*s,a[2]);
  else if(t==='av')aviso(String(a[0]).slice(0,40),String(a[1]||'').slice(0,40));else if(t==='gana')emite('gana',v?1-a[0]:a[0]);else if(t==='pq')explica(v?1-a[0]:a[0],String(a[1]),a[2]|0);else if(t==='po')polvo({x:a[0]*s,y:a[1]*s,z:a[2]});else if(t==='luce'){const e=S.eq[v?1-a[0]:a[0]];if(e&&e.j[a[1]])luce(e.i,a[1],a[2]|0)}
}
/* Tu propio salto no espera al otro teléfono: arranca aquí y, cuando llega el de verdad, se funden. */
function saltoYa(p,Z,real,dt){
  let j=red.js;const q=plan;
  if(!j&&!real&&!p.aire&&!(p.caido>0)&&q&&q.tipo==='ataque'&&q.p===p&&!q.salto&&red.jt!==q.t.toFixed(1)&&Math.max(inp.pd,inp.pb,inp.pc)>q.t-3&&Math.max(inp.pd,inp.pb,inp.pc)>(red.pt0||0)&&S.t>=q.tj-(inp.pc>inp.pd?.2:.06)&&hyp(p.x-p.ax,p.y-p.ay)<2.2){red.jt=q.t.toFixed(1);j=brinca(p,p.sal,'carga')}
  if(!j)return Z;
  j.h+=dt;const z=j.v*j.h-G/2*j.h*j.h;
  if(real){if(j.of===undefined)j.of=z-Z;j.of*=Math.exp(-dt*9);if(Math.abs(j.of)<.01){red.js=null;return Z}return Math.max(0,Z+j.of)}
  if(j.of!==undefined||z<=0||j.h>.6){red.js=null;return Z}
  p.aire=true;if(p.pose==='listo'||p.pose==='corre')p.pose=j.pose;return z;
}
function brinca(p,h,pose){p.pose=pose;p.pt=S.t;return red.js={v:Math.sqrt(2*G*h),h:0,pose}}
function avanzaCli(dt){       // entre foto y foto: cada quien sigue su inercia y tu jugador obedece al instante
  S.t+=dt;if(b.en){const p=b.en;b.x=p.x+Math.cos(p.cara)*.32;b.y=p.y+Math.sin(p.cara)*.32;b.z=1.12}else{for(let h=dt;h>1e-5;h-=H){const ev=paso(b,Math.min(H,h));if((ev==='net'||ev==='cinta')&&b.golpe>1.2)sacudeRed()}}
  const k=Math.exp(-dt*14);if(red.of){red.of.x*=k;red.of.y*=k;red.of.z*=k}
  S.eq.forEach(e=>e.j.forEach(p=>{const n=p.n_;if(!n)return;const h=clamp(S.t-n.t,0,.22),X=n.x+n.vx*h,Y=n.y+n.vy*h,Z=Math.max(0,n.z>0?n.z+n.vz*h-G/2*h*h:0),d=hyp(X-p.x,Y-p.y),mio=p===ctl&&ra.fase==='juego'&&!p.aire&&!(p.caido>0)&&!(plan&&plan.p===p&&plan.tipo!=='recibe'&&(d<.5||plan.tipo==='pase'&&clavado(p,AYUDA)));
    if(d>3){p.x=X;p.y=Y}else if(mio&&hyp(inp.x,inp.y)>.2){p.x+=inp.x*p.vel*1.08*dt;p.y+=inp.y*p.vel*1.08*dt;if(p.x*e.s<.3)p.x=e.s*.3;const q=Math.min(1,dt*(d>1.3?9:2.5));p.x+=(X-p.x)*q;p.y+=(Y-p.y)*q}
    else{const q=Math.min(1,dt*(mio?7:16));p.x+=(X-p.x)*q;p.y+=(Y-p.y)*q}
    p.z=p===ctl?saltoYa(p,Z,n.z>.001,dt):Z;p.caido=Math.max(0,p.caido-dt);const df=(((p.z>.02&&(p.pose==='carga'||p.pose==='pega')?frenteA(p):p.caraN)-p.cara+Math.PI*5)%(Math.PI*2))-Math.PI;p.cara+=df*Math.min(1,dt*12);daPaso(p,hyp(p.vx,p.vy),dt)}));
  if(plan&&plan.tipo==='ataque'&&plan.p===ctl&&ctl.aire)apuntan(dt);
}
function pintaMs(){           // cada quien ve su retraso con quien lleva el partido; quien lo lleva ve el del más lento
  const m=$('ms'),v=red.t&&S.red?Object.entries(red.ms).filter(([id])=>!red.host||us.some(u=>u.id===id)).sort((a,c)=>c[1]-a[1])[0]:null;m.hidden=!v;if(!v){$('pauR').hidden=true;return}
  const nom=red.host?(red.sala.nom[v[0]]||'')+' ':'',dir=red.t.directo&&red.t.directo(red.host?v[0]:'h');
  m.textContent=red.host?`Tú 0 ms · ${nom}${v[1]} ms`:v[1]+' ms';m.className=v[1]<100?'':v[1]<200?'me':'ma';
  $('pauR').hidden=false;$('pauR').textContent=(dir?'Conexión directa':'Conexión por el servidor')+', '+nom+v[1]+' ms';
}
let msT=0;
function sacudeRed(){onda.y=b.y;onda.z=b.z;onda.a=Math.min(.45,b.golpe*.03)*Math.sign(b.x)*-1;onda.t=S.t}
function pasoRed(){
  const n=performance.now();if(n-msT>500){msT=n;pintaMs()}if(!red.t)return;
  if(red.host){if(n-red.pub>8000)publica();if(S.red){if(n-red.idas>(red.t.todos&&red.t.todos()?31:48)){red.idas=n;red.t.manda(foto())}for(const u of us)if(u!==yo&&n-u.vis>9000){seFue(u.id);break}}else if(n-red.idas>2500){red.idas=n;mandaSala();pintaSala()}}
  else{mandaYo();const f=S.red==='cli'&&n-red.lleg>1800;if(f!==red.corte){red.corte=f;$('espera').hidden=!f}if(n-red.lleg>25000&&red.lleg)salaFuera('Se perdió la conexión con la sala')}
}
addEventListener('pagehide',()=>{if(red.t){const c=red.t;red.t=null;c.cierra();if(S.red||red.sala)salaFuera('Se cerró la página y saliste de la sala')}});   // cerrar la página es irse, no un corte
function cierraRed(){if(red.t)red.t.cierra();Object.assign(red,{t:null,host:false,sala:null,ev:[],eco:{},ult:0,lleg:0,ped:null,corte:false,mk:'',fir:'',eleg:null,rtt:.12,ms:{},hay:false,js:null,camb:0,eco0:0,lad:''});$('espera').hidden=true}
function salaFuera(e){cierraRed();if(S.red||S.modo==='juego')inicio(true);ver('onl');diOnl(e)}

/* ---------- Bucle ---------- */
const RITMO=1.18;let ant=0,acu=0,pausa=false,par=false;
function escala(){            // ritmo de partido; solo se frena un pelín cuando te toca a ti, y nunca en línea
  if(S.modo!=='juego')return 1.1;
  if(ra.fase==='muerta'&&!S.red&&!enEj()&&!tut)return S.t-ra.tf<.4?.5:RITMO;      // al caer la pelota todo se frena un momento: se ve dónde y por qué terminó
  if(S.red||ra.fase!=='juego'||!plan||!suya(yo))return RITMO;
  const f=plan.t-S.t,u=ra.ult.tipo;
  return RITMO*(plan.tipo==='ataque'&&f<.5?.86:plan.tipo==='recibe'&&u==='remate'?.88:1);
}
let nDemo=0;
function cuadro(t){
  requestAnimationFrame(cuadro);let dt=Math.min(S.red?.25:.05,(t-ant)/1000||0);ant=t;if(!cam)return;pasoRed();
  if(cre&&!$('cre').hidden){dibujaCre(dt);return}if(esc&&!$('esc').hidden){dibujaEsc(dt);return}
  if(S.modo==='demo'&&(nDemo>90||(par=!par))){fondo();return}if(S.modo==='demo')nDemo++;      // el menú tapa la cancha: unos cuadros para dejar listo el 3D y luego descansa, así no gasta batería
  if(S.modo==='demo')dt*=2;
  repToca();if(rep.on&&!pausa&&S.modo==='juego'&&ra.fase==='muerta'){fondo();repDibuja(dt);return}else repCorta();
  if(!pausa&&!S.fin){if(S.modo==='juego')late(dt);
    if(S.modo==='juego')leePalanca();
    if(S.red==='cli'){S.esc=RITMO;avanzaCli(dt*RITMO)}
    else{
      S.esc+=(escala()*(tut?.8:(S.dif===0||enEj()&&ent.r===0)&&!S.red?.86:1)-S.esc)*Math.min(1,dt*14);
      if(hielo>0)hielo-=dt;else acu+=dt*S.esc;while(acu>=1/120){acu-=1/120;tick(1/120);if(S.fin)break}
    }
    b.rot+=dt*S.esc*(b.en||b.flo?0:clamp(hyp(b.vx,b.vy)*.9,1,16));
    if(S.modo==='juego'&&!S.fin)hudVivo();
  }else if(pausa)dt=0;
  repGraba();fondo();mueveCam(dt);const o=S.red==='cli'&&!b.en&&red.of;if(o){b.x+=o.x;b.y+=o.y;b.z+=o.z}
  dibuja(dt);if(o){b.x-=o.x;b.y-=o.y;b.z-=o.z}
}

/* ---------- Entrada ---------- */
const tec={},pal={id:null,x:0,y:0};
const KM={ArrowLeft:'l',KeyA:'l',ArrowRight:'r',KeyD:'r',ArrowUp:'u',KeyW:'u',ArrowDown:'d',KeyS:'d'};
function leePalanca(){
  let x=(tec.r?1:0)-(tec.l?1:0)+pal.x,y=(tec.u?1:0)-(tec.d?1:0)-pal.y;const n=hyp(x,y);if(n>1){x/=n;y/=n}if(n<.18)x=y=0;
  inp.x=y;inp.y=-x;
  if(S.red==='cli'&&suya(yo)&&plan.tipo==='pase'&&(enEj()||clavado(ctl,AYUDA))){const o=marca(plan.e,plan,inp.x,inp.y);if(o)plan.eleg=red.eleg=o}
}
const BI={a:0,b:1,c:2,d:3};
const pulsa=k=>{if(pausa||tut&&tut.f==='lee'||S.modo!=='juego'||S.fin)return;if(S.red==='cli'){inp[k]=true;inp['p'+k]=S.t;cta[k]++;tPul[BI[k]]=num(S.t,3);mandaYo(true);if(!red.js&&ctl&&!suya(yo)&&ra.fase==='juego'&&!ctl.aire&&!(ctl.caido>0)&&(k==='d'?plan&&plan.t-S.t<=RY&&plan.t>S.t&&vaRayo(ctl):k==='c'&&conjunto(yo)==='atq'))brinca(ctl,ctl.sal,'carga');
  else if(k==='d'&&!red.js&&puedeBrincar(yo))brinca(ctl,altoBlq(),enNet(S.eq[0],ctl)?'bloquea':'carga')}else baja(k)};
const suelta=k=>{if(S.red==='cli'){if(inp[k]){inp[k]=false;mandaYo(true)}}else sube(k)};
const KB={KeyZ:'a',KeyJ:'a',KeyX:'b',KeyK:'b',KeyC:'c',KeyL:'c',Space:'d'};
const elige=o=>{if(suya(yo)&&plan.tipo==='pase'&&plan.op[o]){marca(plan.e,plan,0,0);sel.o=o;plan.eleg=red.eleg=o}};
const enCampo=()=>S.modo==='juego'&&!S.fin;
addEventListener('keydown',e=>{
  if(e.target.closest&&e.target.closest('.capa'))return;
  if(KM[e.code]){tec[KM[e.code]]=1;e.preventDefault()}
  if(KB[e.code]){e.preventDefault();if(!e.repeat)pulsa(KB[e.code])}
  const n=/^(Digit|Numpad)([1-4])$/.exec(e.code);if(n)elige(['4','3','2','6'][n[2]-1]);
  if((e.code==='Escape'||e.code==='KeyP')&&enCampo())pon($('pau').hidden);
  if(tac()&&KM[e.code]){document.body.classList.remove('tactil');camara()}
});
addEventListener('keyup',e=>{if(KM[e.code])tec[KM[e.code]]=0;if(KB[e.code])suelta(KB[e.code])});
addEventListener('blur',()=>{for(const k in tec)tec[k]=0;inp.a=inp.b=inp.c=inp.d=false});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&enCampo()&&!pausa&&!S.red)pon(true)});
// que ningún gesto del navegador (deslizar, ampliar, recargar) saque del juego
for(const v of['touchmove','gesturestart','gesturechange'])document.addEventListener(v,e=>{if(!e.target.closest?.('.capa')&&e.cancelable)e.preventDefault()},{passive:false});
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'&&!tac()){document.body.classList.add('tactil');camara();ctls()}},true);
for(const k of['a','b','c','d']){const n=$('b'+k);n.addEventListener('pointerdown',e=>{e.preventDefault();try{n.setPointerCapture(e.pointerId)}catch{}
  const B=BOT[!tut&&vista!=='saque'&&performance.now()-vistaT<130&&BOT[vistaA][k]?vistaA:vista][k],q=B&&B[0];if(!q)return;   // recién cambiado: vale lo que el dedo iba a pulsar
  bots.set(e.pointerId,{q,k});pulsa(q)});for(const v of['pointerup','pointercancel','lostpointercapture'])n.addEventListener(v,e=>{const o=bots.get(e.pointerId);if(o){bots.delete(e.pointerId);suelta(o.q)}})}
$('opc').addEventListener('pointerdown',e=>{const q=e.target.closest('button');if(q)elige(q.dataset.o)});
{ // palanca que nace donde pones el dedo; al soltar vuelve a su esquina
  const z=$('palZ'),q=$('pal'),bo=q.querySelector('i');
  const mv=e=>{const c=q.getBoundingClientRect(),m=c.width*.36;let x=(e.clientX-pal.ox)/m,y=(e.clientY-pal.oy)/m;const n=hyp(x,y);if(n>1){x/=n;y/=n}pal.x=x;pal.y=y;bo.style.transform=`translate(${x*m}px,${y*m}px)`};
  z.addEventListener('pointerdown',e=>{e.preventDefault();if(pal.id!==null)return;pal.id=e.pointerId;pal.ox=e.clientX;pal.oy=e.clientY;try{z.setPointerCapture(e.pointerId)}catch{}
    q.style.transform='';const c=q.getBoundingClientRect(),k=c.width/q.offsetWidth||1,b_=36;   // no se pega al borde de la pantalla
    q.style.transform=`translate(${(Math.max(b_,e.clientX)-c.left-c.width/2)/k}px,${(Math.min(innerHeight-b_,e.clientY)-c.top-c.height/2)/k}px)`;q.classList.add('uso');mv(e)});
  z.addEventListener('pointermove',e=>{if(e.pointerId===pal.id)mv(e)});
  for(const v of['pointerup','pointercancel','lostpointercapture'])z.addEventListener(v,e=>{if(e.pointerId!==pal.id)return;pal.id=null;pal.x=pal.y=0;bo.style.transform='';q.style.transform='';q.classList.remove('uso')});
}
addEventListener('contextmenu',e=>e.preventDefault());
let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>{camara();gira()},80)});
// en el teléfono se juega acostado: lo pide una vez y espera
// en el teléfono se juega en vertical (el partido en línea sigue corriendo detrás del aviso)
function gira(){const v=tac()&&enCampo()&&innerWidth>innerHeight;if(v){if(!S.red){sueltaSaque();pausa=true}$('giro').hidden=false}else if(!$('giro').hidden){$('giro').hidden=true;pausa=!S.red&&!($('pau').hidden&&$('entO').hidden)}}

/* ---------- Partida guardada: si la página se cierra, se sigue en el mismo punto ---------- */
const PG='remate6x6-partida2';
/* Un partido a medias por cada cosa: suelto, torneo y liga. Así un amistoso no borra el del torneo. */
const PGS=[PG,'remate-partida-torneo','remate-partida-liga'];
try{const t=localStorage.getItem(PG),q=t&&JSON.parse(t);if(q&&(q.to===1||q.to===2)){localStorage.setItem(PGS[q.to],t);localStorage.removeItem(PG)}}catch{}      // venía de cuando había un solo hueco
const cualP=()=>S.tor?S.tor.lig?2:1:0;
// Cómo queda el partido. Si la jugada ya murió, se guarda como será después: con el saque, el set o el partido ya resueltos. Salir no devuelve el punto.
function marcador(){
  const o={saca:S.saca,saca0:S.saca0,set:S.set,par:(S.parciales||[]).slice(),fin:0,eq:S.eq.map(e=>({pts:e.pts,sets:e.sets,orden:e.orden.slice()}))};if(ra.fase!=='muerta'||!ra.gana)return o;
  const g=ra.gana,G=o.eq[g.i];
  if(!ra.finSet){if(o.saca!==g.i){o.saca=g.i;G.orden.push(G.orden.shift())}return o}
  if(g.sets+1>=(S.largo?2:1)){o.fin=g.i+1;return o}
  G.sets++;o.par.push(o.eq.map(e=>e.pts));o.set++;o.eq.forEach(e=>{e.pts=0;e.orden=e.orden.map((_,k)=>k)});o.saca0=1-o.saca0;o.saca=o.saca0;return o}
// al volver a un partido que ya se había acabado, va directo al resultado
function yaAcabo(n){if(n!==1&&n!==2)return;ra.gana=S.eq[n-1];ra.finSet=true;ra.fase='muerta';ra.tf=S.t-9;ra.txt='';b.en=null;S.eq.forEach(e=>e.zon.forEach(p=>p.mo=null))}
function guardaPartido(){if(S.modo!=='juego'||tut||ent||!S.listo||S.red)return;const m=marcador();if(S.his){hisGuarda(m);return}
  try{localStorage.setItem(PGS[cualP()],JSON.stringify({he:S.he?1:0,to:cualP(),fmt:S.fmt,ros:S.eq.map(e=>e.ros),pu:yo.puesto,dif:S.dif,largo:S.largo,tac:S.eq[1].tac,h:Date.now(),...m,eq:m.eq.map((q,i)=>({...q,est:S.eq[i].j.map(p=>p.est2)}))}))}catch{}}
function leePartido(k){
  if(k===undefined)return PGS.map((_,i)=>leePartido(i)).filter(Boolean).sort((a,c)=>(c.h||0)-(a.h||0))[0]||null;
  try{const g=JSON.parse(localStorage.getItem(PGS[k]));if(!g||!Array.isArray(g.eq)||g.eq.length!==2)return null;g.fmt=g.fmt||'seis';g.to=k;if(g.pu===undefined)g.pu=null;const F=FMT[g.fmt];if(!F)return null;
    const en=(v,z)=>Number.isInteger(v)&&v>=0&&v<=z;      // un guardado dañado no se ofrece
    if(!en(g.saca,1)||!en(g.saca0,1)||!en(g.dif,2)||!(g.pu===null||en(g.pu,6))||!en(g.set,3)||!Array.isArray(g.par)||!g.par.every(Array.isArray)||!g.eq.every(e=>en(e.pts,99)&&en(e.sets,2)&&Array.isArray(e.est)&&Array.isArray(e.orden)&&e.orden.length===F.n&&new Set(e.orden).size===F.n&&e.orden.every(v=>en(v,F.n-1))))return null;
    return g.eq[0].pts+g.eq[1].pts+g.eq[0].sets+g.eq[1].sets>0?g:null}catch{return null}}
function borraPartido(k=cualP()){try{localStorage.removeItem(PGS[k])}catch{}}
function ofrece(){const q=leePartido(),n=$('sigue');n.hidden=!q;if(q)n.textContent=`Continuar ${q.to===2?'liga':q.to?'torneo':q.he?'con '+(hi?hi.n:'tu jugador'):FMT[q.fmt].nom}: ${q.eq[0].pts} – ${q.eq[1].pts}`}

/* ---------- Cierre inesperado: una marca que solo queda si el sistema mata la página jugando ---------- */
const VV='remate6x6-vivo';let vivoT=0,vivoS=0;
function late(dt){vivoS+=dt;if(vivoS-vivoT<2)return;vivoT=vivoS;try{localStorage.setItem(VV,Math.round(vivoS))}catch{}}
function limpio(){try{localStorage.removeItem(VV)}catch{}}
addEventListener('pagehide',limpio);document.addEventListener('visibilitychange',()=>{if(document.hidden)limpio();if(ac)document.hidden?ac.suspend():ac.resume()});
{let q=null;try{q=localStorage.getItem(VV)}catch{}if(q){limpio();pref.ligero=true;const n=$('caida');n.hidden=false;n.textContent=`La última vez el juego se cerró de golpe a los ${q} segundos. Puse los gráficos ligeros; se cambian en Pausa.`}}

/* ---------- Modo historia: tu jugador ----------
   hi = {n nombre, num, fem, est pelo, pc color, piel, h estatura, rol, car}. heroe() lo convierte en un jugador del equipo.
   El puesto manda en 6x6; la característica y la estatura cuentan en todos los modos. */
const HN='remate-historia',HSIT={COL:0,LAT:1,CEN:2,OPU:3,LIB:6},HH=[1.66,2.06],HPC=['#17131a','#5b3a24','#e06b1c','#d8b04a','#8a8f98','#7a1f2b','#2f6fd0','#c23b8a','#b0b0c3'];
const HPEL=['Con volumen','Ondulado','Rizos','De lado','Corto','Con cinta','Hacia atrás','Cola','Suelto','Moño','Rapado','Revuelto'],CUER=[['Delgado',0],['Normal',.45],['Fuerte',1]];
// caras propias: [clave, nombre, 0 chico / 1 chica / 2 los dos]. Las que se vayan creando se añaden aquí y en 3d/modelo.js
const CARAS=MODK.map(k=>[k,MOD[k].n,0]);
const HROL={LAT:['Rematador','Ataca por la punta y también recibe',.86,.8,.62,.76],COL:['Colocador','Arma cada jugada',.62,.72,.9,.72],CEN:['Central','Bloquea y remata rápido por el medio',.86,.62,.55,.62],OPU:['Opuesto','El que más duro pega y saca',.93,.62,.52,.85],LIB:['Líbero','Defiende todo. No remata ni bloquea',.35,.93,.72,.5]};
const HCAR={canon:['Rematador','Tu remate sale más duro'],mano:['Recibidor','Recibes con más control'],muro:['Bloqueador','Tus manos tapan más ancho'],pase:['Colocador','Tus pases salen más precisos'],saque:['Sacador','Tu saque sale más preciso'],salto:['Saltarín','Saltas más alto'],rayo:['Veloz','Corres más rápido']};
for(const o of[FMT,HROL,HCAR])Object.setPrototypeOf(o,null);      // un guardado dañado con «constructor» no cuela
const hiLee=()=>{try{const q=JSON.parse(localStorage.getItem(HN)||'null'),j=q&&q.j;return j?{n:corto(j.n)||'Yo',num:clamp(j.num|0,1,99),fem:0,est:clamp(j.est|0,0,HPEL.length-1),pc:HPC.includes(j.pc)?j.pc:HPC[0],piel:clamp(j.piel|0,0,PIEL.length-1),h:clamp(+j.h||1.84,...HH),rol:HROL[j.rol]?j.rol:'LAT',car:HCAR[j.car]?j.car:'canon',cu:clamp(j.cu|0,0,2),ca:CARAS.some(c=>c[0]===j.ca)?j.ca:'nico'}:null}catch{return null}};
let hi=hiLee(),cre=null;if(!pref.y4){pref.pj=pref.pj===8&&hi?MODK.indexOf(hi.ca):pref.pj===7?7:pref.pj>=0&&pref.pj<4?pref.pj:1;pref.y4=1}      // de cuando se podía elegir entre ocho
const soyYo=()=>false;      // tu personaje propio solo juega en la historia, hasta que haya más modelos. pref.pj: 0 a 3, uno de los cuatro; 7, todo el equipo
function heroe(q=hi){
  if(!q)return null;const[,,a,d,c,s]=HROL[q.rol],m=k=>q.car===k,p=mk(q.rol,q.n,q.num,q.h,q.piel,q.est,q.pc,a+(m('canon')?.03:0),d+(m('mano')?.03:0),c+(m('pase')?.05:0),m('saque')?.98:s);
  return Object.assign(p,mod(q.ca||'nico'),{n:q.n,num:q.num,h:1.86,car:q.car,ap:q.n,fr:['¡Esa era mía!','¡Vamos, equipo!','¡Otra más!']})}
function creJug(){const a=cre.p,b_=cre.sel===8?heroe(cre.q):EQ[0].j[cre.sel===7?1:cre.sel],p={...b_,i:0,s:-1,x:-2,y:0,z:0,vx:0,vy:0,vz:0,fase:0,aire:false,caido:0,esp:0,pose:'listo',pt:-9,man:0,mano:null,cara:Math.PI+cre.gi,J:a?a.J:null,JV:a?a.JV:null,vo:0};cre.p=p}
function abreCre(de='his'){       // de: 'his' viene de la historia; 'ini', del botón de tu jugador
  const yo_=de==='his'||soyYo();cre={de,sel:yo_?8:todoEq()?7:miPj(),q:hi?{...hi}:{n:'',num:10,fem:0,est:11,pc:HPC[1],piel:0,h:1.84,rol:'LAT',car:'canon',cu:0,ca:'nico'},v:de==='his'?'cara':'jug',p:null,gi:-.5,z:0};
  nuevo(true);camara();creJug();ver('cre');pintaCre()}
function dibujaCre(dt){          // solo el personaje, de frente, sobre las opciones
  S.t+=dt;fondo();const al=$('creV').getBoundingClientRect(),ca=cre.v==='cara',pe=cre.v==='pel'||ca,p=cre.p,k=S.n<6?1.3:1.14;cre.z+=((pe?1:0)-cre.z)*Math.min(1,dt*7);
  // gira despacio hacia la derecha; si lo giras con el dedo, sigue desde ahí. Eligiendo la cara, se mece para que siempre se vea
  if(cre.mano)cre.qt=S.t;else if(!(S.t-cre.qt<1.2)){if(ca){const c=Math.round(cre.gi/6.2832)*6.2832+Math.sin(S.t*.8)*.75;cre.gi+=(c-cre.gi)*Math.min(1,dt*2.5)}else cre.gi+=dt*.55}
  p.cara=Math.PI+cre.gi;
  const alto=lerp(HH[1]*k*1.12,.95*k,cre.z),c0=lerp(HH[1]*k*.5,altV(p)/1.85*k*1.63,cre.z),D=7.2,F=Math.min(al.height/alto,al.width/(lerp(.74,ca?.36:.42,cre.z)*k))*D,cz=lerp(1.7,c0+.2,cre.z);
  cam=arma({x:p.x-D,y:0,z:cz,th:Math.atan2(cz-c0,D),cx:al.left+al.width/2,cy:al.top+al.height/2},F,false);
  const c=cam,fu=ra.fase;ra.fase='pre';g.setTransform(DPR,0,0,DPR,0,0);const d3=en3();
  if(d3){g.clearRect(0,0,VW,VH);R3.empieza(S,L,W)}else{const G_=g.createLinearGradient(0,0,0,VH);G_.addColorStop(0,'#2b261f');G_.addColorStop(1,'#181511');g.fillStyle=G_;g.fillRect(0,0,VW,VH)}
  const bo={x:b.x,y:b.y,z:b.z,en:b.en};Object.assign(b,{x:p.x+Math.cos(p.cara)*6,y:Math.sin(p.cara)*6,z:altV(p)/1.85*k*1.72,en:null});aroPiso(p.x,0,.5,'#ffd23c',3);jugador(S.eq[0],p,dt);Object.assign(b,bo);if(d3){R3.pelota({x:p.x+.5,y:-.62,z:.17,vx:0,vy:0,vz:0},0);R3.termina(S,c,onda,ra,VW,VH,DPR,dt,0,0)}ra.fase=fu}
function pintaCre(){
  const q=cre.q,cam_=(k,v)=>{q[k]=v;creJug();pintaCre()},b_=(k,v,t,s)=>{const n=el('button',{onclick(){cam_(k,v)}},...(s?[el('b',{textContent:t}),el('small',{textContent:s})]:[t]));n.setAttribute('aria-pressed',q[k]===v);return n};
  const col=(k,l,f,no)=>el('div',{className:'cols'},...l.map((v,i)=>{const n=b_(k,f?i:v,'');n.style.background=v;n.ariaLabel=no+' '+(i+1);return n})),fi=(t,...h)=>el('div',{className:'cam'},el('h3',{textContent:t}),...h);
  document.querySelectorAll('#creT button').forEach(n=>n.setAttribute('aria-pressed',n.dataset.v===cre.v));let h;const ini=cre.de==='ini';
  document.querySelectorAll('#creT button').forEach(n=>n.hidden=(ini?['jug','uni']:['cara','cue','jue','uni']).indexOf(n.dataset.v)<0);$('creP').hidden=ini;$('creU').hidden=cre.v!=='uni';$('creC').hidden=cre.v==='uni';$('creG').textContent=cre.sel===8?'Guardar':'Listo';
  $('creH').textContent=cre.sel===7?'Todo el equipo':cre.p.ap||'Tu jugador';
  if(cre.v==='jug'){
    const f=(i,t,s_,c)=>{const n=el('button',{className:'pj',onclick(){cre.sel=i;creJug();if(i===8&&!hi)cre.v='cara';pintaCre()}},...(c?[c]:[]),el('span',{},el('b',{textContent:t}),el('small',{textContent:s_})));n.setAttribute('aria-pressed',cre.sel===i);return n};
    h=[...EQ[0].j.slice(0,4).map((p,i)=>f(i,p.n,`Número ${p.num}. `+(pref.fmt==='seis'?NOMROL[p.rol]+'. ':'')+DON[p.car],cara(p,EQ[0]))),...(pref.fmt==='seis'?[f(7,'Todo el equipo','Cambias solo al que le toca la pelota')]:[])]}
  else if(cre.v==='uni'){pintaUni();h=[]}
  else if(cre.v==='cara')h=MODK.map(k=>{const p=mod(k),n=el('button',{className:'pj',onclick(){cam_('ca',k)}},cara(p,EQ[0]),el('span',{},el('b',{textContent:p.n}),el('small',{textContent:`${p.hv.toFixed(2)} m`})));n.setAttribute('aria-pressed',q.ca===k);return n});
  else if(cre.v==='cue'){
    const n=el('input',{id:'creN',maxLength:12,autocomplete:'off',placeholder:'Tu nombre',value:q.n,oninput(){q.n=n.value;creMsg('')}}),u=el('input',{type:'number',inputMode:'numeric',min:1,max:99,value:q.num,oninput(){const v=u.value|0;if(v>0&&v<100){q.num=v;clearTimeout(cre.tn);cre.tn=setTimeout(()=>cre&&creJug(),250)}},onblur(){u.value=q.num}});
    h=[el('div',{className:'jun'},el('label',{textContent:'Nombre'},n),el('label',{textContent:'Número',className:'cor'},u))]}
  else h=[fi('Posición',el('p',{className:'peq',textContent:'Manda en 6x6. En playa y 3x3 todos hacen de todo.'}),el('div',{className:'ejs'},...Object.entries(HROL).map(([k,v])=>b_('rol',k,v[0],v[1])))),fi('Característica',el('div',{className:'ejs'},...Object.entries(HCAR).map(([k,v])=>b_('car',k,v[0],v[1]))))];
  h.forEach(n=>n.querySelectorAll('.ejs button').forEach(b=>b.className='ej'));const C=$('creC'),y=cre.uv===cre.v?C.scrollTop:0;C.replaceChildren(...h);C.scrollTop=y;cre.uv=cre.v}
const creMsg=t=>{$('creM').textContent=t};
function creGuarda(){
  if(!corto(cre.q.n)){cre.v='cue';pintaCre();creMsg('Ponle un nombre a tu jugador');$('creN').focus();return false}
  let o={};try{o=JSON.parse(localStorage.getItem(HN)||'{}')||{}}catch{}try{localStorage.setItem(HN,JSON.stringify({...o,v:1,j:{...cre.q,n:corto(cre.q.n)}}))}catch{}hi=hiLee();return true}
const creSale=()=>{creMsg('');cre.p=null;nDemo=0;nuevo(true);camara();ver('ini');pintaIni();ofrece()};
$('hisB').onclick=()=>{audio();hi?abreHis():abreCre()};$('creX').onclick=()=>{const h=cre.de==='his';creSale();if(h&&hi)abreHis()};document.querySelectorAll('#creT button').forEach(n=>n.onclick=()=>{cre.v=n.dataset.v;if(cre.sel!==8&&!['jug','uni'].includes(cre.v)){cre.sel=8;creJug()}creMsg('');pintaCre()});
$('creG').onclick=()=>{const h=cre.de==='his';if(cre.sel===8){if(!creGuarda())return}else{pref.pj=cre.sel;guarda()}creSale();if(h)abreHis()};document.querySelectorAll('#creP button').forEach(n=>n.onclick=()=>{if(!creGuarda())return;creMsg('');pref.fmt=n.dataset.f;guarda();empieza(null,null,'he')});
{const v=$('creV');let x=0;v.addEventListener('pointerdown',e=>{x=e.clientX;cre.mano=true;try{v.setPointerCapture(e.pointerId)}catch{}});v.addEventListener('pointermove',e=>{if(cre&&cre.mano){cre.gi+=(e.clientX-x)*.012;x=e.clientX}});for(const t of['pointerup','pointercancel'])v.addEventListener(t,()=>{if(cre)cre.mano=false})}

/* ---------- Modo historia: capítulos ----------
   H = {c capítulo, p paso dentro del capítulo, g si ganó la última práctica}: va dentro de HN, así viaja con la cuenta.
   Un paso es 'esc' (escena con diálogos), 'pra' (lecciones del tutorial con gente de la historia) o 'par' (partido).
   En los textos: {n} nombre, {num} número, {chico|chica} según el jugador. */
const HP='remate-historia-partido';

const hLee=()=>{let q=null;try{q=JSON.parse(localStorage.getItem(HN)||'{}').h}catch{}return{c:clamp(q?.c|0,0,CAPS.length),p:clamp(q?.p|0,0,Math.max(0,(CAPS[clamp(q?.c|0,0,CAPS.length)]?.pasos?.length||1)-1)),g:q&&q.g===0?0:1}};
const hPon=h=>{try{const o=JSON.parse(localStorage.getItem(HN)||'{}')||{};localStorage.setItem(HN,JSON.stringify({...o,h}))}catch{}};
// quién es quién: [nombre, color de su letrero, datos del jugador]
const per=(rol,n,num,h,pi,est,pc,car,fes_,fr,fem,mas)=>()=>Object.assign(mk(rol,n,hi&&hi.num===num?num+20:num,h,pi,est,pc,.82,.8,.82,.72),{ap:n,car,fes_,fr,fem:fem||0,...mas});
const GEN={
 nico:['#ff8a1f',per('LAT','Nico',8,1.76,1,5,'#d8b04a','rayo',1,['¿Viste eso? ¡Dime que lo viste!','¡Soy un cohete con tenis!'],0,mod('nico'))],
 damian:['#2f7be0',per('COL','Damián',1,1.9,2,3,'#17131a','pase',0,['Así se juega','Tranquilos, falta mucho'],0,mod('damian'))],
 bruno:['#3fa35a',per('CEN','Bruno',4,2.02,3,10,'#17131a','muro',2,['Cerrado','No'],0,mod('bruno'))],
 profe:['#c9a227',per('LAT','Salas','',1.8,0,4,'#8a8f98','mano',0,['Eso es']),{nom:'Profe Salas',cam:'#efe9dc',sho:'#2a2430',lib:'#c9a227',id:1}],
 victor:['#e2263c',per('OPU','Víctor',9,1.98,0,11,'#b0b0c3','canon',2,['Siguiente'],0,mod('victor')),{nom:'Víctor Roca',cam:'#26222e',sho:'#0d0b12',lib:'#e2263c',id:1}],
 rocio:['#12a5a0',per('LAT','Rocío',12,1.82,1,7,'#7a1f2b','salto',0,['Barrida','¿Eso era todo?'],1),{nom:'Rocío',cam:'#0e8d96',sho:'#12242b',lib:'#ffc83d',id:1}]};
const ceibas=(...q)=>({nom:'Ceibas',cam:EQ[0].cam,sho:EQ[0].sho,lib:EQ[0].lib,j:q.map(k=>k==='yo'?heroe():GEN[k][1]())});
const TITU=()=>({nom:'Titulares',cam:'#dd5a0b',sho:'#1a1420',lib:'#ffffff',tac:'parejo',j:[GEN.damian[1](),per('LAT','Iván',6,1.86,0,6,'#5b3a24','mano',1,['¡Uf!'])(),per('OPU','Sara',11,1.8,2,8,'#17131a','salto',3,['¡Eso!'],1)()]});
const PUER=()=>({nom:'El Puerto',cam:'#0e8d96',sho:'#12242b',lib:'#ffc83d',tac:'ataque',j:[GEN.rocio[1](),per('CEN','Marlon',5,1.97,3,2,'#17131a','muro',2,['Nada'])(),per('LAT','Beto',14,1.84,1,1,'#5b3a24','rayo',3,['¡Rápido!'])()]});
/* Línea: [quién, texto, {p pose, ge gesto, e quién entra, s quién sale, todos plano abierto, si 1 ganó / 0 perdió, op [[respuesta, qué contesta otro]]}] */
const CAPS=[{t:'{El nuevo|La nueva}',s:'Llegas a la escuela y buscas un puesto en el equipo.',pasos:[
 {k:'esc',t:'Primer día',fmt:'patio',a:['nico','yo'],l:[
  ['','Escuela La Ceiba. Primer día. Te asomas al gimnasio y una pelota perdida te cae en las manos.',{todos:1,f:'llega'}],
  ['nico','¡Oye! ¡La agarraste sin mirar!',{p:'festeja',ge:4,f:'grito'}],
  ['nico','Tú eres {el nuevo|la nueva}, ¿no? Yo soy Nico. Corro mucho y hablo más.',{p:'habla'}],
  ['nico','Dime que juegas voleibol. Por favor, dime que sí.',{ge:4,f:'ruego',op:[['Desde {chiquito|chiquita}','¡Lo sabía! Ven, corre, que ya empezaron.'],['Eso fue suerte','Pues trae esa suerte, que al equipo le hace falta.']]}],
  ['damian','Nico. Llegas tarde. Otra vez.',{e:'damian',p:'brazos',f:'capitan'}],
  ['nico','¡Pero traigo gente! Se llama {n} y tiene buenas manos.',{p:'senala',f:'trae'}],
  ['damian','Yo soy Damián, el capitán. Y las buenas manos se demuestran.',{p:'brazos'}],
  ['bruno','Bruno.',{e:'bruno',todos:1,f:'bruno'}],
  ['nico','Ese es Bruno. Hoy anda hablador.',{p:'habla',ge:4}],
  ['profe','¿Y esta reunión? ¿Quién es {el nuevo|la nueva}?',{e:'profe',s:'bruno',f:'profe'}],
  ['profe','Bien, {n}. Aquí todo empieza por lo mismo: que la pelota no toque el piso. A ver cómo recibes.',{p:'habla'}]]},
 {k:'pra',t:'Que no toque el piso',s:'Recibir y tirarte',l:[1,2],co:'nico',ri:['damian','bruno']},
 {k:'esc',t:'Buenas manos',fmt:'patio',a:['nico','yo','profe'],l:[
  ['profe','Te tiraste al piso por una pelota que no valía ni un punto.',{p:'brazos',f:'tira'}],
  ['profe','Eso no se enseña. Eso me gusta.',{ge:4}],
  ['nico','¡Se lo dije, Profe! ¡Yo lo vi primero!',{p:'festeja',ge:4}],
  ['damian','Recibir es la mitad. La otra mitad es hacer daño.',{e:'damian',s:'nico',p:'brazos'}],
  ['profe','Entonces colócale tú, capitán. Vamos a ver ese brazo.',{p:'senala'}]]},
 {k:'pra',t:'Vamos a ver ese brazo',s:'Saltar, rematar y apuntar',l:[4,5],co:'damian',ri:['nico','bruno']},
 {k:'esc',t:'Tres contra tres',fmt:'tres',a:['damian','yo','bruno'],l:[
  ['bruno','Suena duro.',{p:'brazos'}],
  ['nico','¡Bruno dijo dos palabras seguidas! ¡Apunten la fecha!',{e:'nico',s:'damian',p:'festeja',ge:4}],
  ['profe','Última prueba. Tres contra tres, a cinco puntos.',{e:'profe',s:'bruno',p:'habla'}],
  ['profe','{n}, Nico y Bruno contra el capitán y dos titulares.',{todos:1,f:'versus'}],
  ['damian','No te la voy a poner fácil, {n}.',{e:'damian',s:'profe',p:'senala',f:'reto',op:[['Mejor así','Eso quería oír.'],['Se me sale el corazón','Que se te salga en la cancha.']]}]]},
 {k:'par',t:'Contra el capitán',s:'3x3 a cinco puntos',meta:5,nv:{hab:.22,reac:.36,pie:1,asis:1.05,er:.9},mio:['yo','nico','bruno'],riv:TITU},
 {k:'esc',t:'Tu camiseta',fmt:'tres',a:['damian','yo','profe'],l:[
  ['damian','...',{p:'brazos',si:1,f:'ojos'}],
  ['damian','Nos ganaste. En tu primer día. Bien jugado.',{si:1,ge:4}],
  ['damian','Perdiste. Pero no dejaste caer ni una sin pelearla.',{p:'brazos',si:0,f:'ojos'}],
  ['damian','Prefiero eso a uno que gana y no corre.',{si:0,ge:4}],
  ['profe','Toma, {n}. El {num} es tuyo. Estás dentro.',{p:'habla',ge:4,f:'dorsal'}],
  ['nico','¡{Bienvenido|Bienvenida} a las Ceibas!',{e:'nico',s:'damian',p:'festeja',ge:4,todos:1,f:'equipo'}],
  ['profe','No celebres tanto. Mañana viene el colegio El Puerto.',{p:'brazos'}],
  ['nico','¿Mañana? ¿Mañana, mañana?',{ge:1}]]},
 {k:'esc',t:'Llega El Puerto',fmt:'tres',a:['rocio','yo','nico'],l:[
  ['','Al otro día. El gimnasio está lleno y nadie quiere perderse el partido.',{todos:1,f:'puerto'}],
  ['rocio','¿Ustedes son el equipo? Pensé que venían a barrer la cancha.',{p:'brazos',ge:2}],
  ['nico','¡Oye! ¡La barrimos ayer, para que lo sepas!',{ge:1,p:'senala'}],
  ['damian','Nico. Se contesta jugando.',{e:'damian',s:'rocio',p:'brazos'}],
  ['profe','Abren Damián, Nico y {n}. Tres toques, hablen, y busquen el hueco.',{e:'profe',s:'nico',p:'habla'}],
  ['damian','{n}. Cuando te la coloque, no lo pienses. Pégale.',{p:'senala',f:'colocame',op:[['Colócamela alta','Alta y a tu mano. Vamos.'],['No te voy a fallar','Lo sé. Por eso abres tú.']]}]]},
 {k:'par',t:'Ceibas contra El Puerto',s:'3x3 a once puntos. Hay que ganar',gana:1,nv:{hab:.68,reac:.2,pie:1.12,asis:.95,er:.5},mio:['yo','nico','damian'],riv:PUER,otra:'Damián: «Respira. Otra vez, y ahora con todo.»'},
 {k:'esc',t:'Alguien en la puerta',fmt:'tres',a:['nico','yo','damian'],l:[
  ['nico','¡GANAMOS! ¡Ganamos, ganamos, ganamos!',{p:'festeja',ge:4,todos:1,f:'gana'}],
  ['damian','Buen partido, {n}. En serio.',{ge:4}],
  ['rocio','Barren bien la cancha. Nos vemos en el campeonato.',{e:'rocio',s:'damian',p:'brazos',ge:3}],
  ['','Alguien vio todo el partido desde la puerta, sin decir una palabra.',{s:'rocio',todos:1,f:'puerta'}],
  ['victor','Así que tú eres {el nuevo|la nueva}.',{e:'victor',s:'nico',p:'brazos',f:'victor'}],
  ['victor','Víctor Roca. Apréndete el nombre, porque lo vas a oír en el campeonato.',{p:'senala',ge:2,f:'apunta',op:[['Apréndete tú el mío','Todavía no hace falta.'],['¿Y tú quién eres?','El que te va a ganar.']]}],
  ['damian','Ese nunca ha perdido un partido. Ni uno.',{e:'damian',s:'victor',p:'brazos'}],
  ['nico','Todavía.',{e:'nico',ge:2,f:'todavia'}],
  ['','Fin del capítulo 1',{fin:1,todos:1,f:'fin'}]]}]},
 {t:'Vacaciones de verano',s:'Playa 2x2 con la familia, y dos hermanos que no perdonan.'},{t:'De vuelta a clases',s:'El campeonato de la escuela. Víctor te espera en la final.'},{t:'Desde cero',s:'Técnicas nuevas y una cuenta pendiente.'},{t:'El mundo',s:'La selección, y el equipo más raro que te imaginas.'}];
const txH=t=>t.replace(/\{([^{}|]*)\|([^{}]*)\}/g,(_,a,c)=>hi&&hi.fem?c:a).replace(/\{num\}/g,hi?hi.num:'').replace(/\{n\}/g,hi?hi.n:'Tú');
let his={sig:0,rep:false},esc=null;
const pasosH=()=>CAPS[0].pasos;           // el capítulo que se juega; por ahora solo está escrito el primero
function hisHecho(i,g){const h=hLee();his.rep=h.c>0||i<h.p;if(g!==undefined)h.g=g?1:0;
  if(!his.rep){h.p=i+1;if(h.p>=pasosH().length){h.c=1;h.p=0}}hPon(h);his.sig=his.rep||i+1>=pasosH().length?-1:i+1;cuSube(true)}
function hisVa(i){                         // arranca un paso; −1: al mapa
  const q=i<0?null:pasosH()[i];if(!q||!hi){inicio();abreHis();return}
  const eq=(a,o)=>({...a,id:o});if(q.k==='esc'){abreEsc(i,q);return}
  audio();S.dif=1;S.largo=0;S.parciales=[];S.listo=false;vistas={};pisA='';yo.eq=0;yo.puesto=0;yo.ayuda=AYUDA;us=[yo];esc=null;
  if(q.k==='pra'){tut={i:q.l[0],h:0,f:'lee',his:{i,l:q.l}};nuevo(false,{fmt:'patio',tuto:true,eqs:[ceibas('yo',q.co),{...ceibas(...q.ri),nom:'Entrenamiento',cam:'#efe9dc',sho:'#2a2430',lib:'#c9a227'}],ros:[[0,1],[0,1]],his:{i},nv:DIF.playa[1]});control();leccion(q.l[0]);entraCancha();return}
  const o=hisP(i),f=his.v&&his.vi===i?Math.min(his.v,3)*.13:0,n=q.nv;        // tras perder, el rival afloja un poco
  nuevo(false,{fmt:'tres',eqs:[ceibas(...q.mio),q.riv()],ros:[[0,1,2],[0,1,2]],his:{i},meta:q.meta,nv:{...n,hab:n.hab*(1-f),reac:n.reac*(1+f*.8)}});S.listo=true;
  if(o){S.saca=o.sa;S.saca0=o.s0;S.eq.forEach((e,k)=>{e.pts=o.e[k].p;e.orden=o.e[k].o;e.j.forEach((p,m)=>Object.assign(p.est2,o.e[k].s[m]))});formar();yaAcabo(o.fin);if(o.fin)guardaPartido()}
  entraCancha()}
function hisGuarda(m){try{localStorage.setItem(HP,JSON.stringify({i:S.his.i,sa:m.saca,s0:m.saca0,fin:m.fin,e:m.eq.map((q,i)=>({p:q.pts,o:q.orden,s:S.eq[i].j.map(p=>p.est2)}))}))}catch{}}
function hisP(i){try{const o=JSON.parse(localStorage.getItem(HP)||'null');return o&&o.i===i&&o.e.length===2&&[0,1].includes(o.sa)&&o.e.every(e=>Number.isInteger(e.p)&&[0,1,2].every(v=>e.o.includes(v))&&e.o.length===3&&e.s.length===3)&&o.e[0].p+o.e[1].p>0?o:null}catch{return null}}
function hisFin(g){                        // se acabó un partido de la historia: la pantalla de final dice qué sigue
  const i=S.his.i,q=pasosH()[i];try{localStorage.removeItem(HP)}catch{}$('finX').textContent='Volver a la historia';
  if(!g&&q.gana){if(his.vi!==i)his.v=0;his.vi=i;his.v++;his.sig=i;$('finT').textContent='Esta vez no';$('finR').textContent=q.otra;$('finR').hidden=false;$('otra').textContent='Otra vez';return}
  his.v=0;hisHecho(i,g);$('finT').textContent=g?'¡Ganaste!':'Ganan los '+S.eq[1].nom;$('otra').textContent='Seguir la historia'}
/* --- mapa de capítulos --- */
function abreHis(){if(!hi){abreCre();return}ver('his');pintaHis()}
function pintaHis(){
  const h=hLee(),P_=pasosH(),q=heroe(),c0=h.c>0;$('hisJ').replaceChildren(cara(q,EQ[0],108),el('span',{},el('b',{textContent:hi.n}),el('small',{textContent:`Número ${hi.num}. ${HROL[hi.rol][0]}`})),el('button',{className:'sec',textContent:'Cambiar',onclick:abreCre}));
  $('hisL').replaceChildren(...CAPS.map((c,k)=>{
    const he=k<h.c,ya=k===h.c&&c.pasos,ab=he||ya,n=el('section',{className:'cap'+(he?' he':ya?' ya':' no')},el('div',{className:'capT'},el('i',{textContent:k+1}),el('span',{},el('b',{textContent:ab||k?txH(c.t):''}),el('small',{textContent:c.s})),el('em',{textContent:he?'Completado':ya?h.p?`${h.p} de ${c.pasos.length}`:'':'Pronto'})));
    if(ab&&c.pasos)n.append(el('ol',{},...c.pasos.map((s,i)=>{const v=he||i<h.p,on=!he&&i===h.p,b_=el('button',{className:v?'he':on?'on':'',disabled:!v&&!on,onclick(){his.v=0;audio();hisVa(i)}},el('i',{innerHTML:ICH[s.k]}),el('span',{},el('b',{textContent:v||on?txH(s.t):'?'}),s.s&&(v||on)?el('small',{textContent:s.s}):''));b_.ariaLabel=(v?'Repetir: ':on?'Seguir: ':'Cerrado: ')+(v||on?txH(s.t):'');return el('li',{},b_)})));
    return n}));
  const s=P_[h.p],b_=$('hisG');b_.textContent=c0?'Volver a jugar el capítulo 1':h.p?'Seguir: '+txH(s.t):'Empezar la historia';b_.onclick=()=>{audio();his.v=0;hisVa(c0?0:h.p)};
  const on=$('hisL').querySelector('.on');if(on)on.scrollIntoView({block:'center'})}
const ICH={esc:'<svg viewBox="0 0 24 24" fill="currentColor"><path d="M3 4h18v12H11l-5 4.500V16H3z"/></svg>',pra:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12.500l5.500 5.500L20 6"/></svg>',par:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200"><circle cx="12" cy="12" r="9"/><path d="M12 12C11 7 8 4.500 4.500 7M12 12c4-3 8-2.500 9 0M12 12c-1 4 0 7 3.500 8.500"/></svg>'};
/* --- fotos de las escenas: cada frase tiene su imagen fija, revelada como dibujo por R3.foto y montada en viñetas ---
   Una foto es una lista de viñetas {q polígono en partes de pantalla, ac gente, c cámara, fx rayos|trama|luz|golpe|papel, col}. Sin polígono ocupa toda la pantalla.
   Gente: [quién, x, y, giro, pose, gesto, más]. Los giros van contra la cámara: 0 la mira de frente. */
Object.assign(POSE,{ruego:{h:[-.03,0,.92],c:[.07,0,1.42],i:[.34,-.095,1.34],d:[.34,.095,1.34]},abraza:{h:[0,0,.94],c:[.02,.03,1.46],i:[.12,-.62,1.36],d:[.3,.2,1.62]},agarra:{h:[-.05,0,.9],c:[.04,0,1.42],i:[.42,-.15,1.2],d:[.42,.15,1.2]},
 menu:{h:[0,0,.94],c:[.01,0,1.47],i:[.05,-.27,.78],d:[.05,.39,.97],pi:[.02,-.16,0],pd:[-.03,.16,0]},cintura:{h:[0,.015,.97],c:[.005,0,1.49],i:[.03,-.2,1.0],d:[.03,.2,1.0],pi:[.04,-.15,0],pd:[-.03,.15,0]},quieto:{h:[0,0,.975],c:[.015,0,1.495],i:[.06,-.225,.885],d:[.05,.225,.88],pi:[.03,-.13,0],pd:[-.02,.13,0]},puno:{h:[-.02,0,.93],c:[.04,0,1.45],i:[.05,-.28,.9],d:[.36,.17,1.2]},apunta:{h:[0,0,.94],c:[.07,0,1.46],i:[.04,-.28,.88],d:[.6,.1,1.24]},salta:{h:[0,0,.98],c:[.03,0,1.5],i:[.05,-.42,2.02],d:[.1,.36,2.1],pi:[-.34,-.13,.3],pd:[-.12,.15,.18]},anda:{h:[0,0,.93],c:[.07,0,1.45],i:[.2,-.25,.86],d:[-.14,.25,.86],pi:[-.24,-.09,.06],pd:[.26,.09,0]}});
const MAF={puno:[null,[[0,1,.2],1.5,1.5]],apunta:[null,[[.1,.6,-.8],1.45,.05]],cintura:[[[.3,-1,-.2],.75,.6],[[.3,1,-.2],.75,.6]],ruego:[[[0,-1,0],.12,.1],[[0,1,0],.12,.1]],agarra:[[[0,-1,-.3],.9,.8],[[0,1,-.3],.9,.8]],menu:[null,[[.2,1,.55],.55,.45]],brazos:[[[-1,0,0],1,.9],[[-1,0,0],.9,.8]]};      // manos de cada pose: a dónde mira la palma y cuánto se cierra
const ABR={cintura:[1.6,1.6],brazos:[1.3,1.3],ruego:[.5,.5],agarra:[.45,.45],menu:[0,1.6],abraza:[1.5,.5]};
const JF=n=>({m:MAF[n],ab:ABR[n]||[0,0],pu:[0,0],pi:[0,-.17,0],pd:[0,.17,0],g:GIRO[n]?[...GIRO[n],0]:[0,0,0],...POSE[n]});
const enF=(x,y,d,az,al,mz,f,la)=>[x-d*Math.cos(az),y-d*Math.sin(az),al,x,y,mz,f,la||0];     // cámara a d metros, mirando hacia az
// dos viñetas con corte inclinado
const PA=[[[0,0],[1,0],[1,.3],[0,.365]],[[0,.375],[1,.31],[1,.72],[0,.72]]],PB=[[[0,0],[1,0],[1,.36],[0,.3]],[[0,.31],[1,.37],[1,.72],[0,.72]]];
const FOTOS={
 llega:()=>[{q:PA[0],ac:[['nico',-3.4,-2.4,2.5,'corre',4],['bruno',-2.2,2.6,2.2,'recibe',0]],c:[-11.5,3.2,2.1,0,-1,2.7,40],des:2,pel:[-2.9,.6,3],red:1},
  {q:PA[1],ac:[['yo',-5,0,0,'agarra',1]],c:enF(-5,0,1.9,.5,1.5,1.45,36,.06),pel:[-5.4,-.22,1.2],fx:'golpe',mira:1}],
 grito:()=>[{ac:[['nico',-4.6,0,.3,'apunta',4]],c:enF(-4.6,.1,2.1,.35,1.15,1.42,40,-.08),fx:'rayos',col:'#ff8a1f'}],
 ruego:()=>[{ac:[['nico',-4.6,0,.12,'ruego',4]],c:enF(-4.6,0,1.75,-.7,1.95,1.42,38,.05),fx:'brillo'}],
 capitan:()=>[{ac:[['damian',-4.4,.1,.25,'brazos',0]],c:enF(-4.4,0,2.7,.15,.5,1.3,42,.05),osc:.8,tono:'#a9c4ff',luz:[-.8,.5],fx:'sombra'}],
 trae:()=>[{ac:[['nico',-4.6,.36,-.1,'abraza',4],['yo',-4.55,-.33,.15,'quieto',3]],c:enF(-4.6,0,4,.3,1.45,1.3,38)}],
 bruno:()=>[{ac:[['bruno',-3.4,0,.05,'cintura',0],['yo',-4.5,-.72,3.3,'quieto',0,{mi:[-3.4,0,1.95]}]],c:enF(-3.7,-.22,3.6,.05,.9,1.42,40,-.04),osc:.92,fx:'sombra'}],
 profe:()=>[{q:PB[0],ac:[['profe',-4.6,0,.35,'cintura',0]],c:enF(-4.6,-.05,1.35,-.6,1.62,1.62,22),fx:'trama'},{q:PB[1],ac:[['nico',-4.4,.75,.3,'quieto',5],['damian',-4.2,-.75,-.3,'quieto',0],['yo',-4.8,0,0,'quieto',1]],c:enF(-4.5,0,2.6,.1,1.6,1.4,34)}],
 tira:()=>[{q:PA[0],ac:[['yo',-4.8,.2,1.35,'plancha',6,{z:.05}]],c:enF(-4.7,.35,2.3,.25,.55,.42,28,.05),pel:[-4.62,-.95,.4],fx:'golpe'},{q:PA[1],ac:[['profe',-4.6,0,.25,'brazos',0]],c:enF(-4.6,0,2,-.5,1.5,1.45,36)}],
 versus:()=>[{q:PA[0],ac:[['yo',-4.8,0,.1,'puno',2],['nico',-4.4,.74,.25,'cintura',3],['bruno',-4.2,-.78,-.25,'brazos',0]],c:enF(-4.6,0,2.5,.1,1.1,1.42,31,.05),fx:'golpe',col:'#2f7be0'},
  {q:PA[1],ac:[['t0',4.8,0,-.1,'brazos',2],['t1',4.4,-.76,-.25,'cintura',3],['t2',4.4,.74,.25,'cintura',2]],c:enF(4.6,0,2.7,Math.PI-.1,1.1,1.36,34,-.05),fx:'golpe',col:'#e0631a'}],
 reto:()=>[{ac:[['damian',-4.6,0,0,'apunta',2]],c:enF(-4.5,-.12,1.9,-.25,1.32,1.46,46,.07),osc:.85,fx:'rayos',col:'#2f7be0'}],
 ojos:()=>[{q:PA[0],ac:[['damian',-4.6,0,.3,'brazos',0]],c:enF(-4.6,0,1.1,.2,1.72,1.72,17),osc:.85,mira:1},{q:PA[1],ac:[['yo',-4.6,0,-.3,'quieto',0]],c:enF(-4.6,0,1.3,-.5,1.55,1.5,31),mira:1}],
 dorsal:()=>[{q:PB[0],ac:[['profe',-4.6,0,.2,'habla',4]],c:enF(-4.6,0,1.6,.5,1.55,1.56,25)},{q:PB[1],ac:[['yo',-4.6,0,3.0,'cintura',0,{mi:[8,5,4]}]],c:enF(-4.6,0,1.6,.7,1.25,1.3,33,-.05),fx:'brillo',luz:[.8,.6],osc:1.12}],
 equipo:()=>[{ac:[['yo',-4.9,0,0,'salta',4,{z:.42}],['nico',-4.3,.86,.2,'salta',4,{z:.6}],['bruno',-3.7,-.95,-.2,'festeja',4,{z:.1}],['damian',-3.4,.15,0,'festeja',4,{z:.2}]],c:enF(-4.4,0,5,.12,.7,1.75,46,.04),fx:'confeti',osc:1.12}],
 puerto:()=>[{q:PB[0],ac:[['yo',-3,.2,3.14,'quieto',0,{mi:[4,0,1.7]}],['nico',-3,1.3,3.0,'quieto',0,{mi:[4,0,1.7]}],['damian',-3,-1,3.2,'cintura',0,{mi:[4,0,1.7]}],['rocio',3.4,0,0,'brazos',3],['p1',3.6,1.3,0,'cintura',0],['p2',3.6,-1.3,0,'cintura',3]],c:[-7.4,1.6,1.9,2,-.1,1.75,33],red:1,des:3},
  {q:PB[1],ac:[['rocio',4.6,0,.1,'cintura',2],['p1',4.1,-.85,-.2,'brazos',0],['p2',4.1,.8,.2,'cintura',3]],c:enF(4.5,0,2.9,Math.PI-.15,.9,1.4,34,-.05),fx:'golpe',col:'#0e8d96'}],
 colocame:()=>[{ac:[['damian',-4.5,.3,-.2,'habla',3],['yo',-4.85,-.62,2.8,'quieto',0,{mi:[-4.6,.36,1.75]}]],c:enF(-4.6,-.06,2.8,.2,1.6,1.45,36)}],
 gana:()=>[{ac:[['yo',-4.9,-.1,.05,'salta',4,{z:.55}],['nico',-4.4,.85,.25,'salta',1,{z:.5}],['damian',-3.9,-.95,-.2,'festeja',4,{z:.12}],['bruno',-3.2,.2,0,'festeja',4,{z:.05}]],c:enF(-4.4,0,5,-.35,.6,1.8,46,-.05),fx:'confeti',osc:1.15}],
 puerta:()=>[{ac:[['victor',-5.5,-9.3,.3,'brazos',0]],c:[-7.2,-1.6,1.5,-5.5,-9.5,1.95,40,.03],osc:.95,tono:'#a9b4ff',des:3,luz:[-.8,.6],filo:16,fx:'sombra',cy:.04}],
 victor:()=>[{ac:[['victor',-4.6,0,.35,'anda',0]],c:enF(-4.6,0,2.4,-1.15,1.1,1.5,40,.05),osc:.72,tono:'#ff9aa5',luz:[-.8,.4],fx:'sombra'}],
 apunta:()=>[{ac:[['victor',-4.6,0,0,'apunta',2]],c:enF(-4.6,0,2.1,-1.2,1.3,1.55,46,-.08),osc:.55,tono:'#ff7a86',luz:[-.8,.5],fx:'rayos',col:'#c3142c'}],
 todavia:()=>[{ac:[['nico',-4.6,.36,.05,'puno',2],['yo',-4.75,-.36,-.1,'puno',2]],c:enF(-4.7,0,3.7,.2,1.05,1.36,38,.04),fx:'golpe',col:'#ff8a1f'}],
 fin:()=>[{ac:[['yo',-5.6,0,3.14,'cintura',0,{mi:[8,9,6]}],['nico',-5.1,.86,3.2,'quieto',0,{mi:[8,9,6]}],['damian',-5.1,-.86,3.05,'brazos',0,{mi:[8,9,6]}]],c:enF(-5.3,-.12,6.2,.12,.95,1.7,46),fx:'brillo',des:3,osc:1.15,luz:[.7,.7]}]};
const enPs=k=>k==='yo'||GEN[k]?actor(k):(()=>{const e=k[0]==='t'?TITU():PUER(),p=e.j[+k[1]];return{k,e:{...e,id:1},p:{...p,i:0,s:1}}})();
// si una frase no tiene foto propia, sale de aquí: quien habla, desde un ángulo que va cambiando
function fotoSola(E,l){const o=l[2]||{},n=E.n,az=[.45,-.6,.12,.85,-.25][n%5],s=n%2?1:-1,oye=E.ac.find(a=>a.k==='yo')&&n%3===1,j=o.p||['cintura','quieto','puno'][n%3],P_=o.p==='senala'?'apunta':j,v=o.ge??0,mal=l[0]==='victor'||o.ge===2,al=(E.el[l[0]]||=enPs(l[0])).p.h;
  const ac=[[l[0],-4.6,oye?-.2*s:0,.28*s,P_,v]];if(oye)ac.push(['yo',-4.6-.75*Math.cos(az)-.5*s*Math.sin(az),-.75*Math.sin(az)+.5*s*Math.cos(az),3.14-.4*s,'quieto',0,{mi:[-4.6,0,1.7]}]);
  return[{ac,c:n%4===2?enF(-4.6,0,2.7,az,.75,.7*al,38,.05*s):enF(-4.6,0,oye?2.9:1.95+.25*(n%2),az,.82*al,.775*al,37),fx:o.p==='festeja'||v===1?'rayos':v===4?'brillo':'',col:(GEN[l[0]]||['#ff9d14'])[0],...(mal?{osc:.7,tono:'#ff9aa5',luz:[-.8,.4]}:{})}]}
function revelaFoto(E,l){           // dibuja las viñetas de una frase en un canvas del tamaño de la pantalla
  const o=l[2]||{},vs=(o.f&&FOTOS[o.f]||(()=>fotoSola(E,l)))(),d=Math.min(2,DPR,1500/VH),Wp=Math.round(VW*d),Hp=Math.round(VH*d),s=document.createElement('canvas');s.width=Wp;s.height=Hp;const c=s.getContext('2d');
  c.fillStyle='#fffdf6';c.fillRect(0,0,Wp,Hp);if(vs[0].q){const G_=c.createLinearGradient(0,Hp*.7,0,Hp);G_.addColorStop(0,'#2b261f');G_.addColorStop(1,'#181511');c.fillStyle=G_;c.fillRect(0,Hp*.72,Wp,Hp*.28)}
  for(const v of vs){
    const q=v.q||[[0,0],[1,0],[1,1],[0,1]],y0=Math.min(...q.map(p=>p[1]))*Hp,y1=Math.max(...q.map(p=>p[1]))*Hp,h=Math.round(y1-y0);
    const ac=v.ac.map(([k,x,y,g_,po,ge,m])=>{const a=E.el[k]||=enPs(k);return{p:a.p,e:a.e,J:JF(po),x,y,z:0,g:Math.atan2(v.c[1]-y,v.c[0]-x)+g_,k:altV(a.p)/1.85,ge,...m}});
    const f=R3.foto(S,L,W,{w:Wp,h,ac,c:v.c,cy:v.cy??(v.q?0:.1),pel:v.pel,red:v.red??(v.ac[0][1]>-2?0:1),des:v.des,tono:v.tono,osc:v.osc,luz:v.luz,filo:v.filo});
    c.save();c.beginPath();q.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0]*Wp,p[1]*Hp));c.closePath();c.clip();c.drawImage(f,0,y0);efecto(c,v,Wp,h,y0,d);c.restore();
    if(v.q){c.beginPath();q.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0]*Wp,p[1]*Hp));c.closePath();c.lineWidth=5*d;c.strokeStyle='#17101f';c.lineJoin='miter';c.stroke()}}
  return s}
function efecto(c,v,w,h,y0,d){       // lo que va encima a mano: líneas de velocidad, trama de puntos, destellos, sombra
  let s=7;const r=()=>(s=(s*16807)%2147483647)/2147483647,cx=w*.5,cy=y0+h*(v.q?.5:.36),R_=Math.hypot(w,h),col=v.col||'#ffffff';
  const rayos=(n,r0,a,co)=>{c.fillStyle=co;c.globalAlpha=a;for(let i=0;i<n;i++){const t=i/n*6.283+r()*.07,b=(.004+r()*.017),q=r0*(.85+r()*.5),X=Math.max(w*.62,Math.min(w,h)*.6);c.beginPath();c.moveTo(cx+Math.cos(t)*X*q,cy+Math.sin(t)*X*q*1.25);c.lineTo(cx+Math.cos(t-b)*R_,cy+Math.sin(t-b)*R_);c.lineTo(cx+Math.cos(t+b)*R_,cy+Math.sin(t+b)*R_);c.fill()}c.globalAlpha=1};
  const borde=(co,a)=>{const G_=c.createRadialGradient(cx,cy,Math.min(w,h)*.35,cx,cy,R_*.62);G_.addColorStop(0,co+'00');G_.addColorStop(1,co);c.globalAlpha=a;c.fillStyle=G_;c.fillRect(0,y0,w,h);c.globalAlpha=1};
  if(v.fx==='rayos'){borde(col,.5);rayos(60,1.1,.3,'#ffffff')}      // sin tramas ni rayas negras: que parezca una foto, no una viñeta
  if(v.fx==='golpe'){if(v.col)borde(col,.5);rayos(44,1.18,.28,'#ffffff')}
  if(v.fx==='trama')borde('#0d0b09',.45);
  if(v.fx==='sombra'){borde('#14120f',.8)}
  if(v.fx==='brillo'||v.fx==='confeti'){const G_=c.createLinearGradient(w,y0,w*.2,y0+h*.6);G_.addColorStop(0,'#fff3c488');G_.addColorStop(1,'#fff3c400');c.globalCompositeOperation='screen';c.fillStyle=G_;c.fillRect(0,y0,w,h);for(let i=0;i<26;i++){c.globalAlpha=.1+r()*.22;c.fillStyle='#ffe9b0';c.beginPath();c.arc(r()*w,y0+r()*h*.75,(2+r()*13)*d,0,7);c.fill()}c.globalCompositeOperation='source-over';}
  if(v.fx==='confeti')for(let i=0;i<70;i++){c.save();c.translate(r()*w,y0+r()*h*.72);c.rotate(r()*6);c.scale(1,.35+r()*.65);c.fillStyle=['#ff6a1f','#ffd23c','#2f7be0','#fffdf6','#e2263c','#2ee07a'][r()*6|0];const q=(3+r()*5)*d;c.fillRect(-q,-q*.6,q*2,q*1.2);c.restore()}
}
// escenas ya dibujadas: mandan sobre las fotos en 3D
const DIB={};for(const k of['llega','ruego','capitan','bruno'])DIB[k]=`dibujos/${k}.webp`;
function ponFoto(){                  // muestra la de esta frase y va revelando la siguiente mientras se lee
  const E=esc,F_=$('escF'),di=l=>l&&l[2]&&Object.hasOwn(DIB,l[2].f)?DIB[l[2].f]:'',dd=di(E.ln);
  if(dd){F_.hidden=false;if(F_.dataset.d!==dd||!F_.firstChild){F_.dataset.d=dd;const m=el('img',{src:dd,alt:''});m.onerror=()=>{delete DIB[E.ln[2].f];if(esc===E)ponFoto()};F_.replaceChildren(m)}const s=di(E.l[E.n+1]);if(s)new Image().src=s;return}F_.dataset.d='';
  if(!en3()||E.mal){F_.hidden=true;return}F_.hidden=false;
  const de=(l,n)=>{const k=n+'|'+l[1]+VW+'x'+VH;if(!E.fo[k]){const a=E.n;E.n=n;E.fo[k]=revelaFoto(E,l);E.n=a}return E.fo[k]};
  let f;try{f=de(E.ln,E.n)}catch(e){console.warn(e);E.mal=true;F_.hidden=true;return}if(F_.firstChild!==f){F_.replaceChildren(f);if(!quieto)f.animate([{opacity:.0},{opacity:1}],{duration:140})}
  E.fo={[E.n+'|'+E.ln[1]+VW+'x'+VH]:f};clearTimeout(E.ti);const s=E.l[E.n+1];if(s)E.ti=setTimeout(()=>{if(esc===E&&!$('esc').hidden)try{de(s,E.n+1)}catch(e){console.warn(e)}},350)}
/* --- escenas: la foto y su globo de texto. Sin 3D no hay fotos y salen de pie los personajes en 2D --- */
function actor(k){const p=k==='yo'?heroe():GEN[k][1](),e=GEN[k]&&GEN[k][2]||EQ[0];return{k,e:{...e},p:{...p,i:0,s:-1,x:-2,y:0,z:0,vx:0,vy:0,vz:0,fase:0,aire:false,caido:0,esp:0,pose:'listo',pt:-9,man:0,mano:null,cara:Math.PI,J:null,JV:null,vo:0}}}
function abreEsc(i,q){
  S.nv=null;esc={i,q,l:q.l.filter(l=>!(l[2]&&l[2].si!==undefined&&l[2].si!==hLee().g)),n:-1,t:0,ac:[],va:[],cy:0,cz:2,F:0,op:null,el:{},fo:{}};$('escF').replaceChildren();
  nuevo(true,{fmt:q.fmt,his:{i}});camara();esc.ac=q.a.map(actor);coloca_(true);$('escC').textContent=txH(q.t);ver('esc');sigueEsc();if(document.activeElement)document.activeElement.blur()}
const ANC=1.18;
function coloca_(ya){const n=esc.ac.length;esc.ac.forEach((a,k)=>{a.ty=((n-1)/2-k)*ANC;if(ya)a.p.y=a.ty})}
function sigueEsc(){                       // siguiente línea, o termina la frase que se está escribiendo
  const E=esc;if(!E||E.op)return;if(E.n>=0&&E.v<E.tx.length){E.v=E.tx.length;pintaEsc();return}
  const l=E.cola||E.l[++E.n];E.cola=null;if(!l){finEsc();return}
  const o=l[2]||{};if(o.s){const a=E.ac.find(a=>a.k===o.s);if(a){E.ac=E.ac.filter(q=>q!==a);a.ty=a.p.y>=0?6:-6;E.va.push(a)}}
  if(o.e&&!E.ac.some(a=>a.k===o.e)){const a=actor(o.e),d=o.e==='yo'?0:E.ac[0]&&E.ac[0].k==='yo'?1:E.ac[E.ac.length-1].k==='yo'?-1:E.n%2?1:-1;a.p.y=5*(d||1);d>0?E.ac.unshift(a):E.ac.push(a)}
  coloca_();E.ln=l;E.o=o;E.tx=txH(l[1]);E.v=0;E.ac.forEach(a=>{const h=a.k===l[0];a.p.pose=h&&o.p||'listo';a.p.pt=S.t;a.p.ge=h?o.ge:undefined});
  const B=$('escB'),g=GEN[l[0]];B.className=o.fin?'fin':l[0]?'':'nar';$('escN').hidden=!l[0];$('escN').textContent=l[0]==='yo'?hi.n:g?g[2]?g[2].nom:g[1]().n:'';$('escN').style.background=g?g[0]:'#ff9d14';if(o.fin)son_('publico');ponFoto();pintaEsc()}
function pintaEsc(){
  const E=esc,x=$('escX'),fin=E.v>=E.tx.length;x.textContent='';x.append(E.tx.slice(0,E.v),el('span',{textContent:E.tx.slice(E.v)}));$('escB').classList.toggle('ya',fin&&!E.o.op);
  if(fin&&E.o.op&&!E.op&&!E.cola){E.op=E.o.op;$('escO').replaceChildren(...E.op.map(([t,r])=>el('button',{textContent:txH(t),onclick(ev){ev.stopPropagation();const q=E.ln[0];E.op=null;$('escO').replaceChildren();E.cola=[q,r,{p:E.o.p==='festeja'?undefined:E.o.p,ge:E.o.ge,f:E.o.f2}];sigueEsc()}})))}}
function finEsc(){const i=esc.i;$('escO').replaceChildren();hisHecho(i);hisVa(his.sig)}
function dibujaEsc(dt){
  const E=esc;S.t+=dt;fondo();if(E.v<E.tx.length){E.t+=dt;const n=quieto?E.tx.length:Math.floor(E.t*48);if(n>0){E.t=0;E.v=Math.min(E.tx.length,E.v+n);pintaEsc()}}
  if(en3()&&!E.mal){if($('escF').hidden||!$('escF').firstChild||E.vw!==VW+'x'+VH){E.vw=VW+'x'+VH;ponFoto()}return}$('escF').hidden=true;
  const k=S.n<6?1.3:1.14,al=$('escV').getBoundingClientRect(),ha=E.ac.find(a=>a.k===E.ln[0]),D=7.2,ab=E.o.todos||!ha;
  for(const a of[...E.ac,...E.va]){const p=a.p,d=a.ty-p.y,v=Math.min(4.2,Math.abs(d)*6);p.vy=Math.abs(d)<.02?0:Math.sign(d)*v;p.y+=p.vy*dt;p.fase+=Math.abs(p.vy)*dt*1.6;p.x+=((E.va.includes(a)?-.9:-2)-p.x)*Math.min(1,dt*9);
    const ds=ha?ha.p.y-p.y:0,ot=E.ac.find(q=>q!==a&&(q.k==='yo'||a.k==='yo')),dm=a===ha?(ot?ot.p.y-p.y:0)*.3:ds*.75,m=Math.abs(p.vy)>1.6?(p.vy>0?Math.PI/2:-Math.PI/2):Math.atan2(dm,-1.5);p.cara=giraA(p.cara,m,Math.min(1,dt*8))}
  E.va=E.va.filter(a=>Math.abs(a.p.y)<5.5);
  // la cámara busca a quien habla; con plano abierto caben todos
  const n=E.ac.length,Fg=Math.min(al.height*D/(2.32*k),VW*D/(Math.max(2,n)*ANC+.25)),F=ab?Fg:Math.max(Fg,Math.min(al.height*D/(1.3*k),VW*D/1.95)),me=al.height*D/F/2,z0=ab?Math.max(me-.12,k*1.02):altV(ha.p)/1.85*k*1.5,y0=ab?0:ha.p.y,w=E.F?Math.min(1,dt*7):1;
  E.F=E.F?E.F+(F-E.F)*w:F;E.cy+=(y0-E.cy)*w;E.cz+=(z0-E.cz)*w;const cz=E.cz+.12;
  cam=arma({x:-2-D,y:E.cy,z:cz,th:Math.atan2(cz-E.cz,D),cx:VW/2,cy:al.top+al.height/2},E.F,false);const c=cam,fu=ra.fase,sa=b.en;ra.fase='pre';b.en=null;
  g.setTransform(DPR,0,0,DPR,0,0);const d3=en3();if(d3){g.clearRect(0,0,VW,VH);R3.empieza(S,L,W)}else{const G_=g.createLinearGradient(0,0,0,VH);G_.addColorStop(0,'#2b261f');G_.addColorStop(1,'#181511');g.fillStyle=G_;g.fillRect(0,0,VW,VH)}
  const bo={x:b.x,y:b.y,z:b.z};for(const a of[...E.va,...E.ac]){const t=a===ha||!ha?null:ha.p;Object.assign(b,t?{x:t.x-.35,y:t.y,z:altV(t)/1.85*k*1.7}:{x:c.C[0],y:c.C[1],z:altV(a.p)/1.85*k*1.75});jugador(a.e,a.p,dt)}Object.assign(b,bo);b.en=sa;
  if(d3){R3.pelota({x:-1.2,y:-2.4,z:.17,vx:0,vy:0,vz:0},0);R3.termina(S,c,onda,ra,VW,VH,DPR,dt,0,0)}ra.fase=fu}
$('esc').onclick=e=>{if(!e.target.closest('button'))sigueEsc()};$('escS').onclick=()=>finEsc();$('hisX').onclick=()=>{ver('ini');pintaIni();ofrece()};
addEventListener('keydown',e=>{if(esc&&!$('esc').hidden&&(e.code==='Space'||e.code==='Enter')&&!(e.target.closest&&e.target.closest('button'))){e.preventDefault();if(!e.repeat)sigueEsc()}});

/* ---------- Tutorial jugable ----------
   Cada lección arma su jugada en la playa con el motor de verdad, y no se pasa hasta hacerla bien (o saltarla).
   f: 'lee' (tarjeta, todo quieto) → 'haz' → 'ok' o 'mal' (se repite sola). */
let tut=null;
const OTRA='Vamos otra vez';
function pone(p,x,y,esp=0){Object.assign(p,{x,y,tx:x,ty:y,gx:x,gy:y,vx:0,vy:0,vz:0,z:0,aire:false,caido:0,esp,pose:'listo',fijo:false,mx:-9,cara:x<0?0:Math.PI})}
function escenaTuto(){         // yo, compañero y rivales en su sitio, con la pelota viva
  const [A,B]=S.eq,me=yo.ctl||A.j[0],co=A.j.find(p=>p!==me),[r1,r2]=B.j;S.saca=0;A.orden=[0,1];
  formar();control();for(const k of'abcd'){inp[k]=false;inp['p'+k]=-9}yo.def=null;yo.ayuda=2;
  pone(co,-5.5,-3,99);pone(r1,6,-2.4,99);pone(r2,6,2.4,99);pone(me,-5.4,0);
  Object.assign(b,{vx:0,vy:0,vz:0,wx:0,wy:0,flo:0,sus:0,t:0});
  ra={fase:'juego',t0:S.t,saq:r1,toq:[0,0],ult:{e:B,p:r1,tipo:'saque'},ofe:null,golpes:1,tipo:'normal'};r1.tg=S.t;plan=null;pred=null;b.en=r1;
  Object.assign(tut,{bl:null,cae:null,txt:'',ini:S.t,me,co,r1,r2,A,B,visto:0});
}
function viene(x,y,ap,sus){    // pelota que cruza la net hacia el jugador
  const {me,co,A,r1}=tut;b.en=null;Object.assign(b,{x:5.6,y:0,z:2.3});r1.tg=S.t;lanza(globo(b,{x,y,z:R},ap,sus));trasToque();
  const m=buscaRecibidor(A,{no:co});if(m)plan={tipo:'recibe',e:A,p:me,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,ced:true};control();
}
function ponen(q,de,lado){     // q recibe el pase alto que hace `de`
  const e=q.s<0?tut.A:tut.B;b.en=null;Object.assign(b,{x:de.x+e.s*.2*-1,y:de.y,z:2.25});ra.toq=q.s<0?[1,0]:[0,1];ra.ult={e,p:q,tipo:'recibe'};q.tg=S.t;
  plan={tipo:'pase',e,p:de,t:S.t,x:b.x,y:b.y,z:b.z};plan.op=opciones(e,plan);const o=plan.op[lado]?lado:Object.keys(plan.op).find(k=>k!=='3')||'3';colocar(de,o,.2);
}
const atacaTuto=()=>{const{me,co}=tut;pone(me,-3.8,1.6);pone(co,-1,-.4,99);ponen(me,co,'4')};
const mio=t=>ra.ult&&ra.ult.p===tut.me&&ra.ult.tipo===t;
const fueSaque=k=>()=>tut.cae===null?0:!mio('saque')?0:ra.tipo!==k?'Ese es otro saque. Mira el botón que brilla':tut.cae===0?1:'No entró. Suelta en el verde';
const saqueTuto=()=>{const{me,r1,r2}=tut;pone(me,-(L+.5),-1.2);pone(r1,6,-W-1.6,99);pone(r2,6,W+1.6,99);yo.mira.x=5.5;yo.mira.y=0;ra={fase:'saque',t0:S.t,ts:S.t,saq:me,toq:[0,0],ult:null,ofe:null,golpes:0,carga:null};b.en=me;plan=null;control()};
// t título · x explicación · c resumen mientras juegas · v grupo de botones · k botón que brilla · n veces · arma() · va(): 1 bien, 0 sigue, texto = qué falló
const TUT=[
 {t:'Moverte',x:'Usa la palanca de la izquierda. Llega a los tres círculos.',xk:'Usa las flechas o WASD. Llega a los tres círculos.',c:'Llega al círculo',v:'def',k:'pal',n:3,
  arma(){const q=[[-3,2.2],[-6.6,-2.2],[-2.2,-2.4]][tut.h];if(tut.h){const m=tut.me;pone(m,tut.px,tut.py)}tut.bl={x:q[0],y:q[1],r:.6};yo.ayuda=0},va(){const m=tut.me;tut.px=m.x;tut.py=m.y;return hyp(m.x-tut.bl.x,m.y-tut.bl.y)<.65?1:0}},
 {t:'Recibir',x:'Un aro blanco se cierra sobre la pelota. Cuando esté chiquito, toca Recibir. Tu jugador se acomoda solo.',xk:'Un aro blanco se cierra sobre la pelota. Cuando esté chiquito, pulsa Z. Tu jugador se acomoda solo.',c:'Toca Recibir cuando se cierre el aro',v:'def',k:'a',n:2,
  arma(){viene(-6+rnd(.6),tut.h?-1.3:1.2,4.5,.5)},va(){return mio('recibe')?1:tut.cae!==null?'Te faltó tocar Recibir a tiempo':0}},
 {t:'Tirarte al piso',x:'Si la pelota cae lejos, no hay otro botón: toca Recibir cuando vaya a caer y se tira solo.',xk:'Si la pelota cae lejos, no hay otra tecla: pulsa Z cuando vaya a caer y se tira solo.',c:'Toca Recibir justo antes de que caiga',v:'def',k:'a',n:1,
  arma(){yo.ayuda=0;pone(tut.me,-5.4,-1);viene(-5.2,1.15,3.7,.5)},va(){return mio('recibe')?1:tut.cae!==null?'Tócalo un poquito antes de que caiga':0}},
 {t:'Colocar',x:'Con la palanca escoges a quién: el del triángulo amarillo la recibe. Toca Colocar cuando se cierre el aro. Sin moverla, va rápida al más cercano. En el partido también verás Rematar: sirve para atacar por sorpresa.',xk:'Con las flechas escoges a quién: el del triángulo amarillo la recibe. Pulsa X cuando se cierre el aro. Sin tocarlas, va rápida al más cercano.',c:['Palanca a la derecha y toca Colocar','Palanca a la izquierda y toca Colocar','No muevas la palanca y toca Colocar'],v:'pase',k:'b',n:3,
  arma(){const{me,co,A}=tut;pone(me,-1.7,-.8);pone(co,-5.4,1.6,.4);b.en=null;Object.assign(b,{x:-5.1,y:1.5,z:1});ra.toq=[1,0];ra.ult={e:A,p:co,tipo:'recibe'};co.tg=S.t;lanza(globo(b,{x:-1.1,y:.2,z:2.1},4.4,.8));trasToque();if(plan)plan.ced=true},
  va(){return mio('pase')?!(Math.max(inp.pa,inp.pb)>tut.ini)?'Toca Colocar':plan&&plan.op===['2','4','3'][tut.h]?1:['Era a la derecha','Era a la izquierda','Esta vez suelta la palanca'][tut.h]:tut.cae!==null?'Toca Colocar cuando se cierre el aro':0}},
 {t:'Saltar y rematar',x:'Es el mismo botón. Un toque de Rematar salta. Arriba, otro toque y ¡puf!, le pegas duro.',xk:'Es la misma tecla. Espacio salta. Arriba, Espacio otra vez y ¡puf!, le pegas duro.',c:'Rematar para saltar y Rematar otra vez arriba',v:'atq',k:'d',n:2,
  arma:atacaTuto,va(){return mio('remate')?ra.flojo?tut.me.z>.05?'Te faltó el segundo toque arriba':'Toca Rematar para saltar':1:mio('finta')?'Esa fue la finta. Usa el botón grande':tut.cae!==null?'Toca Rematar cuando la pelota esté bajando':0}},
 {t:'Apuntar el remate',x:'Cuando estés en el aire, inclina la palanca hacia donde la quieres. Mándala a los círculos del otro lado.',xk:'Cuando estés en el aire, apunta con las flechas. Mándala a los círculos del otro lado.',c:'En el aire, palanca hacia el círculo y Rematar',v:'atq',k:'d',n:2,
  arma(){atacaTuto();pone(tut.r1,6,-W-1.6,99);pone(tut.r2,6,W+1.6,99);tut.bl={x:5.8,y:tut.h?-2.3:2.3,r:1.3}},va(){if(!mio('remate')||tut.cae===null)return tut.cae!==null?'Salta y pégale arriba':0;return b.y*tut.bl.y>.3?1:'Fue al otro lado. Inclina la palanca cuando ya estés arriba'}},
 {t:'Relámpago',x:'La jugada más dura. No muevas la palanca: tu compañero corre y salta antes del pase. Toca Colocar justo cuando esté en el aire y le llega directa.',xk:'La jugada más dura. No toques las flechas: tu compañero corre y salta antes del pase. Pulsa X justo cuando esté en el aire y le llega directa.',c:'Colocar justo cuando tu compañero salte',v:'def',k:'b',n:1,
  arma(){TUT.find(q=>q.t==='Colocar').arma();},
  va(){return mio('pase')?plan&&plan.rayo?1:tut.me&&Math.max(inp.pa,inp.pb)>tut.ini?'Muy pronto: espera a que salte':'Toca Colocar cuando salte':tut.cae!==null?'Toca Colocar cuando salte':0}},
 {t:'El corto',x:'Ahora saltas tú primero. Cuando Saltar brille, tócalo: el colocador te la pasa en el aire. Enseguida toca Rematar.',xk:'Ahora saltas tú primero. Justo antes de que coloquen, pulsa C: te la pasan en el aire. Enseguida pulsa Espacio.',c:'Saltar cuando brille y enseguida Rematar',v:'atq',k:'c',n:1,
  arma(){const{me,co,A}=tut;pone(me,-3.2,1.7);pone(co,-1.5,-.6);b.en=null;Object.assign(b,{x:-5.1,y:1.5,z:1});ra.toq=[1,0];ra.ult={e:A,p:me,tipo:'recibe'};me.tg=S.t;lanza(globo(b,{x:-1.1,y:-.3,z:2.1},4.4,.8));trasToque();if(plan)plan.ced=true},
  va(){return mio('remate')||mio('finta')?ra.rayo&&!ra.flojo?1:ra.rayo?'Te faltó Rematar estando arriba':'Salta antes, cuando el botón brille':tut.cae!==null?'Toca Saltar y enseguida Rematar':0}},
 {t:'Finta',x:'Si te tapan con el bloqueo, engáñalos: toca Finta y la dejas caer suave por detrás.',xk:'Si te tapan con el bloqueo, engáñalos: pulsa X y la dejas caer suave por detrás.',c:'Toca Finta cuando la pelota esté bajando',v:'atq',k:'b',n:1,
  arma(){atacaTuto();const r=tut.r1;pone(r,.5,plan.y);r.saltaA=plan.t-.33;r.noSalta=false;tut.B.blq=[r]},va(){return mio('finta')?1:mio('remate')?'Ese fue el remate. Usa Finta':tut.cae!==null?'Toca Finta cuando la pelota esté bajando':0}},
 {t:'Bloquear',x:'Ellos arman su jugada y tu jugador ya se pone enfrente. Tú solo toca Bloquear cuando el rematador salte: brincas en ese instante.',xk:'Ellos arman su jugada y tu jugador ya se pone enfrente. Tú solo pulsa Espacio cuando el rematador salte: brincas en ese instante.',c:'Toca Bloquear cuando el rematador salte',v:'def',k:'d',n:1,
  arma(){const{me,co,r1,r2,B}=tut;pone(r1,4.9,2.1);pone(r2,1.5,-.4);pone(me,-.7,.4);pone(co,-6,0,99);tut.A.blq=[];tut.y=.4;tut.sal=0;
   b.en=null;Object.assign(b,{x:4.6,y:2,z:1});ra.toq=[0,1];ra.ult={e:B,p:r1,tipo:'recibe'};r1.tg=S.t;lanza(globo(b,{x:1.2,y:-.2,z:2.1},4.2,.6));trasToque()},
  va(){const{me:m,r1,r2}=tut,u=ra.ult,q=plan;
   if(q&&q.tipo==='pase'&&q.p===r2&&q.t-S.t<.02)ponen(r1,r2,'2');         // la coloca siempre al mismo
   if(m.aire){if(!tut.sal){tut.sal=S.t;tut.pr=plan&&plan.tipo==='ataque'?plan.t-S.t:9}}
   else if(!tut.visto){const y=plan&&plan.tipo==='ataque'?plan.y:.4;tut.y+=clamp(y-tut.y,-.03,.03);Object.assign(m,{x:-.7,y:tut.y,vx:0,vy:0})}   // enfrente del rematador, solo
   if(u.tipo==='bloqueo'&&u.p===m)return 1;
   if(u.tipo==='remate'&&!tut.visto)tut.visto=1;
   if(tut.visto&&b.x<-1.3||tut.cae!==null)return!tut.sal?'Toca Bloquear cuando el rematador salte':tut.pr>.42?'Muy pronto: espera a que salte el rematador':'Un poquito antes: cuando el rematador salte';
   return 0}},
 {t:'Saque normal',x:'Mantén Normal: la aguja se mueve. Suelta en el verde, que aquí es ancho: es el saque seguro. Con la palanca apuntas.',xk:'Mantén Z: la aguja se mueve. Suelta en el verde, que aquí es ancho: es el saque seguro. Con las flechas apuntas.',c:'Mantén Normal y suelta en el verde',v:'saque',k:'a',n:1,arma:saqueTuto,va:fueSaque('normal')},
 {t:'Saque flotante',x:'El verde es finito. Si le das, cae donde apuntaste, temblando y sin marca en el piso: nadie sabe si va fuera.',xk:'Con C. El verde es finito. Si le das, cae donde apuntaste, temblando y sin marca en el piso: nadie sabe si va fuera.',c:'Mantén Flotante y suelta en el verde',v:'saque',k:'c',n:1,arma:saqueTuto,va:fueSaque('flota')},
 {t:'Saque remate',x:'El más duro: la lanzas, saltas y le pegas. En el verde sale como un cañón; en el rojo se te va.',xk:'El más duro, con Espacio: la lanzas, saltas y le pegas. En el verde sale como un cañón; en el rojo se te va.',c:'Mantén Remate y suelta en el verde',v:'saque',k:'d',n:1,arma:saqueTuto,va:fueSaque('salto')},
 {t:'¡Ya sabes jugar!',x:'Tu equipo tiene tres toques para pasarla. En 3x3 y 6x6, toca Rematar antes de que coloquen y le pides la pelota al colocador.',c:'',v:'def',n:0}];
function abreTuto(){
  if(S.red)return;audio();pref.tuto=1;guarda();tut={i:0,h:0,f:'lee'};
  S.dif=1;S.largo=0;S.parciales=[];S.listo=false;vistas={};pisA='';yo.eq=0;yo.puesto=0;us=[yo];
  nuevo(false,{fmt:'playa',tuto:true,he:soyYo()?heroe():null,ros:[[miPj()],null]});control();leccion(0);entraCancha();$('salir').textContent='Salir del tutorial';
}
function cierraTuto(){if(!tut)return;tut=null;$('tutC').hidden=$('tutB').hidden=true;$('marca').hidden=false;document.querySelectorAll('.luz').forEach(n=>n.classList.remove('luz'))}
function leccion(i){bots.clear();tut.i=i;tut.h=0;tut.f='lee';escenaTuto();const q=TUT[i];if(q.n)q.arma();pintaTuto()}
function sigLec(){       // la que sigue: del tutorial completo o de la lista de una práctica de la historia
  const h=tut.his;if(!h){leccion(tut.i+1);return}const k=h.l.indexOf(tut.i)+1;if(k<h.l.length){leccion(h.l[k]);return}
  const i=h.i;tut.f='lee';setTimeout(()=>{hisHecho(i);hisVa(his.sig)},0)}
function pintaTuto(){
  const q=TUT[tut.i],lee=tut.f==='lee',ult=!q.n;$('marca').hidden=true;$('tutC').hidden=!lee;$('tutB').hidden=lee;pintaBots();
  document.querySelectorAll('.luz').forEach(n=>n.classList.remove('luz'));
  const n=q.k==='pal'?$('pal'):q.k&&$('b'+'abcd'.split('').find(z=>BOT[q.v][z]&&BOT[q.v][z][0]===q.k));if(n)n.classList.add('luz');
  if(lee){$('tutN').textContent=ult?'':tut.his?`${tut.his.l.indexOf(tut.i)+1} de ${tut.his.l.length}`:`${tut.i+1} de ${TUT.length-1}`;$('tutT').textContent=q.t;$('tutX').textContent=!tac()&&q.xk||q.x;$('tutG').textContent=ult?'¡A jugar!':'Probar';$('tutS').textContent=ult?'Repetir':tut.his?'Salir':'Saltar tutorial'}
  else $('tutP').textContent=(q.n>1?`${Math.min(tut.h+1,q.n)}/${q.n}  `:'')+(Array.isArray(q.c)?q.c[Math.min(tut.h,q.c.length-1)]:q.c);
}
function dale(){if(!tut)return;if(!TUT[tut.i].n){inicio();return}tut.f='haz';aviso('');if(document.activeElement)document.activeElement.blur();pintaTuto()}
function pasoTuto(){            // corre dentro de la simulación
  const q=TUT[tut.i];
  if(tut.f==='haz'){const v=q.va();if(!v)return;tut.t=S.t;
    if(v===1){tut.f='ok';tut.h++;son('pito');aviso(tut.h<q.n?'¡Bien!':['¡Eso es!','¡Así mismo!','¡Perfecto!'][tut.i%3])}
    else{tut.f='mal';aviso(OTRA,v)}
  }else if(S.t-tut.t>(tut.f==='ok'?q.k==='pal'?.35:1.3:1.9)){
    aviso('');if(tut.f==='ok'&&tut.h>=q.n){sigLec();return}
    tut.f='haz';escenaTuto();q.arma();pintaTuto();
  }
}

/* ---------- Pantallas ---------- */
const CAPAS=['his','esc','tut','ini','nums','tor','lig','entr','entO','onl','sala','cue','cre','ayu','pau','fin','giro'];
function ver(q){for(const i of CAPAS)$(i).hidden=i!==q;$('hud').hidden=q!=='';if(q==='onl')listaSalas()}
const guarda=()=>{try{localStorage.setItem('remate6x6',JSON.stringify(pref))}catch{}};
const miPj=()=>pref.pj===7?1:clamp(pref.pj|0,0,3);
const nombre=()=>corto(pref.nom)||'Jugador';
const el=(t,o={},...h)=>{const n=Object.assign(document.createElement(t),o);n.append(...h);return n};
// cada ajuste es un botón que pasa al valor siguiente
const AJ={
 dif:{n:'Rival',v:()=>['Fácil','Normal','Difícil']},
 largo:{n:'Partido',v:()=>LARGO}};
const todoEq=()=>pref.fmt==='seis'&&pref.pj===7;
function cara(p,e,t=132){const c=document.createElement('canvas');c.width=c.height=t;const g0=c.getContext('2d'),r=t*.27,x=t/2,y=t*.42;
  const im=RETR[p.cab];if(im){c.width=t;const pon=()=>g0.drawImage(im,0,0,t,t);im.complete&&im.naturalWidth?pon():im.addEventListener('load',pon,{once:true});return c}
  g0.fillStyle=p.rol==='LIB'?e.lib:e.cam;g0.beginPath();g0.ellipse(x,t*1.08,t*.4,t*.34,0,0,7);g0.fill();g0.fillStyle=tono(p.piel,.76);g0.beginPath();g0.roundRect(x-r*.4,y+r*.5,r*.8,r*1.1,r*.3);g0.fill();cabezaDib(g0,x,y,r,p,.3,.95,-.9,'listo');return c}
function pintaUni(){
  $('uniC').replaceChildren(...UNI.map((u,i)=>{const n=el('button',{ariaLabel:'Uniforme '+u[0].toLowerCase(),title:u[0],onclick(){pref.uni=i;visteUni();guarda();Object.assign(S.eq[0],{cam:EQ[0].cam,sho:EQ[0].sho,lib:EQ[0].lib});creJug();pintaUni()}});n.style.background=`linear-gradient(${u[1]} 0 66%,${u[1]===u[2]?u[3]:u[2]} 66%)`;n.setAttribute('aria-pressed',(pref.uni|0)===i);return n}));
}
/* Tu jugador, de espaldas y con la pelota, en la pantalla de inicio. Se dibuja una vez y se guarda; si creaste uno en la historia, sale ese. */
let heK='';
function verHeroe(p){
  const n=$('heroV');if(!en3()){n.replaceChildren();heK='';return}const e=EQ[0],k=[p.n,p.num,p.est,p.pc,p.piel,p.fem,altV(p),p.cab,p.gr,e.cam,e.sho,e.lib].join();if(k===heK&&n.firstChild)return;n.replaceChildren();      // que no se quede a la vista el de antes
  clearTimeout(verHeroe.t);verHeroe.t=setTimeout(()=>{if($('ini').hidden||!en3()||S.modo!=='demo')return;try{
    const a={...p,menu:1,i:0,s:-1,x:0,y:0,z:0,vx:0,vy:0,vz:0,fase:0,aire:false,caido:0,esp:0,pose:'listo',pt:-9,man:0,mano:null,cara:0,J:null,JV:null,vo:0},w=520,h=900,al=altV(p);
    const f=R3.figura({w,h,ac:[{p:a,e:{...e},J:JF('menu'),x:0,y:0,z:0,g:.38,k:al/1.85,ge:0,mi:[6,-3,2.4]}],c:enF(0,-.06,2.75,0,al*.86,al*.655,34),pel:[-.02,-.3*al/1.85,.98*al/1.85],luz:[.8,.7],tono:'#ffc46b',filo:9});
    if(f){heK=k;f.setAttribute('aria-hidden','true');n.replaceChildren(f)}}catch(e){console.warn('menú',e)}},60)}
function pintaIni(){
  const q_=soyYo()?heroe():EQ[0].j[miPj()],r_=ranD(mis.pt|0),a_=RAN[r_][1],b_=RAN[r_+1]?RAN[r_+1][1]:a_+1;
  $('aj_pj').lastElementChild.textContent=todoEq()?'Todo el equipo':q_.ap;$('avaR').textContent='Rango '+RAN[r_][0];$('avaB').style.width=clamp(((mis.pt|0)-a_)/(b_-a_),.04,1)*100+'%';
  {const c=cara(q_,EQ[0]);c.id='avaC';$('avaC').replaceWith(c)}verHeroe(q_);
  document.querySelectorAll('.modo[data-f]').forEach(q=>q.setAttribute('aria-pressed',q.dataset.f===pref.fmt));
  for(const k in AJ){const v=AJ[k].v(),n=$('aj_'+k);n.lastElementChild.textContent=v[Math.min(v.length-1,pref[k]|0)];n.disabled=v.length<2}
}
for(const k in AJ)$('aj_'+k).onclick=()=>{pref[k]=((pref[k]|0)+1)%AJ[k].v().length;guarda();pintaIni()};
document.querySelectorAll('.modo[data-f]').forEach(q=>q.onclick=()=>{if(pref.fmt===q.dataset.f)return;pref.fmt=q.dataset.f;guarda();pintaIni();nuevo(true);camara()});
mudo=pref.mudo;visteUni();$('eqn').value=pref.eqn||'';$('eqn').oninput=()=>{pref.eqn=corto_($('eqn').value);visteUni();guarda()};
function ctls(){const t=tac(),f=t?[['Palanca','Mueve a tu jugador. En el aire, y al sacar, apunta'],['Al sacar','Normal, flotante o remate: mantén y suelta en el verde'],['Defensa','Recibir, Colocar y Bloquear. Si la pelota está lejos, Recibir se tira solo. Bloquear salta en cuanto lo tocas, y en el aire la palanca mueve tus manos a un lado'],['Ataque','Saltar: si estás en el aire cuando colocan, te la pasan directa. Rematar: un toque salta y otro toque le pega. Finta la deja caer detrás del bloqueo. Antes de que coloquen, Rematar pide la pelota']]:[['Flechas o WASD','Mueven a tu jugador. En el aire, y al sacar, apuntan'],['Z o J','Recibir, y tirarse si la pelota está lejos. Al sacar: saque normal'],['X o K','Colocar. En el ataque: finta'],['C o L','Saltar en el ataque. Al sacar: flotante'],['Espacio','Saltar, y otra vez para rematar; antes de que coloquen, pide la pelota. En defensa, salta a bloquear, y en el aire las flechas mueven tus manos. Al sacar: saque remate'],['1 a 4','Elegir a quién colocar'],['Esc','Pausa']];
  $('ctl').innerHTML=f.map(([a,c])=>`<dt>${a}</dt><dd>${c}</dd>`).join('')}
function entraCancha(){ver('');cierraDuelo();pausa=false;red.corte=false;fx.conf=[];fx.txt=[];aviso('');hudMarca();camara();hudVivo();gira();$('salir').textContent=S.red?'Salir de la sala':S.his||tut&&tut.his?'Volver a la historia':'Salir al inicio';if(document.activeElement)document.activeElement.blur()}
/* Presentación al empezar un partido de liga o de torneo: los dos equipos frente a frente, cada uno con la cara de un jugador.
   Los paneles entran de golpe, los nombres caen letra a letra, el VS pega y al final se abren y aparece la cancha. El saque espera. */
const DUELO=3.7;let dueT=[];
function cierraDuelo(){dueT.forEach(clearTimeout);dueT=[];$('duelo').hidden=true;$('duelo').replaceChildren()}
function duelo(tx,oro){
  cierraDuelo();const D=$('duelo'),k=Math.min(2,DPR);if(S.red!=='cli')ra.t0=S.t+DUELO-.7;
  const panel=(i,c)=>{
    const e=S.eq[i],n=el('div',{className:'du '+c,style:`--e:${e.cam};--o:${tono(e.cam,.55)}`}),nom=el('b',{});nom.setAttribute('aria-label',e.nom);let t=0;
    for(const w of e.nom.split(' ')){const g_=el('span',{});for(const l of w){const x=el('u',{textContent:l});x.style.animationDelay=(.42+i*.12+t++*.035).toFixed(3)+'s';g_.append(x)}nom.append(g_,' ')}
    n.innerHTML=`<div class="ret"></div><div class="vel"></div><div class="tx"><svg viewBox="-21 -26 42 52" aria-hidden="true">${escudo(i?S.tor.rv:0,0,0)}</svg></div>`;n.lastChild.append(nom);return n};
  const A=panel(1,'a'),B=panel(0,'b'),vs=el('div',{className:'gol'});
  vs.innerHTML='<em></em><em></em>'+Array.from({length:16},(_,i)=>`<s style="--g:${i*22.5+(i*37%11)}deg;--l:${26+i*29%24}vw;--w:${.03*(i%4)}s"></s>`).join('')+(oro?COPA:'')+'<i>VS</i>';
  D.className=oro?'oro':'';D.replaceChildren(A,B,el('div',{className:'destello'}),vs,el('p',{textContent:tx}));D.hidden=false;
  // las dos caras, una detrás de otra para no trabar el teléfono
  const caras=[[0,B],[1,A]],pinta=()=>{const c=caras.shift();if(!c||D.hidden)return;const[i,n]=c,e=S.eq[i],p=!i&&yo.ctl||e.zon.slice().sort((a,b)=>b.atk-a.atk)[0],w=Math.min(VW,640),h=Math.min(w*1.05,VH*.56),fo=document.createElement('canvas');if(!p)return pinta();
    fo.width=w*k;fo.height=h*k;fondoLuce(fo.getContext('2d'),fo.width,fo.height,e.cam,i?.7:.3);const pon=o=>{n.firstChild.replaceChildren(o);n.classList.add('ya');pinta()};
    if(en3())R3.retrato({p,fondo:fo,lado:i?1:-1,J:LUJ,k:altV(p)/1.85*(S.n<6?1.3:1.14),ge:i?6:3,listo:pon});else{caraPlana(fo,e,p,i);pon(fo)}};
  pinta();son_('salto');
  dueT=[setTimeout(()=>son_('bloqueo'),380),setTimeout(()=>{son_('remate');if(oro)son_('publico')},860),setTimeout(()=>son_('salto'),(DUELO-.5)*1000),setTimeout(cierraDuelo,DUELO*1000)];
}
const txLiga=l=>`Liga, ${DIV[l.d]}. Jornada ${l.j+1} de 7`,dueloTor=()=>duelo('Torneo. '+(S.tor.te?'Tercer lugar':S.tor.r===3?'¡Gran final!':RON[S.tor.r]),S.tor.r===3);
const elencoRival=()=>{const v=[0,1,2,3].sort(()=>Math.random()-.5);if(S.dif===2)v.unshift(...v.splice(v.indexOf(3),1));return v.slice(0,FMT[pref.fmt].n)};      // en difícil siempre juega Víctor
function empieza(q,rev,to){
  if(S.red==='host'){S.red=null;S.modo='demo';inicio(true);ver('sala');mandaSala();publica();pintaSala();return}
  const he=(q&&q.eq?q.he:to==='he'||soyYo())?heroe():null;if(to==='he')to=false;if(q&&q.he&&!he)q=null;
  usaTor(TG);usaLig(LG);q=q&&q.eq?q:null;let lg=q?q.to===2:to==='lig';if(lg&&(!lig||lig.fin)){lg=false;q=null}if(lg||to==='lig')to=false;else if(q)to=!!q.to;if(to&&(!tor||tor.fin)){to=false;q=null}audio();if(q)pref.fmt=q.fmt;else if(lg)pref.fmt=lig.f;else if(to)pref.fmt=tor.f;S.dif=q?q.dif:lg?1:to?[0,1,1,2][tor.r]:pref.dif;S.largo=q?q.largo:lg?0:to?(tor.r===3?1:0):pref.largo;S.parciales=q?q.par:[];S.listo=false;vistas={};pisA='';
  yo.eq=0;yo.ayuda=AYUDA;yo.puesto=q?q.pu:he?pref.fmt==='seis'?HSIT[he.rol]:0:todoEq()?null:pref.fmt==='seis'?miPj():0;us=[yo];nuevo(false,{tor:lg?{r:nivL(),rv:rivL(),lig:1}:to&&sTor(),he,riv:!to&&!lg&&S.dif===2?15:0,ros:q?q.ros:rev?rev:pref.fmt==='seis'?null:[[he?HSIT[he.rol]:miPj()],elencoRival()]});S.listo=true;
  if(q){S.set=q.set;S.saca=q.saca;S.saca0=q.saca0;S.eq.forEach((e,i)=>{const o=q.eq[i];e.pts=o.pts;e.sets=o.sets;e.orden=o.orden;e.j.forEach((p,k)=>Object.assign(p.est2,o.est[k]))});if(TAC[q.tac])S.eq[1].tac=q.tac;formar();yaAcabo(q.fin);if(q.fin)guardaPartido()}else borraPartido();
  entraCancha();if(S.tor&&!q)lg?duelo(txLiga(lig)):dueloTor()}
function inicio(q){limpio();cierraDuelo();if(q!==true)cierraRed();S.parciales=[];S.red=null;nuevo(true);ver('ini');pausa=false;camara();ofrece();pintaIni()}
const irse=()=>{const h=S.his||tut&&tut.his;inicio();if(h)abreHis()};
// Parar el juego suelta el saque a medias: al volver se empieza a cargar otra vez, con otro ritmo
function sueltaSaque(){if(S.red||ra.fase!=='saque'||ra.saq.u!==yo)return;ra.carga=null;for(const k of'abcd')yo.inp[k]=false;ra.ts=S.t}
function pon(v){if(v)sueltaSaque();pausa=v&&!S.red;if(v)limpio();$('pau').hidden=!v;$('pauT').textContent=S.red?'Menú':'Pausa';$('son').textContent='Sonido: '+(mudo?'no':'sí');if(v)$('seguir').focus({preventScroll:true});else if(document.activeElement)document.activeElement.blur()}
/* Tus números: se guardan en el teléfono. h = últimos partidos [hora, modo, rival, ganaste, marcador, ronda del torneo o -1, en línea]. */
const DN='remate-numeros';let mis={pj:0,g:0,ra:0,me:0,r:0,b:0,a:0,d:0,km:0,mp:0,pt:0,h:[]};try{const q=JSON.parse(localStorage.getItem(DN)||'null');if(q&&Array.isArray(q.h)){for(const k in mis)if(k!=='h'&&isFinite(q[k]))mis[k]=+q[k];mis.h=q.h.filter(v=>Array.isArray(v)&&isFinite(v[0])&&FMT[v[1]])}}catch{}
let ranT='';
function anota(w){
  const g=w.i===0,v=yo.puesto===null?S.eq[0].j:[S.eq[0].j[yo.puesto]].filter(Boolean),s=k=>v.reduce((a,p)=>a+(p.est2[k]||0),0),pu=s('r')+s('b')+s('a');
  mis.pj++;if(g){mis.g++;mis.ra++;mis.me=Math.max(mis.me,mis.ra)}else mis.ra=0;for(const k of'rbad')mis[k]+=s(k);mis.mp=Math.max(mis.mp,pu);ranT=sumaRango(g);const km=S.km||0,rec=km>mis.km&&mis.km>0;mis.km=Math.max(mis.km,km);
  mis.h.unshift([Date.now(),S.fmt,S.eq[1].nom,g?1:0,S.parciales.map(q=>q.join('-')).join(' '),S.tor?S.tor.lig?-2:S.tor.r:-1,S.red?1:0]);mis.h=mis.h.slice(0,20);try{localStorage.setItem(DN,JSON.stringify(mis))}catch{}return rec}
/* Rango: puntos que suben al ganar, más cuanto más duro es el rival. Al perder bajan un poco, pero nunca bajas de rango. */
const RAN=[['Novato',0,'#b9c4c6'],['Bronce',100,'#d08a4e'],['Plata',250,'#d5dde2'],['Oro',450,'#ffd23c'],['Platino',700,'#7fe0d4'],['Diamante',1000,'#8fc4ff'],['Leyenda',1400,'#ff8a5c']];
const ranD=p=>{let i=0;while(RAN[i+1]&&p>=RAN[i+1][1])i++;return i};
function sumaRango(g){const a=mis.pt|0,r=ranD(a),v=S.red?20:S.tor?14+S.tor.r*7:[8,16,26][S.dif];mis.pt=g?a+v:Math.max(RAN[r][1],a-8);const n=ranD(mis.pt);return n>r?`¡Subes a ${RAN[n][0]}!`:`${mis.pt>=a?'+':'−'}${Math.abs(mis.pt-a)} puntos. Rango ${RAN[n][0]}`}
function pintaRan(){const p=mis.pt|0,i=ranD(p),s=RAN[i+1],n=$('nuR'),q=el('i'),u=el('u',{},q);q.style.width=(s?(p-RAN[i][1])/(s[1]-RAN[i][1])*100:100)+'%';q.style.background=RAN[i][2];const t=el('b',{textContent:RAN[i][0]});t.style.color=RAN[i][2];n.replaceChildren(t,el('span',{textContent:s?`${p} puntos. Faltan ${s[1]-p} para ${s[0]}`:`${p} puntos. Es el rango más alto`}),u)}
function pintaNums(){
  pintaRan();
  const c=(n,t)=>el('div',{className:'nu'},el('b',{textContent:n}),el('span',{textContent:t}));
  $('nuG').replaceChildren(c(mis.pj,'partidos'),c(mis.pj?Math.round(mis.g/mis.pj*100)+'%':'–','ganados'),c(mis.me,'mejor racha'),c(pref.copas|0,'copas'),c(mis.r,'puntos de remate'),c(mis.b,'bloqueos'),c(mis.a,'ases'),c(mis.mp,'más puntos en un partido'),c(mis.km||'–','km/h, tu remate más duro'));
  $('nuH').replaceChildren(...(mis.h.length?mis.h.map(([t,f,r,g,m,to,red])=>{const d=new Date(t);return el('div',{className:'hi'+(g?' g':'')},el('b',{textContent:g?'Ganaste':'Perdiste'}),el('span',{textContent:`${corto(r)}, ${FMT[f]?FMT[f].nom:''}${to>=0?', '+RONC[to].toLowerCase()+' del torneo':to===-2?', liga':''}${red?', en línea':''}`}),el('small',{textContent:m+'  ·  '+d.getDate()+'/'+(d.getMonth()+1)}))}):[el('p',{className:'nada',textContent:'Juega tu primer partido y aquí verás cómo te fue.'})]))}
function final(w){
  if(!S.red&&!S.his)borraPartido();limpio();if(S.red==='host'){red.fin=[w.i,S.parciales,S.eq.map(e=>e.j.map(p=>[p.est2.r,p.est2.b,p.est2.a]))];red.t&&red.t.manda(foto())}
  ranT='';const rec=S.red==='cli'&&!(red.sala&&S.eq[0].j[yo.puesto]&&S.eq[0].j[yo.puesto].nom)||S.meta?false:anota(w);$('finX').textContent='Ir al inicio';
  ver('fin');$('finT').textContent=w.i===0?'¡Ganaste el partido!':'Ganan los '+w.nom;$('otra').hidden=S.red==='cli';$('otra').textContent='Revancha';if(S.tor&&S.tor.lig){const p=S.red==='cli'?'':cierraLiga(w.i===0);$('finT').textContent=w.i===0?'¡Tres puntos más!':'Ganan los '+w.nom;$('otra').textContent=p;}else if(S.tor){const r=S.tor.r;if(S.red!=='cli')cierraTorneo(w.i===0);else if(r===3&&w.i===0){pref.copas=(pref.copas|0)+1;guarda()}const te=S.tor.te;$('finT').textContent=te?w.i?'Cuarto lugar':'¡Tercer lugar!':w.i?r===3?'Segundo lugar':r===2?'Vas por el tercer lugar':'Fuera en '+RONL[r]:r===3?'¡Campeón del torneo!':'¡Pasas a '+RONL[r+1]+'!';$('otra').textContent=te||r===3||w.i&&r<2?'Ver el torneo':'Seguir el torneo'}$('finS2').hidden=S.red!=='host'||!!S.tor;
  $('finP').textContent=S.parciales.map(q=>q.join(' – ')).join('  ·  ')+(rec?`. ¡Récord: remate a ${S.km} km/h!`:S.km?`. Tu remate más duro: ${S.km} km/h`:'')+(S.red!=='cli'?'':S.tor&&S.tor.lig?'. Quien creó la sala lleva a todos a la siguiente jornada.':S.tor?S.tor.te||S.tor.r===3||w.i&&S.tor.r<2?'. Quien creó la sala puede empezar otro torneo.':'. Quien creó la sala lleva a todos a la siguiente ronda.':'. La revancha la pide quien creó la sala.');
  $('finR').textContent=ranT;$('finR').hidden=!ranT;
  const js=S.eq.flatMap(e=>e.j.map(p=>({p,e,t:p.est2.r+p.est2.b+p.est2.a}))).sort((a,c)=>c.t-a.t).slice(0,innerHeight<480?3:5);
  const f=(c,...x)=>el('tr',{},...x.map(q=>el(c,{},q)));
  $('finS').replaceChildren(el('table',{},f('th','Mejores','Rem.','Bloq.','Ases'),...js.map(({p,e})=>{const c=el('i'),n=el('b',{},c,p.nom||p.n);c.style.background=e.cam;return f('td',n,String(p.est2.r),String(p.est2.b),String(p.est2.a))})));
  if(S.his)hisFin(w.i===0);if(w.i===0)confeti();cuSube(true);
}
/* --- en línea --- */
function diOnl(t){$('onlT').textContent=t||''}
let lt=0;
async function listaSalas(){
  clearTimeout(lt);const L_=$('lista');$('nom').value=pref.nom||'';
  const m=await medio();if($('onl').hidden)return;$('onlNo').hidden=!!m;$('onlSi').hidden=!m;if(!m)return;
  const v=(await m.salas()).filter(q=>q&&FMT[q.fmt]&&q.l>0&&/^[A-Z]{4}$/.test(q.c)).slice(0,12);red.lista=v;if($('onl').hidden)return;
  const en=q=>({'*':'Entrenamiento de ','+':'Torneo de ','#':'Liga de '})[String(q.n)[0]]||'';   // * delante del nombre: entrenamiento; +: torneo; #: liga
  L_.replaceChildren(...(v.length?v.map(q=>el('button',{className:'fila',onclick:()=>entraSala(q.c)},el('b',{textContent:FMT[q.fmt].nom}),el('span',{textContent:en(q)+corto(q.n)}),el('small',{textContent:q.l+(q.l===1?' puesto libre':' puestos libres')}))):[el('p',{className:'nada',textContent:'No hay salas abiertas ahora mismo. Crea una y pásale el código a tu gente.'})]));
  lt=setTimeout(listaSalas,4000);
}
function pintaSala(){
  const s=red.sala;if(!s||$('sala').hidden)return;const soy=red.host,F=FMT[s.fmt],d=donde(miId),p6=['Colocador','Lateral','Central','Opuesto','Lateral 2','Central 2','Líbero'];
  $('salaC').textContent=red.cod;{const n=s.en&&EJ[s.en.d];$('salaF').textContent=s.to?`Torneo ${F.nom}, ${s.to.fin?'terminado':RONT(s.to).toLowerCase()}`:s.li?`Liga ${F.nom}, ${DIV[s.li.d]}, ${s.li.fin?'temporada terminada':`jornada ${s.li.j+1} de 7`}`:n?`Entrenamiento: ${n.t}, ${F.nom}`:F.nom+', '+LARGO[s.largo?1:0].toLowerCase();$('salaLar').textContent=s.to?'Torneo nuevo':s.li?'Empezar de cero':n?'Cambiar ejercicio':'Cambiar partido'}$('salaCam').hidden=$('salaLar').hidden=$('arranca').hidden=!soy;$('arranca').textContent='Empezar';
  if(s.to&&soy){const cero=s.to.r===0&&!s.to.fin;$('salaCam').hidden=!cero;$('salaLar').hidden=cero||!!s.to.fin;$('arranca').textContent=s.to.fin?'Empezar otro torneo':'Jugar contra '+nomT(rivalT())}
  if(s.li&&soy){const f=!!s.li.fin;$('salaCam').hidden=f||s.li.j>0;$('salaLar').hidden=f||!s.li.j&&!s.li.d;$('arranca').textContent=f?'Siguiente temporada':'Jugar contra '+nomT(rivL())}
  $('salaE').textContent=soy?(libres()?'Los puestos vacíos los juegan bots.':'Todos listos.'):'Empieza cuando lo diga quien creó la sala.';if(s.to||s.li){const van=Object.keys(s.nom).length;$('salaE').textContent=!d?'El equipo está completo: te quedas mirando.':s.li?.fin?soy?'Pueden seguir juntos la próxima temporada.':'Quien creó la sala puede empezar la próxima temporada.':s.to?.fin?soy?'Puedes empezar otro con la misma gente.':'Quien creó la sala puede empezar otro.':soy&&van<2?'Invita a tu gente: juegan todos en tu equipo.':soy?(libres()?'Los puestos vacíos los juegan bots.':'Todos listos.'):'Empieza cuando lo diga quien creó la sala.'}
  const lado_=s.as.slice(0,s.to||s.li?1:2).map((q,e)=>el('div',{className:'lado l'+e,style:'--l:'+(e?EQ[1].cam:unS()[1])},el('h3',{textContent:e?EQ[1].nom:unS()[0]}),...q.map((id,i)=>{
    const n=el('button',{className:'silla'+(id===miId?' yo':id?' oc':''),disabled:!!id,onclick(){if(soy)mueveA(miId,e,i);else{red.ped=[e,i,++red.qn];mandaYo(true)}}},el('b',{textContent:id?corto(s.nom[id])||'Invitado':'Bot'}),el('small',{textContent:F.n<6&&id?(s.apa&&s.apa[id]?'Su jugador':(EQ[e].j[s.pj&&s.pj[id]|0]||EQ[e].j[0]).ap)+(id===miId?' (tú)':'')+msDe(s,id)+(!(s.apa&&s.apa[id])&&s.as[e].slice(0,i).some(o=>o&&s.pj&&(s.pj[o]|0)===(s.pj[id]|0))?': repetido, le toca otro':''):id===miId?'Tú'+msDe(s,id):id?(F.n===6?p6[i]:'En línea')+msDe(s,id):F.n===6?p6[i]:'Toca para sentarte'}));return n})));
  if(s.to){const c=el('div',{className:'cuadro'});if(s.to.fin)c.append(finT_(s.to));c.append(...cuadroT(s.to),...comoT(s.to));lado_.push(c)}
  if(s.li){const c=el('div',{className:'cuadro liga'}),k=comoL(s.li);if(s.li.fin){const T=el('div',{className:'finT'});s.li.fin==='campeon'?copaL(T):T.textContent=finL(s.li);c.append(T)}c.append(...filasL(s.li));if(k)c.append(el('p',{className:'como_',textContent:k}));lado_.push(c)}
  $('lados').className='n'+(F.n===6?6:F.n)+(s.to||s.li?' deT':'');const tx=lado_.map(q=>q.outerHTML).join('');if(tx!==red.lad){red.lad=tx;$('lados').replaceChildren(...lado_)}
}
$('aj_pj').onclick=()=>{audio();abreCre('ini')};
$('online').onclick=()=>{modoOnl(false);diOnl('');ver('onl')};$('onlX').onclick=()=>{clearTimeout(lt);if(onlEnt==='tor')abreTor();else if(onlEnt==='lig')abreLig();else ver(onlEnt?'entr':'ini')};
$('nom').oninput=()=>{pref.nom=corto($('nom').value);guarda()};
$('crea').onclick=()=>{audio();onlEnt==='tor'?creaSala(null,null,true):onlEnt==='lig'?creaSala(null,null,false,true):creaSala(null,onlEnt&&PE())};$('unir').onclick=()=>{audio();entraSala($('cod').value)};
$('cod').onkeydown=e=>{if(e.key==='Enter')$('unir').click()};
$('rapida').onclick=()=>{audio();const v=(red.lista||[]).filter(q=>!'*+#'.includes(String(q.n)[0])),q=v.find(q=>q.fmt===pref.fmt)||v[0];q?entraSala(q.c):creaSala()};
$('salaCam').onclick=()=>{const k=Object.keys(FMT),s=red.sala;do s.fmt=k[(k.indexOf(s.fmt)+1)%3];while(s.en&&!vale(s.en.d,s.fmt));if(s.to){nuevoTorneo(s.fmt);s.to=tor}if(s.li){nuevaLiga(lig.d,s.fmt,lig.n);s.li=lig}asientos();publica();mandaSala();pintaSala()};
$('salaLar').onclick=()=>{if(red.sala.to||red.sala.li){const n=$('salaLar');if(performance.now()-(n.t0||-9e9)>4000){n.t0=performance.now();n.textContent='¿Seguro? Toca otra vez';setTimeout(()=>{if(red.sala)pintaSala()},4000);return}n.t0=-9e9;if(red.sala.li){nuevaLiga(0,red.sala.fmt);red.sala.li=lig}else{nuevoTorneo(red.sala.fmt);red.sala.to=tor}mandaSala();pintaSala();return}const s=red.sala,k=Object.keys(EJ);if(s.en)do s.en.d=k[(k.indexOf(s.en.d)+1)%k.length];while(!vale(s.en.d,s.fmt));else s.largo^=1;mandaSala();pintaSala()};
$('arranca').onclick=empiezaRed;$('salaX').onclick=()=>{cierraRed();ver('onl');diOnl('')};
$('comp').onclick=async()=>{const m=red.medio,u=new URL(location.href);u.search='?sala='+red.cod;u.hash='';const t=m&&m.enlace?u.href:red.cod,b_=$('comp');
  try{if(navigator.share&&m&&m.enlace&&tac())await navigator.share({title:'Remate',text:'Entra a mi sala de voleibol: '+red.cod,url:t});else{await navigator.clipboard.writeText(t);b_.textContent='Copiado'}}catch{b_.textContent='Código: '+red.cod}setTimeout(()=>b_.textContent='Invitar',1800)};

/* ---------- Entrenamiento ----------
   Ejercicios que se repiten sin marcador, con el motor y los controles de verdad, solo o en línea.
   Quien crea la sala lleva el ejercicio; los demás reciben `en` dentro de la foto y solo lo pintan (ent.cli).
   Cada jugada: 'pre' (todos caminan a su sitio) → 'haz' → 'fin' (se dice cómo salió) → otra pelota.
   Todo se coloca con lx, ly de cada equipo, así que el protagonista puede ser de cualquiera de los dos lados. */
let ent=null;
const EJ={
 recibir:{t:'Recibir',x:'Te sacan y te rematan',v:'def'},
 colocar:{t:'Colocar',x:'Tú decides a quién va',v:'def',no:'playa'},
 rematar:{t:'Rematar',x:'Te la ponen y tú pegas',v:'atq'},
 corto:{t:'Relámpago',x:'Salta antes del pase',v:'atq'},
 bloquear:{t:'Bloquear',x:'Tapa al rematador',v:'def'},
 sacar:{t:'Sacar',x:'Dale a las dianas',v:'saque'},
 libre:{t:'Libre',x:'Juego normal, sin puntos',v:''}};
const RIT=['Lento','Normal','Rápido'],PV=2,ESPERA=1.4;       // PV: pelotas seguidas por turno en línea
const PAP=['COL','LAT','CEN','OPU','LAT','LIB'];             // 6x6: puestos por zona durante un ejercicio
const enEj=()=>!!ent&&ent.d!=='libre';
const vale=(d,f)=>!!EJ[d]&&EJ[d].no!==f;
const PE=()=>{const q=pref.ent&&typeof pref.ent==='object'?pref.ent:{},f=FMT[q.f]?q.f:'playa',d=EJ[q.d]?q.d:'recibir';return{d,f:vale(d,f)?f:'tres',r:clamp(fin_(q.r??1)|0,0,2)}};
const marcas=()=>{try{return JSON.parse(localStorage.getItem('remate6x6-rachas')||'{}')||{}}catch{return{}}};
function anotaMarca(d,n){try{const m=marcas();if(!(m[d]>=n)){m[d]=n;localStorage.setItem('remate6x6-rachas',JSON.stringify(m))}}catch{}}

function abreEnt(d,r){         // después de nuevo(): deja el entrenamiento andando
  ent={d,r,u:null,vez:0,f:'fin',tf:-9,ini:0,q:[],n:0,dia:0,v:0,bl:[],cam:0};
  S.eq.forEach(e=>{e.orden0=[...e.orden];e.j.forEach(p=>p.rol0=p.rol)});document.body.classList.add('entreno');cambiaEj(d,r);
}
function cierraEnt(){if(!ent)return;ent=null;document.body.classList.remove('entreno');$('entP').hidden=$('entO').hidden=true;$('marca').hidden=false}
function cambiaEj(d,r){        // otro ejercicio, otro ritmo o empezar de cero
  if(!ent||ent.cli)return;if(!vale(d,S.fmt))d=ent.d;bots.clear();
  Object.assign(ent,{d,r,n:0,dia:0,v:0,bl:[],lado:0,q:[0,1].map(()=>({ok:0,ra:0,me:S.red?0:fin_(marcas()[d])|0})),cam:ent.cam+1});
  S.dif=d==='libre'?r:1;if(red.sala&&red.sala.en)red.sala.en={d,r};aviso('');
  if(d==='sacar'||d==='rematar')ent.bl=[diana([]),null].map((q,i,v)=>q||diana(v));
  S.eq.forEach(e=>{e.pts=0;e.orden=[...e.orden0];e.j.forEach(p=>{p.rol=p.rol0;p.esp=0})});
  if(d==='libre'){S.saca=rnd()<.5?0:1;formar()}else prepara();
  pintaEnt();
}
function diana(ya){for(let i=0;;i++){const q={lx:rnd(L*.45,L-1.35),ly:rnd(-1,1)*(W-1.25),r:1.1};if(i>40||ya.every(o=>!o||hyp(o.lx-q.lx,o.ly-q.ly)>2.7))return q}}
/* --- colocar a la gente --- */
const enX=(e,lx,ly)=>({x:e.s*lx,y:-e.s*ly});
function sitio(p,lx,ly){const e=S.eq[p.s<0?0:1];p.esp=0;p.lx=lx;p.ly=ly;ir(e,p,lx,ly)}
const quieta=p=>{if(!p.du)p.esp=99};                          // los bots que no hacen falta se quedan mirando
const ayudante=(e,no)=>e.zon.filter(p=>!no.includes(p)).sort((a,c)=>(a.du?1:0)-(c.du?1:0))[0];
function reparte(e,me,k){      // quién ocupa cada zona; en 6x6 el protagonista toma el puesto del ejercicio
  if(S.n<6){e.zon=e.j.slice();return}
  const z=Array(6).fill(null),h=e.j.filter(p=>p.du&&p!==me),pon=(p,i)=>{z[i]=p};if(me)pon(me,k);
  for(const p of h){let i=PAP.findIndex((r,i)=>!z[i]&&r===p.rol0);if(i<0)i=z.indexOf(null);if(i>=0)pon(p,i)}
  for(let i=0;i<6;i++)if(!z[i])z[i]=e.j.find(p=>!z.includes(p)&&p.rol0===PAP[i]);
  for(let i=0;i<6;i++)if(!z[i])z[i]=e.j.find(p=>!z.includes(p));
  e.zon=z;e.j.forEach(p=>{const i=z.indexOf(p);p.rol=i<0?p.rol0:PAP[i];if(i<0){p.tx=e.s*(2+p.i*.35);p.ty=W+3.1}});
}
function aUnLado(o,no=[]){     // los rivales que no juegan esperan fuera, a los lados
  o.zon.filter(p=>!no.includes(p)).forEach((p,i)=>{if(p.du)sitio(p,L*.62,(i%2?-1:1)*W*.45);else sitio(p,3.4+(i>>1)*1.7,(i%2?-1:1)*(W+1.7))});
}
function resto(e,no,y=W-1){    // compañeros que no hacen falta: atrás y separados
  const v=e.zon.filter(p=>!no.includes(p));v.forEach((p,i)=>sitio(p,L*(i%2?.86:.72),v.length>1?lerp(W-.9,.9-W,i/(v.length-1)):y));
}
function prepara(){            // todos caminan a su sitio con la pelota en la mano de quien la lanza
  const E=ent,vivo=us.length;if(!vivo)return;if(!E.u||!us.includes(E.u)||E.vez>=PV){const i=E.u?us.indexOf(E.u):-1;E.u=us[(i+1)%vivo];E.vez=0}
  const u=E.u,e=S.eq[u.eq],o=otro(e),me=e.j[u.puesto],d=E.d,s6=S.n===6,k=W/4.5;
  E.me=me;E.e=e;E.lado^=1;E.modo='';E.at=E.co=null;
  e.red=o.red=null;e.blq=o.blq=null;
  reparte(e,me,d==='colocar'?0:d==='corto'||d==='bloquear'?2:d==='rematar'?(me.rol0==='OPU'?3:1):d==='sacar'?0:4);reparte(o,null);
  S.eq.forEach(q=>q.j.forEach(p=>{p.caido=0;p.saltaA=0;p.fijo=false;p.esp=0;if(!p.aire)p.pose='listo'}));
  let h,co=s6&&me!==e.zon[0]?e.zon[0]:ayudante(e,[me]);
  if(d==='recibir'){
    E.modo=E.lado?'saque':'remate';sitio(me,L*.68,0);
    const v=e.zon.filter(p=>p!==me);v.forEach((p,i)=>i?sitio(p,i<3?3:L*.86,(i%2?1:-1)*(W-.8)):sitio(p,1.4,-.5));
    if(E.modo==='saque'){h=s6?o.zon.find(p=>!p.du)||o.zon[0]:ayudante(o,[]);sitio(h,L+.5,-1.2);aUnLado(o,[h])}
    else{const c=h=s6?o.zon[0]:ayudante(o,[]);E.at=s6?o.zon[rnd()<.5?1:3]:o.zon.find(p=>p!==c&&!p.du)||o.zon.find(p=>p!==c);sitio(c,.95,0);sitio(E.at,3.8,(s6?E.at===o.zon[1]:rnd()<.5)?2.3*k:-2.3*k);aUnLado(o,[c,E.at])}
  }else if(d==='colocar'){
    h=ayudante(e,s6?[me,e.zon[1],e.zon[2],e.zon[3]]:[me]);sitio(h,5.4,-1.4);sitio(me,1.8,.5);
    if(s6){sitio(e.zon[1],4,3.7);sitio(e.zon[2],2.9,.9);sitio(e.zon[3],4,-3.7);e.zon.slice(4).filter(p=>p!==h).forEach(p=>sitio(p,6.6,2.4))}
    else e.zon.filter(p=>p!==me&&p!==h).forEach(p=>sitio(p,3.8,3));
    aUnLado(o);
  }else if(d==='rematar'){
    h=co;const q=s6?(e.zon[1]===me?1:-1):E.lado?1:-1;sitio(h,1,.2);sitio(me,3.9,q*2.2*k);resto(e,[h,me],-q*(W-1));aUnLado(o);
  }else if(d==='corto'){
    E.co=co;h=ayudante(e,[me,co])||me;const q=E.lado&&!s6?-1:1;sitio(co,1.5,q*.5);sitio(me,3.2,-q*1.6*k);if(s6)sitio(me,3,1.2);resto(e,[co,me]);if(h!==me)sitio(h,5.6,-1.2);aUnLado(o);
  }else if(d==='bloquear'){
    h=s6?o.zon[0]:ayudante(o,[]);const v=o.zon.filter(p=>p!==h),q=E.lado?1:-1;E.at=s6?o.zon[E.lado?1:3]:v.find(p=>!p.du)||v[0];sitio(h,.95,0);sitio(E.at,3.8,q*2.3*k);aUnLado(o,[h,E.at]);sitio(me,.75,0);resto(e,[me],0);
  }else{h=me;sitio(me,L+.5,-1.2);resto(e,[me],1.5);aUnLado(o)}
  S.saca=h.s<0?0:1;ra={fase:'pre',t0:S.t,saq:h,toq:[0,0],ult:null,ofe:null,golpes:0};plan=null;pred=null;b.en=h;b.sus=0;b.flo=0;
  us.forEach(u=>{u.def=null;u.pide=-9;u.mira.x=L*.65;u.mira.y=0;u.mira.s=1});
  Object.assign(E,{f:'pre',h,toco:0,re:null,ya:0,paso:'',visto:0,mide:false,pul:0,ini:S.t});control();
}
/* --- lanzar --- */
function soloEl(e,p,f){const z=e.zon;e.zon=[p];try{return f(e)}finally{e.zon=z}}
function leToca(tipo){         // la jugada le toca al protagonista, no al que quede más cerca
  const {e,me}=ent,m=soloEl(e,me,tipo==='pase'?buscaPase:buscaRecibidor);plan=null;
  if(m){plan={tipo,e,p:me,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,ced:true};if(tipo==='pase')plan.bajo=m.c.z<me.h*.95;preparaAtaque(e,me);
    if(tipo==='pase'){plan.op=opciones(e,plan);plan.eleg=porDefecto(e,plan)}}
  control();
}
function dePase(e,p){          // primer toque ya dado por p
  b.en=null;ra.fase='juego';ra.toq=e.i?[0,1]:[1,0];ra.ult={e,p,tipo:'recibe'};ra.golpes=1;p.tg=S.t;p.pose='recibe';p.pt=S.t;
}
function tiraAlto(p,lx,ly){    // pelota mansa hacia la net, para que alguien coloque
  const e=ent.e,r=ent.r;dePase(e,p);b.x=p.x-e.s*.3;b.y=p.y;b.z=1;lanza(globo(b,{...enX(e,lx,ly),z:2.1},[4.9,4.4,3.7][r],[.95,.8,.5][r]));son('golpe');pred=predecir(b);pred.t0=S.t;
}
function poneA(e,q,de){        // `de` se la pone alta a q, que ataca
  dePase(e,q);Object.assign(b,{x:de.x-e.s*.2,y:de.y,z:2.25,vx:0,vy:0,vz:0});plan={tipo:'pase',e,p:de,t:S.t,x:b.x,y:b.y,z:b.z};plan.op=opciones(e,plan);
  const y=-e.s*q.y,k=['4','2'].sort((a,c)=>(LY[c]-LY[a])*Math.sign(y||1)).concat('3','6').find(k=>plan.op[k]===q)||'4';plan.op[k]=q;colocar(de,k,.2);
  const p=plan,T=ent.r;if(p&&p.tipo==='ataque'&&T!==1){spin0();lanza(globo(b,{x:p.x,y:p.y,z:p.z},Math.max(destino(e,q,k,b).ap+(T?-.35:.7),p.z+.25),1));pred=predecir(b);pred.t0=S.t;const c=pred.c.find(c=>c.vz<0&&c.z<=p.z)||pred.c[0];p.t=S.t+c.t;p.tj=p.t-tSube(q.sal)*.86}
  otro(e).blq=[];
}
function arranca_(){           // sale la pelota
  const E=ent,{d,e,me,h}=E,o=otro(e);E.f='haz';E.ini=S.t;E.vez++;
  for(const p of S.eq.flatMap(q=>q.zon))if(hyp(p.tx-p.x,p.ty-p.y)>.3&&!p.aire&&!(d==='sacar'&&p===me)){p.x=p.tx;p.y=p.ty;p.vx=p.vy=0}
  o.zon.forEach(p=>{if(p!==E.at)quieta(p)});
  if(d==='sacar'||E.modo==='saque'){ra.fase='saque';ra.ts=S.t;ra.carga=null;if(d==='sacar')e.zon.forEach(quieta);son('pito');return}
  if(d==='recibir'){quieta(h);poneA(o,E.at,h)}
  else if(d==='colocar'){tiraAlto(h,1.15,-.1);leToca('pase');if(!h.du)h.esp=.3}
  else if(d==='rematar'){e.zon.forEach(p=>{if(p!==me)quieta(p)});poneA(e,me,h)}
  else if(d==='corto'){
    const {co}=E;e.zon.forEach(p=>{if(p!==co&&p!==me)quieta(p)});tiraAlto(h,1.15,co.y*-e.s*.6);
    const m=soloEl(e,co,buscaPase);if(m){plan={tipo:'pase',e,p:co,t:pred.t0+m.c.t,x:m.c.x,y:m.c.y,z:m.c.z,bajo:false,ced:true};plan.op=opciones(e,plan);plan.op[3]=me;plan.eleg='3'}
    const l=lxy(e,me);ir(e,me,l.lx,l.ly);control();
  }else{e.zon.forEach(p=>{if(p!==me)quieta(p)});poneA(o,E.at,h);e.blq=[];E.at.fijo=false}
}
/* --- mirar cómo salió --- */
function sale(ok,t,s=''){      // ok: 1 bien, 0 mal, -1 no cuenta
  const E=ent;if(E.f!=='haz')return;E.f='fin';E.tr=S.t;
  if(ok>=0){const q=E.q[0];E.n++;if(ok){q.ok++;q.ra++;if(q.ra>q.me){q.me=q.ra;if(!S.red)anotaMarca(E.d,q.me)}}else q.ra=0}else E.vez=Math.max(0,E.vez-1);
  aviso(t,s);if(ok===1)son('pito');pintaEnt();
}
function corta(){if(ra.fase!=='muerta'){ra.fase='muerta';ra.tf=S.t;plan=null}}
function tocaEnt(e,p,tipo){    // cada toque pasa por aquí, un instante antes de que la pelota salga
  if(ent.cli)return;const E=ent,{d,me}=E,mio_=p===me;
  if(mio_&&(tipo==='remate'||tipo==='saque'))E.mide=true;
  if(d==='libre'){if(tipo==='remate'||tipo==='saque')E.mide=true;return}
  if(E.f!=='haz')return;
  if(E.at===p&&(tipo==='remate'||tipo==='finta')&&(d==='recibir'||d==='bloquear')||tipo==='saque'&&d==='recibir'){E.re=tipo;return}
  if(mio_){
    if(tipo==='pase')E.pul=S.t-Math.max(me.u?Math.max(me.u.inp.pa,me.u.inp.pb):-9,-9);
    if(tipo==='bloqueo'&&d==='bloquear'){sale(1,'¡Bloqueo!');return}
    E.toco=tipo;E.tt=S.t;E.alto=me.z>.05;E.flojo=ra.flojo;E.rayo=ra.rayo;return}
  if(d==='recibir'&&e===E.e&&!E.toco)sale(-1,'','La tomó un compañero');
  else if(d==='corto'&&p===E.co&&!E.toco)E.paso=tipo;
  else if((d==='rematar'||d==='sacar'||d==='corto')&&E.toco&&e!==E.e){d==='sacar'?sale(1,'¡Adentro!'):sale(0,tipo==='bloqueo'?'Te bloquearon':'La levantaron')}
}
function puntoEnt(gana,texto){ // la pelota murió
  const E=ent,d=E.d;ra.fase='muerta';ra.tf=S.t;plan=null;
  if(d==='libre'){ra.gana=gana;ra.finSet=false;E.n++;S.eq.forEach((e,i)=>{const q=E.q[i];if(e===gana){q.ok++;q.ra++;if(q.ra>q.me){q.me=q.ra;if(!i&&!S.red)anotaMarca(d,q.me)}}else q.ra=0});
    gana.zon.forEach(p=>{p.pose='festeja';p.pt=S.t});aviso(texto);son('pito');pintaEnt();return}
  if(E.f!=='haz')return;const {e,toco}=E,bien=gana===e;
  if(E.ya&&!toco&&d==='recibir')sale(gana===e?-1:0,gana===e?'':'¡Al piso!',gana===e?'Esa iba fuera':'Toca Recibir cuando se cierre el aro');
  else if(d==='recibir')sale(toco?0:-1,toco?'Se te fue':'',toco?'Toca más cerca del aro cerrado':'');
  else if(d==='colocar')sale(0,'Se cayó',toco?'':'Toca Colocar cuando se cierre el aro');
  else if(d==='bloquear')sale(E.ya?0:-1,E.ya?'Pasó':'',E.ya?porque():'');
  else if(!toco)sale(E.paso==='finta'?-1:0,'Se cayó',d==='corto'?'Toca Saltar y enseguida Rematar':d==='sacar'?'':'Toca Rematar para saltar');
  else if(d!=='sacar'&&E.flojo&&toco==='remate')sale(0,'Muy flojo',E.alto?'Arriba, toca Rematar otra vez':'Toca Rematar para saltar');
  else if(d==='corto'&&!E.rayo)sale(0,'Muy tarde','Salta cuando el botón brille');
  else if(!bien)sale(0,texto,d==='sacar'?'Suelta en el verde':'');
  else{let t='¡Adentro!';const i=E.bl.findIndex(q=>{const c=enX(otro(e),q.lx,q.ly);return hyp(b.x-c.x,b.y-c.y)<q.r+R});
    if(i>=0){E.dia++;t='¡Diana!';E.bl[i]=diana(E.bl.filter((_,k)=>k!==i))}sale(1,d==='corto'?'¡Relámpago!':t)}
}
const porque=()=>ent.visto===2?'Saltaste, pero no estabas de frente':ent.visto===3?'Toca Bloquear cuando él salte':'Casi: se fue por el lado';
function fuerza(){             // el golpe del rival sale con la fuerza del ritmo y hacia donde sirve para practicar
  const E=ent,{e,me,d,r}=E,o=otro(e),l=lxy(e,me);let q,v;
  if(d==='bloquear'){const y=E.at.y+rnd(-.9,.9);q={x:e.s*rnd(L*.55,L*.8),y:clamp(y,.5-W,W-.5),z:R};v=recto(b,q,[14,19,24][r],20,.12)}
  else{const a=rnd(6.283),k=E.modo==='saque'?[rnd(.4,1.2),rnd(.7,1.8),rnd(.9,2.2)][r]:[rnd(.6),rnd(.3,1),rnd(.5,1.4)][r];
    q={...enX(e,clamp(l.lx+Math.cos(a)*k,3.6,L-.6),clamp(l.ly+Math.sin(a)*k,.6-W,W-.6)),z:R};
    v=E.modo==='saque'?recto(b,q,[10,13.5,18.5][r],[6,0,26][r],[.6,.3,.12][r]):recto(b,q,[13,17,22][r],22,.12);if(E.modo==='saque'&&r===1){v.flo=5;b.fa=rnd(6.28)}}
  spin0();lanza(v);pred=predecir(b);pred.t0=S.t;
  if(d==='recibir')leToca('recibe');else{plan=null;control()}
}
function pasoEnt(){            // corre dentro de la simulación
  const E=ent;if(!E||E.cli)return;
  if(E.mide&&!E.re){E.mide=false;E.v=Math.round(hyp(b.vx,b.vy,b.vz)*3.6);pintaEnt()}
  if(E.d==='libre'){if(ra.fase==='muerta'&&S.t-ra.tf>ESPERA){aviso('');siguiente()}return}
  const {d,e,me}=E;if(!us.length)return;
  if(E.f!=='fin'&&!us.includes(E.u)){E.f='haz';sale(-1,'');corta()}
  if(E.f==='pre'){
    const t=S.t-E.ini,lis=S.eq.every(q=>q.zon.every(p=>!p.aire&&hyp(p.tx-p.x,p.ty-p.y)<.3));
    if(t>.35&&S.t-(E.tm??-9)>=ESPERA&&(lis||t>1.9)){aviso('');arranca_();pintaEnt()}return}
  if(E.f==='haz'){
    const fa=S.t-ra.ts;
    if(E.re){fuerza();E.re=null;E.ya=1}
    if(ra.fase==='saque'){
      if(E.modo==='saque'){if(fa>.3){ra.mira={...enX(e,6,0)};sacar(['normal','flota','salto'][E.r],.5);ra.mira={...enX(e,6,0)}}}
      else if(us.length>1&&fa>12&&!ra.carga){E.vez=PV;sale(-1,'','Pasa el turno');E.vez=PV;corta()}
    }else if(ra.fase==='juego'){
      if(d==='recibir'&&E.toco){
        if(plan&&plan.tipo==='pase'&&plan.e===e&&plan.t-S.t<.03&&hyp(b.x-plan.p.x,b.y-plan.p.y)<1.1){b.en=plan.p;plan.p.cara=Math.atan2(me.y-plan.p.y,me.x-plan.p.x);corta();sale(1,'¡Bien!')}   // el compañero la atrapa
        else if(b.x*e.s<0)sale(0,'Se fue','Pasó al otro lado')}
      if(d==='colocar'&&E.toco==='pase'){E.pul<.36?sale(1,E.pul<.16?'¡Perfecto!':'¡Bien!'):sale(0,'Así no',E.pul>1?'Toca Colocar cuando se cierre el aro':'Muy temprano: espera el aro')}
      if(d==='corto'){
        if(plan&&plan.tipo==='pase'&&plan.p===E.co&&E.co.u&&E.co!==me){plan.pul=0;plan.eleg='3'}      // si el colocador es una persona, el pase sale solo
        if(E.paso==='pase'&&!E.toco&&!(plan&&plan.rayo))sale(0,'Muy tarde','Salta cuando el botón brille');
        else if(E.paso==='finta')sale(-1,'')}
      if(d==='bloquear'&&E.ya&&!E.visto&&b.x*e.s>-.35)E.visto=me.aire&&me.pose==='bloquea'?Math.abs(me.y+me.man*ANM-b.y)<.6?1:2:3;
      if(d==='bloquear'&&E.ya&&b.x*e.s>1.2)sale(0,'Pasó',porque());
    }
    if(E.f==='haz'&&S.t-E.ini>(d==='sacar'?1e9:12)){sale(-1,'');corta()}
  }
  if(E.f==='fin'){
    if(ra.fase!=='muerta'){const lar=d==='colocar'?4:d==='bloquear'?1.6:1.3;if(S.t-E.tr>lar)corta();else return}
    E.tm=ra.tf;if(S.t-ra.tf>.5&&!(me&&(me.aire||me.caido>0)&&S.t-ra.tf<1.2))prepara();
  }
}
/* --- lo que ven todos --- */
function vistaEnt(){           // botones fijos del ejercicio para quien practica
  if(!enEj())return'';if(ent.cli?ent.tu===miId:ent.u===yo)return EJ[ent.d].v;
  return ra.fase==='pre'||ra.fase==='saque'?'def':'';
}
const fotoEnt=()=>{const E=ent,q=x=>[x.ok,x.ra,x.me];return[E.d,E.r,E.d==='libre'||!E.u?'':E.u===yo?miId:E.u.id,E.u?E.u.nom||'':'',E.n,q(E.q[0]),q(E.q[1]),E.dia,E.v,E.bl.flatMap(o=>[num(o.lx),num(o.ly)]),E.e?E.e.i:0]};
function tomaEnt(o,v){         // el invitado copia el estado del ejercicio
  if(!Array.isArray(o)||!EJ[o[0]]){cierraEnt();return}
  const n=!ent;if(n){ent={cli:true};document.body.classList.add('entreno')}
  const q=x=>({ok:fin_(x&&x[0])|0,ra:fin_(x&&x[1])|0,me:fin_(x&&x[2])|0}),k=o[0]==='libre'&&v?1:0,B=Array.isArray(o[9])?o[9]:[],bl=[];for(let i=0;i+1<B.length&&i<8;i+=2)bl.push({lx:fin_(B[i]),ly:fin_(B[i+1]),r:1.1});
  const e=S.eq[v?1-(o[10]?1:0):o[10]?1:0],d=o[0];if(d!==ent.d)bots.clear();
  if(S.n===6)S.eq.forEach(e=>e.j.forEach(p=>{if(!p.rol0)p.rol0=p.rol;const i=d==='libre'?-1:e.zon.indexOf(p);p.rol=i<0?p.rol0:PAP[i]}));
  Object.assign(ent,{d,r:clamp(fin_(o[1])|0,0,2),tu:String(o[2]),nom:corto(o[3]),n:fin_(o[4])|0,q:[q(o[5+k]),q(o[6-k])],dia:fin_(o[7])|0,v:fin_(o[8])|0,bl,e});
  const f=JSON.stringify(o);if(n||f!==ent.fir){ent.fir=f;pintaEnt();if(n)hudMarca()}
}
function pintaEnt(){
  if(!ent)return;const E=ent,q=E.q[0],gente_=E.cli||us.length>1,mio_=E.cli?E.tu===miId:E.u===yo,x=[];
  $('marca').hidden=true;$('entP').hidden=false;$('entT').textContent=EJ[E.d].t;$('entN').textContent=`${q.ok}/${E.n}`;$('entR').textContent=`Racha ${q.ra} · Mejor ${q.me}`;
  if(gente_&&enEj())x.push(mio_?'Te toca':'Turno de '+corto((E.cli?E.nom:E.u&&E.u.nom)||'otro',8));
  if(E.v&&['rematar','sacar','corto','libre'].includes(E.d))x.push(E.v+' km/h');if(E.bl.length)x.push('Dianas '+E.dia);if(!x.length)x.push('Ritmo '+RIT[E.r].toLowerCase());
  $('entX').textContent=x.join(' · ');$('entP').classList.toggle('mia',gente_&&enEj()&&mio_);if(!$('entO').hidden)pintaOpc();
}
function pintaDianas(){        // círculos en el piso contrario
  if(!enEj()||!ent.e)return;const o=otro(ent.e),l=1+Math.sin(performance.now()/160)*.05;for(const q of ent.bl){const c=enX(o,q.lx,q.ly);aroPiso(c.x,c.y,q.r*l,'#ff6a1f',5);aroPiso(c.x,c.y,q.r*.45*l,'#ffd23c',4)}
}
/* --- pantallas --- */
const botonEj=(d,f,on,cl)=>{const n=el('button',{className:cl,disabled:!vale(d,f)},el('b',{textContent:EJ[d].t}),el('small',{textContent:vale(d,f)?EJ[d].x:'En 3x3 y 6x6'}));n.onclick=()=>on(d);return n};
const fila=(v,k,on,no)=>v.map((t,i)=>{const n=el('button',{textContent:t,disabled:!!(no&&no(i))});n.setAttribute('aria-pressed',i===k);n.onclick=()=>on(i);return n});
function pintaEntr(){
  const q=PE(),F=Object.keys(FMT).reverse(),pon=o=>{pref.ent={...q,...o};guarda();pintaEntr()};
  $('entD').replaceChildren(...Object.keys(EJ).map(d=>{const n=botonEj(d,'',()=>pon({d}),'ej');n.setAttribute('aria-pressed',d===q.d);return n}));
  $('entF').replaceChildren(...fila(F.map(f=>f==='playa'?'Playa':FMT[f].nom),F.indexOf(q.f),i=>pon({f:F[i]}),i=>!vale(q.d,F[i])));
  $('entRi').replaceChildren(...fila(RIT,q.r,r=>pon({r})));
}
function pintaOpc(){
  if(!ent)return;const E=ent,g=!!E.cli;$('entOd').hidden=$('entOr').hidden=$('entCe').hidden=g;$('entOt').textContent=g?EJ[E.d].t:'Ejercicio';$('entOp').hidden=!g;$('entS').textContent=S.red==='host'?'Volver a la sala':S.red?'Salir de la sala':'Salir';
  if(g)return;const f=[E.d,E.r,S.fmt].join();if(E.po===f)return;E.po=f;
  $('entOd').replaceChildren(...Object.keys(EJ).map(d=>{const n=botonEj(d,S.fmt,d=>{opcEnt(false);cambiaEj(d,ent.r);guardaEj()},'ej');n.setAttribute('aria-pressed',d===E.d);return n}));
  $('entOr').replaceChildren(...fila(RIT,E.r,r=>{cambiaEj(ent.d,r);guardaEj()}));
}
const guardaEj=()=>{pref.ent={d:ent.d,r:ent.r,f:S.fmt};guarda()};
function opcEnt(v){if(!ent)return;$('entO').hidden=!v;pausa=v&&!S.red;if(v){ent.po='';pintaOpc()}else if(document.activeElement)document.activeElement.blur()}
function empiezaEnt(){         // solo
  const q=PE(),p=pref.pj===7?1:miPj();audio();cierraRed();S.red=null;S.dif=1;S.largo=0;S.parciales=[];S.listo=false;vistas={};pisA='';
  yo.eq=0;yo.ayuda=AYUDA;yo.puesto=q.f==='seis'?p:0;us=[yo];
  nuevo(false,{fmt:q.f,he:soyYo()?heroe():null,ros:q.f==='seis'?null:[[p],[0,1,2,3].sort(()=>Math.random()-.5).slice(0,FMT[q.f].n)]});abreEnt(q.d,q.r);entraCancha();pintaEnt();
}
let onlEnt=false;
function modoOnl(v){onlEnt=v;const T=v==='tor',G_=v==='lig';if(T)usaTor(TGO);if(G_)usaLig(LGO);$('onlH').textContent=T?'Torneo en línea':G_?'Liga en línea':v?'Entrenar en línea':'En línea';$('rapida').hidden=!!v;$('crea').textContent=T?tor&&!tor.fin?`Seguir en ${enT(tor)}`:'Crear torneo':G_?lig?lig.fin?'Seguir la liga':`Seguir en la jornada ${lig.j+1}`:'Crear liga':v?'Crear entrenamiento':'Crear sala'}
$('entB').onclick=()=>{ver('entr');pintaEntr()};$('entrX').onclick=()=>{ver('ini');pintaIni()};$('entSo').onclick=empiezaEnt;
$('entL').onclick=()=>{modoOnl(true);diOnl('');ver('onl')};$('entC').onclick=()=>opcEnt(true);$('entSe').onclick=()=>opcEnt(false);
$('entCe').onclick=()=>{opcEnt(false);cambiaEj(ent.d,ent.r)};$('entS').onclick=()=>{$('entO').hidden=true;S.red==='host'?empieza():inicio()};

let vuelve='ini';
$('jugar').onclick=()=>empieza();$('otra').onclick=()=>{if(S.his)hisVa(his.sig);else if(S.red==='host')S.tor?empieza():empiezaRed();else if(S.tor){const l=S.tor.lig;inicio();l?abreLig():abreTor()}else empieza(null,S.eq.map(e=>e.ros),S.he?'he':0)};$('finS2').onclick=()=>empieza();$('finX').onclick=$('salir').onclick=irse;
$('como').onclick=()=>{vuelve='ini';ver('ayu')};$('ayu2').onclick=()=>{vuelve='pau';$('pau').hidden=true;$('ayu').hidden=false};
$('ayuT').onclick=$('tuIn').onclick=()=>{if(S.modo==='juego'&&!tut&&!S.red)inicio();abreTuto()};
$('tutG').onclick=dale;$('tutS').onclick=()=>TUT[tut.i].n?irse():leccion(0);$('tutL').onclick=()=>{aviso('');sigLec()};$('tuNo').onclick=()=>{pref.tuto=1;guarda();ver('ini')};
$('ayuX').onclick=()=>{$('ayu').hidden=true;$(vuelve).hidden=false};
const ayuAbre=()=>{$('ayuT').hidden=!!S.red};$('como').addEventListener('click',ayuAbre);$('ayu2').addEventListener('click',ayuAbre);
$('menuB').onclick=()=>pon(true);$('seguir').onclick=()=>pon(false);
const aju=v=>{document.body.classList.toggle('aju',v);if(v){txRep();pon(true);$('pauT').textContent='Ajustes';$('seguir').textContent='Listo'}else{$('seguir').textContent='Seguir';pintaIni()}};
$('ajuB').onclick=()=>aju(true);$('seguir').addEventListener('click',()=>{if(document.body.classList.contains('aju'))aju(false)});$('tutM').onclick=()=>ver('tut');
txMus();$('musB').onclick=()=>{const si=pref.mus!==0&&!mudo;pref.mus=si?0:1;if(!si)mudo=pref.mudo=false;guarda();txMus()};
const txRep=()=>$('repB').textContent='Repeticiones: '+(pref.rep===0?'no':'sí');txRep();$('repB').onclick=()=>{pref.rep=pref.rep===0?1:0;guarda();txRep()};
$('son').onclick=()=>{mudo=pref.mudo=!mudo;guarda();txMus();$('son').textContent='Sonido: '+(mudo?'no':'sí')};
const NC={auto:'automática',fija:'fija'},txCam=()=>$('cam').textContent='Cámara: '+NC[camModo];
if(NC[pref.cam])camModo=pref.cam;txCam();
const txGr=()=>$('graf').textContent='Gráficos: '+(pref.ligero?'ligeros':'normales');txGr();
$('graf').onclick=()=>{pref.ligero=!pref.ligero;guarda();txGr();camara()};
$('cam').onclick=()=>{camModo=pref.cam=camModo==='auto'?'fija':'auto';guarda();txCam()};
if(matchMedia('(pointer:coarse)').matches)document.body.classList.add('tactil');
$('sigue').onclick=()=>{try{empieza(leePartido())}catch(e){borraPartido(0);inicio();throw e}};ofrece();
if(!FMT[pref.fmt])pref.fmt='playa';
ctls();pintaIni();nuevo(true);camara();if(document.fonts)document.fonts.ready.then(()=>{for(const k in nums)delete nums[k]});requestAnimationFrame(cuadro);
{const q=corto(new URLSearchParams(location.search).get('sala')||'',4).toUpperCase();if(q.length===4){ver('onl');$('cod').value=q;entraSala(q)}else if(!pref.tuto)ver('tut')}
/* ---------- Torneo ----------
   Dieciséis equipos: octavos, cuartos, semifinal y final. Cada ronda ganada trae un rival más fuerte (NIV). Si pierdes, quedas fuera.
   Se guarda solo; un partido a medias se puede continuar. */
const RON=['Octavos de final','Cuartos de final','Semifinal','Final'],RONL=['octavos','cuartos','la semifinal','la final'],RONC=['Octavos','Cuartos','Semi','Final'],TG='remate-torneo',TGO='remate-torneo-online';
const RIV=[['Cangrejos','#c8452c','#ffffff','#1f9bb0'],['Garzas','#8a6fb8','#ffffff','#2a2430'],['Iguanas','#4f8a1f','#1c3310','#ffd23c'],['Jutías','#8a5a34','#fff3d6','#1f9bb0'],['Cocuyos','#a87f00','#20180a','#e2263c'],
 ['Pelícanos','#0e8d96','#ffffff','#ff6a1f'],['Mantas','#47508f','#1a1f45','#ffd23c'],['Toros','#8f1f2f','#22080c','#ffd23c'],['Alacranes','#c65a00','#1c1420','#0f8a55'],['Barracudas','#3d6b78','#12242b','#e2263c'],
 ['Huracanes','#6b2fb0','#1d0f36','#ffd23c'],['Tiburones','#4a5563','#14181f','#ff6a1f'],['Panteras','#b01f78','#1a0a14','#ffd23c'],['Dragones','#b3121d','#160608','#d8b04a'],['Titanes','#26222e','#0d0b12','#e2263c']];
// Hay dos torneos guardados: el de jugar solo y el de jugar en línea. `tor` es el que está en uso.
let tor=null,torK='';
function usaTor(k){if(torK===k)return;torK=k;tor=null;try{const q=JSON.parse(localStorage.getItem(k)||'null');if(q&&FMT[q.f]&&Array.isArray(q.ma)&&q.ma[q.r]&&q.r>=0&&q.r<4){const d=torDe(q);const m=d&&d.ma[d.r][0];if(m&&m[0]===0&&m[1]>0||d&&d.fin)tor=d}}catch{}}
usaTor(TG);
const guardaTor=()=>{try{localStorage.setItem(torK,JSON.stringify(tor))}catch{}};
function torDe(q){                 // el torneo que manda otro teléfono: solo números dentro de rango
  const r=q.r|0;if(!FMT[q.f]||r<0||r>3||!Array.isArray(q.ma)||!Array.isArray(q.ma[r]))return null;const i=v=>clamp(v|0,0,RIV.length),p=v=>typeof v==='number'?clamp(v|0,0,99):null,m_=m=>[i(m[0]),i(m[1]),p(m[2]),p(m[3])];
  const ma=q.ma.slice(0,4).map((v,k)=>(Array.isArray(v)?v:[]).slice(0,8>>k).filter(Array.isArray).map(m_));if(!ma[r].length)return null;return{f:q.f,r,ma,te:Array.isArray(q.te)?m_(q.te):null,fin:['campeon','fuera','tercero','cuarto'].includes(q.fin)?q.fin:''}}
const unS=()=>red.sala&&red.sala.un||[EQ[0].nom,EQ[0].cam],nomT=i=>i?RIV[i-1][0]:unS()[0],colT=i=>i?RIV[i-1][1]:unS()[1];
// `te` es el partido por el tercer lugar, entre los que pierden la semifinal. Si pierdes tú, lo juegas.
const terT=t=>!!(t&&t.te&&!t.fin&&t.r===2&&t.te[0]===0&&t.te[2]===null),tuyoT=t=>terT(t)?t.te:t.ma[t.r][0],enT=t=>terT(t)?'el tercer lugar':RONL[t.r],RONT=t=>terT(t)?'Tercer lugar':RON[t.r];
const rivalT=()=>{const m=tuyoT(tor);return m[0]||m[1]},sTor=()=>({r:tor.r,rv:rivalT(),te:terT(tor)?1:0});      // tu partido siempre es el primero; tú eres el 0
const equipoT=i=>{const q=RIV[i-1];return{nom:q[0],cam:q[1],sho:q[2],lib:q[3],j:EQ[1].j}};      // los cuatro de siempre, con otra camiseta
function nuevoTorneo(f=pref.fmt){
  const mz=(a,b)=>{const v=[];for(let i=a;i<=b;i++)v.push(i);return v.sort(()=>Math.random()-.5)},v=[...mz(1,3),...mz(4,8),...mz(9,15)];     // los flojos salen primero; los duros esperan al otro lado
  const e=[0,...v];tor={f,r:0,ma:[mz(0,7).sort((a,b)=>a-b).map(i=>[e[i*2],e[i*2+1],null,null])],fin:''};guardaTor()}
function simula(m){               // los demás partidos
  const [a,b]=m,g=Math.random()<1/(1+Math.exp((b-a)*.28)),p=Math.random()*10|0;return[a,b,g?11:p,g?p:11]}
const ganaT=m=>m[2]>m[3]?m[0]:m[1],parejasT=w=>w.reduce((v,x,i)=>(i%2?v[v.length-1].push(x,null,null):v.push([x]),v),[]);
function cierraTorneo(gano){      // terminó tu partido
  const q=S.parciales.length>1?[S.eq[0].sets,S.eq[1].sets]:S.parciales[0]||[0,0],pon=m=>{const y=m[0]===0;m[2]=y?q[0]:q[1];m[3]=y?q[1]:q[0]},ter=terT(tor);
  if(ter){pon(tor.te);tor.ma[3][0]=simula(tor.ma[3][0]);tor.fin=gano?'tercero':'cuarto';guardaTor();return}
  const M=tor.ma[tor.r];M.forEach((m,i)=>{if(i)M[i]=simula(m);else pon(m)});
  if(tor.r===3){tor.fin=gano?'campeon':'fuera';if(gano){tor.n=1;pref.copas=(pref.copas|0)+1;guarda()}}
  else{
    if(tor.r===2)tor.te=[...M.map(m=>m[0]+m[1]-ganaT(m)),null,null];
    tor.ma.push(parejasT(M.map(ganaT)));
    if(gano){tor.r++;if(tor.te)tor.te=simula(tor.te)}
    else if(tor.r<2){                 // fuera: los demás siguen y el cuadro se completa hasta el campeón
      tor.fin='fuera';for(let k=tor.r+1;k<4;k++){const N=tor.ma[k]=tor.ma[k].map(simula);if(k===2)tor.te=simula(N.map(m=>m[0]+m[1]-ganaT(m)));if(k<3)tor.ma.push(parejasT(N.map(ganaT)))}}}
  guardaTor()}
const COPA='<svg viewBox="0 0 64 64" aria-hidden="true"><path fill="#ffd23c" d="M18 8h28v14c0 10-6 17-14 17s-14-7-14-17z"/><path fill="none" stroke="#ffd23c" stroke-width="5" d="M18 13H8c0 11 4 17 12 18M46 13h10c0 11-4 17-12 18"/><path fill="#ff6a1f" d="M28 38h8v9h-8z"/><path fill="#ffd23c" d="M19 47h26v8H19z"/></svg>';
const pasosT=t=>RONC.map((x,i)=>{const n=el('span',{textContent:x});if(t)n.className=t.r>i||t.fin==='campeon'?'ya':t.r===i?(t.fin?'no':'on'):'';return n});
/* Cuadro del torneo, como el de un mundial: ocho equipos arriba y ocho abajo, y las llaves se van cerrando hasta la copa del medio. */
const ESCU='M-17-19Q0-24 17-19V4Q17 17 0 24Q-17 17-17 4Z';
function escudo(i,x,y,k=1,o={}){      // escudo de un equipo: sus colores, un dibujo distinto y tres letras
  if(i===undefined||i===null)return`<g transform="translate(${x} ${y}) scale(${k})"><path d="${ESCU}" fill="#1b1813" stroke="#a8874a" stroke-width="1.5" stroke-dasharray="4 4"/><text y="6" class="q">?</text></g>`;
  const n=nomT(i),q=i?RIV[i-1]:[0,...(red.sala&&red.sala.un?red.sala.un.slice(1):[EQ[0].cam,EQ[0].sho,EQ[0].lib])],a=q[1],c=q[2],l=q[3],id='e'+(escudo.n=(escudo.n|0)+1),di=['M-20-26H-4V30H-20Z','M-20-4L20-22V-8L-20 10Z','M-20 8L0-6L20 8V22L0 8L-20 22Z','M0-26H20V30H0Z','M-20-26H20V-12H-20Z'][i%5];
  const tx=n.normalize('NFD').replace(/[^A-Za-z]/g,'').slice(0,3).toUpperCase();
  return`<g class="es${o.cae?' cae':''}${i?'':' tu'}" data-i="${i}" transform="translate(${x} ${y}) scale(${k})"><title>${n.replace(/[<&"]/g,'')}</title><clipPath id="${id}"><path d="${ESCU}"/></clipPath><g clip-path="url(#${id})"><path d="${ESCU}" fill="${a}"/><path d="${di}" fill="${c}" opacity=".5"/><path d="M-20 13H20V17H-20Z" fill="${l}"/></g><path d="${ESCU}" fill="none" stroke="${i?'#fff':'#ffd23c'}" stroke-width="${i?1.6:3}"/><text y="4">${tx}</text></g>`}
function cuadroT(t,toca){
  const X=(k,s)=>22.5*2**k+s*45*2**k,Y=[31,109,190,277],H=640,M=t.ma,li=[[],[],[]],es=[],nu=[];      // k: ronda, s: puesto dentro de su mitad
  const juega=(k,m)=>!t.fin&&k===t.r&&!terT(t)&&M[k][m][2]===null;
  for(let k=0;k<4;k++)for(let m=0;m<8>>k;m++){const p=M[k]&&M[k][m],ab=k<3&&m>=(4>>k);
    for(let z=0;z<2;z++){const s=k<3?(m%(4>>k))*2+z:z,i=p&&p[0]!==undefined?p[z]:undefined,ya=p&&p[2]!==null&&p[2]!==undefined,gana=ya&&ganaT(p)===i;let x,y;
      if(k<3){x=X(k,s);y=ab?H-Y[k]:Y[k]}else{x=180;y=z?H-Y[3]:Y[3]}
      es.push(escudo(i,x,y,[.95,1.08,1.2,1.42][k],{cae:ya&&!gana}));if(ya)nu.push(k===3?`<text class="n f${gana?' g':''}" x="${x+(z?-1:1)*50}" y="${y+7}">${p[2+z]}</text>`:`<text class="n${gana?' g':''}" x="${x+[0,0,0][k]}" y="${ab?y-[25,29,32][k]:y+[34,38,42][k]}">${p[2+z]}</text>`);
      if(k<3){const nx=X(k+1,s>>1),sg=ab?-1:1,o=ya?gana?i?1:2:0:i===0&&juega(k,m)?2:0,c=H*(ab?1:0),v=d=>c+sg*d;      // cada equipo baja, se junta con su rival y el que gana sigue por el centro
        li[o].push(`M${x} ${v(Y[k]+[22,25,28][k])}V${v(Y[k]+[43,46,48][k])}H${nx}V${v(Y[k+1]-[26,29,34][k])}`)}}}
  const f=M[3]&&M[3][0],ca=f&&f[2]!==null&&f[2]!==undefined?ganaT(f):null;
  const n=el('div',{className:'llave'});n.innerHTML=`<svg viewBox="0 0 360 ${H}" role="img" aria-label="Cuadro del torneo">${['#8a6a2c','#fff','#ffd23c'].map((c,k)=>`<path d="${li[k].join('')}" fill="none" stroke="${c}" stroke-width="${[1.6,2.4,4][k]}" stroke-linejoin="round" opacity="${[.75,.85,1][k]}"/>`).join('')}${es.join('')}${nu.join('')}<text class="r" x="272" y="${H/2+6}">FINAL</text><g transform="translate(58 ${H/2-30}) scale(.95)">${COPA.replace(/<svg[^>]*>|<\/svg>/g,'')}</g></svg>`;
  const pie=el('p',{className:'llaveN',ariaLive:'polite',textContent:ca!==null?`Campeón: ${nomT(ca)}`:'Toca un escudo para ver qué equipo es.'});
  n.onclick=e=>{const g_=e.target.closest('.es');if(!g_)return;const i=+g_.dataset.i;pie.textContent=nomT(i)+(i?`. ${TAC[TACR[i]].nom}.`:': tu equipo.')};
  const fila=(m,tit,cl)=>{const g_=m[2]!==null,w=g_?ganaT(m):-1,c=i=>`<svg viewBox="-21 -26 42 52" aria-hidden="true">${escudo(i,0,0)}</svg>`,q=el('div',{className:'vs '+cl});q.innerHTML=`<h3>${tit}</h3>${c(m[0])}<span class="${g_&&w!==m[0]?'cae':''}"></span><b>${g_?`${m[2]} – ${m[3]}`:'VS'}</b><span class="${g_&&w!==m[1]?'cae':''}"></span>${c(m[1])}`;const[a,b_]=q.querySelectorAll('span');a.textContent=nomT(m[0]);b_.textContent=nomT(m[1]);return q};
  const r=[n,pie];if(!t.fin)r.push(fila(tuyoT(t),'Tu próximo partido: '+RONT(t),'yo'));
  if(!terT(t))r.push(t.te?fila(t.te,'Tercer lugar',''):t.r>2?'':el('p',{className:'llaveN',textContent:'Los que pierdan la semifinal juegan por el tercer lugar.'}));return r}
const comoT=t=>{const m=tuyoT(t),i=m[0]||m[1];return t.fin||!i?[]:[el('p',{className:'como_',textContent:`${nomT(i)}: ${TAC[TACR[i]].nom[0].toLowerCase()+TAC[TACR[i]].nom.slice(1)}.`})]};
function finT_(t,n=el('div')){       // cómo terminó
  n.className='finT'+(t.fin==='campeon'?' copa':'');if(t.fin!=='campeon'){n.textContent=t.fin==='tercero'?'¡Tercer lugar! Te llevas el bronce.':t.fin==='cuarto'?'Cuarto lugar. ¡Estuviste muy cerca!':t.r===3?'Segundo lugar. ¡Perdiste la final por poco!':`Quedaste fuera en ${RONL[t.r]}. ¡A la próxima!`;return n}
  n.innerHTML=COPA;n.append(el('b',{textContent:'¡Campeón del torneo!'}),el('span',{textContent:(pref.copas|0)>1?`Ya tienes ${pref.copas} copas`:'Tu primera copa'}));return n}
function pintaTor(){
  const F=Object.keys(FMT).reverse(),g=leePartido(1),med=!!(tor&&!tor.fin&&g&&g.to===1);
  $('torF').hidden=!!(tor&&!tor.fin);
  $('torF').replaceChildren(...F.map(f=>{const n=el('button',{className:'sec',textContent:f==='playa'?'Playa':FMT[f].nom,onclick(){pref.fmt=f;guarda();pintaTor()}});n.setAttribute('aria-pressed',pref.fmt===f);return n}));
  $('torP').hidden=!!tor;$('torP').replaceChildren(...pasosT(tor));
  const T=$('torT');T.className='finT';
  if(!tor)T.textContent='Dieciséis equipos. Empiezas en octavos y cada rival es más fuerte que el anterior. Si pierdes, quedas fuera.';
  else if(tor.fin)finT_(tor,T);
  else T.textContent=`${RONT(tor)}, ${FMT[tor.f].nom}${tor.r===3?'. Al mejor de 3 sets':''}`;
  $('torL').replaceChildren(...(tor?[...cuadroT(tor),...comoT(tor)]:[]));
  $('torJ').textContent=!tor||tor.fin?(tor?'Empezar otro torneo':'Empezar torneo'):med?`Continuar: ${g.eq[0].pts} – ${g.eq[1].pts}`:'Jugar contra '+nomT(rivalT());
  $('torR').hidden=!(tor&&!tor.fin)}
/* ---------- Liga ----------
   Tres divisiones de ocho equipos. Siete jornadas, todos contra todos, tres puntos por ganar. Los dos primeros suben y los dos últimos bajan. */
const DIV=['Tercera división','Segunda división','Primera división'],LG='remate-liga',LGO='remate-liga-online';
// Hay dos ligas guardadas, como en el torneo: la de jugar solo y la de jugar en línea con amigos en tu equipo. `lig` es la que está en uso.
let lig=null,ligK='';
function usaLig(k){if(ligK===k)return;ligK=k;lig=null;try{const q=JSON.parse(localStorage.getItem(k)||'null');if(q&&FMT[q.f]&&Array.isArray(q.t)&&q.t.length===8&&q.j>=0&&q.j<=7&&DIV[q.d]){const d=ligDe(q);if(d&&d.t.slice(1).every(m=>m[0]>0)){d.u=Array.isArray(q.u)?q.u.filter(Array.isArray):[];lig=d}}}catch{}}
usaLig(LG);
const guardaLig=()=>{try{localStorage.setItem(ligK,JSON.stringify(lig))}catch{}};
function ligDe(q){                 // la liga que manda otro teléfono: solo números dentro de rango
  const n=(v,a,z)=>clamp(Math.round(fin_(v)),a,z);if(!FMT[q.f]||!DIV[q.d]||!Array.isArray(q.t)||q.t.length!==8||!q.t.every(Array.isArray))return null;
  const t=q.t.map(m=>[n(m[0],0,RIV.length),n(m[1],0,7),n(m[2],0,7),n(m[3],0,999),n(m[4],0,999)]);if(t[0][0])return null;
  return{f:q.f,d:q.d|0,n:n(q.n,1,9999),j:n(q.j,0,7),t,u:[],pu:n(q.pu,0,8),fin:['sube','queda','campeon','baja'].includes(q.fin)?q.fin:''}}
// después de la última jornada: misma gente, en la división que les toque
const otraTemp=f=>{const b_=lig&&lig.fin;nuevaLiga(b_?clamp(lig.d+(b_==='sube'?1:b_==='baja'?-1:0),0,2):0,f,b_?lig.n+1:1)};
function nuevaLiga(d=0,f=pref.fmt,n=1){        // t: [equipo, jugados, ganados, tantos a favor, en contra, última posición]
  const r=Array.from({length:7},(_,i)=>1+d*4+i).sort(()=>Math.random()-.5);lig={f,d,n,j:0,t:[0,...r].map(i=>[i,0,0,0,0]),u:[],fin:''};guardaLig()}
const paresL=j=>{const r=[1,2,3,4,5,6,7].map((_,i)=>1+(i+j)%7);return[[0,r[0]],[r[1],r[6]],[r[2],r[5]],[r[3],r[4]]]};
const rivL=(l=lig)=>l.t[paresL(l.j)[0][1]][0],nivL=()=>Math.min(3,lig.d+(rivL()-1-lig.d*4>=5?1:0));
const tablaL=(l=lig)=>l.t.slice().sort((a,c)=>c[2]-a[2]||(c[3]-c[4])-(a[3]-a[4])||c[3]-a[3]||a[0]-c[0]);
function cierraLiga(gano){
  const p=S.parciales[0]||[0,0];lig.u=paresL(lig.j).map(([x,y],i)=>{const a=lig.t[x],c=lig.t[y],m=i?simula([a[0],c[0]]):[a[0],c[0],...p];for(const[q,f,k]of[[a,m[2],m[3]],[c,m[3],m[2]]]){q[1]++;if(f>k)q[2]++;q[3]+=f;q[4]+=k}return m});
  lig.j++;if(lig.j>=7){const o=tablaL().findIndex(q=>!q[0]);lig.pu=o+1;lig.fin=o<2?lig.d<2?'sube':o?'queda':'campeon':o>5&&lig.d>0?'baja':'queda';if(lig.fin==='campeon'){pref.ligas=(pref.ligas|0)+1;guarda()}}
  guardaLig();return lig.fin?'Ver cómo quedó':'Seguir la liga'}
const finL=l=>`Quedaste en el puesto ${l.pu} de ${DIV[l.d]}. ${l.fin==='sube'?'¡Subes a '+DIV[l.d+1]+'!':l.fin==='baja'?'Bajas a '+DIV[l.d-1]+'.':'Sigues en la misma división.'}`;
const copaL=T=>{T.className='finT copa';T.innerHTML=COPA;T.append(el('b',{textContent:'¡Campeón de Primera!'}));return T};
function filasL(l){            // la tabla de posiciones
  const fila=(...c)=>c.map((x,i)=>el('span',{textContent:x,className:i>1?'n':''}));
  return[el('div',{className:'fl ca'},...fila('','Equipo','J','G','Dif','Pts')),...tablaL(l).map((q,i)=>{const n=el('div',{className:'fl'+(q[0]?'':' yo')+(i<2&&l.d<2?' su':i>5&&l.d?' ba':'')},...fila(i+1,nomT(q[0]),q[1],q[2],(q[3]-q[4]>0?'+':'')+(q[3]-q[4]),q[2]*3)),c=el('i');c.style.background=colT(q[0]);n.children[1].prepend(c);return n})]}
const comoL=l=>{const rv=l&&!l.fin?rivL(l):0,k=rv&&TAC[TACR[rv]].nom;return rv?`${nomT(rv)}: ${k[0].toLowerCase()+k.slice(1)}.`:''};
function pintaLig(){
  const g=leePartido(2),med=!!(lig&&!lig.fin&&g&&g.to===2),T=$('ligT'),F=Object.keys(FMT).reverse();T.className='finT';
  $('ligF').hidden=!!(lig&&!lig.fin);$('ligF').replaceChildren(...F.map(f=>{const n=el('button',{className:'sec',textContent:f==='playa'?'Playa':FMT[f].nom,onclick(){pref.fmt=f;guarda();pintaLig()}});n.setAttribute('aria-pressed',pref.fmt===f);return n}));
  if(!lig){T.textContent='Ocho equipos, siete jornadas. Empiezas en Tercera: los dos primeros suben y los dos últimos bajan.'}
  else if(lig.fin==='campeon')copaL(T);
  else T.textContent=lig.fin?finL(lig):`${DIV[lig.d]}, ${FMT[lig.f].nom}. Jornada ${lig.j+1} de 7`;
  $('ligL').replaceChildren(...(lig?filasL(lig):[]));$('ligC').textContent=comoL(lig);
  $('ligJ').textContent=!lig?'Empezar la liga':lig.fin?'Siguiente temporada':med?`Continuar: ${g.eq[0].pts} – ${g.eq[1].pts}`:'Jugar contra '+nomT(rivL());$('ligR').hidden=!lig}
function abreLig(){usaLig(LG);ver('lig');pintaLig()}
$('ligB').onclick=abreLig;$('ligX').onclick=()=>{ver('ini');pintaIni()};
$('ligJ').onclick=()=>{if(!lig||lig.fin){otraTemp(pref.fmt);pintaLig();return}const g=leePartido(2);if(g)empieza(g);else empieza(null,null,'lig')};
{let t=0;$('ligR').onclick=()=>{const n=$('ligR'),x='Empezar de cero';if(performance.now()-t>4000){t=performance.now();n.textContent='¿Seguro? Toca otra vez';setTimeout(()=>{n.textContent=x},4000);return}t=0;n.textContent=x;borraPartido(2);lig=null;guardaLig();pintaLig()}}
function abreTor(){usaTor(TG);ver('tor');pintaTor();$('tor').firstElementChild.scrollTop=$('tor').scrollTop=0}
$('ligO').onclick=()=>{modoOnl('lig');diOnl('');ver('onl')};
$('torO').onclick=()=>{modoOnl('tor');diOnl('');ver('onl')};
$('numB').onclick=()=>{ver('nums');pintaNums()};$('numX').onclick=()=>{ver('ini');pintaIni()};
$('torB').onclick=abreTor;$('torX').onclick=()=>{ver('ini');pintaIni()};
$('torJ').onclick=()=>{if(!tor||tor.fin){nuevoTorneo();pintaTor();return}const g=leePartido(1);if(g)empieza(g);else empieza(null,null,true)};
{let t=0;$('torR').onclick=()=>{const n=$('torR');if(performance.now()-t>4000){t=performance.now();n.textContent='¿Seguro? Toca otra vez';setTimeout(()=>{n.textContent='Abandonar torneo'},4000);return}t=0;n.textContent='Abandonar torneo';borraPartido(1);tor=null;guardaTor();pintaTor()}}

/* ---------- Cuenta ----------
   Lo guardado vive en el teléfono; con cuenta, además se copia al servidor. Cada parte lleva la hora de su último cambio:
   si dos teléfonos avanzan a la vez, se queda lo más nuevo de cada parte y los récords se suman por el más alto.
   La contraseña no sale del teléfono: se manda una clave derivada. La sesión va en una galleta que esta página no puede leer. */
const CU='remate-cuenta',CKS=['remate6x6','remate6x6-rachas',DN,...PGS,TG,TGO,LG,LGO,HN];
let cu=null,cuHay=false,cuVa=false,cuU=0,cuL=0,cuV='',cuCod='',cuMsg='',cuUltU='';
try{const q=JSON.parse(localStorage.getItem(CU)||'null');if(q&&typeof q.u==='string'&&q.t&&q.h)cu=q}catch{}
const cuG=()=>{try{cu?localStorage.setItem(CU,JSON.stringify(cu)):localStorage.removeItem(CU)}catch{}};
const jso=s=>{try{return JSON.parse(s)}catch{return null}};
const resu=s=>{if(s===null)return'';let h=5381;for(let i=0;i<s.length;i++)h=h*33^s.charCodeAt(i);return s.length+'.'+(h>>>0).toString(36)};
function cuLee(k){            // como se guarda en la cuenta: sin lo que es de cada teléfono
  let s=null;try{s=localStorage.getItem(k)}catch{}if(s===null||k!=='remate6x6')return s;
  const o=jso(s)||{},q={};for(const c of Object.keys(o).sort())if(c!=='mudo'&&c!=='ligero')q[c]=o[c];return JSON.stringify(q)}
function cuPon(k,s){try{if(s===null)localStorage.removeItem(k);else localStorage.setItem(k,k==='remate6x6'?JSON.stringify({...jso(s),tuto:1,mudo:pref.mudo,ligero:pref.ligero}):s)}catch{}}
function cuMira(){let c=false,q=null;try{q=localStorage.getItem(CU)}catch{}
  if(q===null){cu=null;return}            // el navegador borró lo guardado (u otra pestaña cerró la sesión): ese vacío no se sube
  for(const k of CKS){const h=resu(cuLee(k));if(!h&&(k===DN||k.startsWith('remate6x6')&&k!==PG))continue;if(cu.h[k]!==h){if(cu.h[k]===undefined&&!h)continue;cu.h[k]=h;cu.t[k]=Date.now();cu.s=c=true}}if(c)cuG()}   // lo que cambió desde la última vez
const cuDoc=()=>Object.fromEntries(CKS.filter(k=>cu.t[k]).map(k=>[k,[cu.t[k],cuLee(k)]]));
async function cuPide(que,m={},vivo){
  try{let l=LEJOS&&localStorage.getItem(LLA);const r=await fetch(SRV+'cuenta/'+que,{method:'POST',headers:{'content-type':'application/json',...(l?{authorization:'Bearer '+l}:{})},body:JSON.stringify(m),credentials:'same-origin',keepalive:!!vivo});
    const o=await r.json();if(!o||typeof o!=='object')return null;
    if(LEJOS&&'llave'in o){if(o.llave)localStorage.setItem(LLA,o.llave);else localStorage.removeItem(LLA);delete o.llave}      // desde otra dirección no hay galleta: la llave de la sesión se guarda aquí
    return o}catch{return null}}
const LLA='remate-llave';
async function cuClave(u,p){   // tarda a propósito: así no se puede adivinar probando millones
  const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(p.normalize('NFC')),'PBKDF2',false,['deriveBits']);
  return[...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:e.encode('remate|'+u),iterations:600000},k,256))].map(x=>x.toString(16).padStart(2,'0')).join('')}
const cuUs=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
function cuJunta(k,a,c){      // a: lo de aquí [hora, texto], c: lo de la cuenta
  if(!a)return c;if(!c)return a;const n=a[0]>c[0]?a:c,o=n===a?c:a,x=jso(n[1]),y=jso(o[1]);if(a[1]===c[1]||!x||!y)return n;
  const mx=(l,z=x)=>{for(const f of l)if((+y[f]||0)>(+z[f]||0))z[f]=y[f]};
  if(k===DN&&Array.isArray(x.h)&&Array.isArray(y.h)){mx(['pj','g','me','r','b','a','d','km','mp']);const v=new Set(x.h.map(q=>q[0]));x.h=x.h.concat(y.h.filter(q=>!v.has(q[0]))).sort((q,w)=>w[0]-q[0]).slice(0,20)}
  else if(k==='remate6x6')mx(['copas']);else if(k==='remate6x6-rachas')mx(Object.keys(y));else return n;
  return[n[0],JSON.stringify(x)]}
const cuQuieto=()=>!S.red&&!tut&&!ent&&S.modo!=='juego'&&['ini','cue','tut'].some(k=>!$(k).hidden);
function cuPonTodo(v,d,m){     // deja el teléfono igual que el resultado m; true si algo cambió aquí
  let c=false;cu.v=v;cu.s=false;for(const k of CKS){const q=m[k];if(!q)continue;
    if(q[1]!==cuLee(k)){cuPon(k,q[1]);c=true}
    cu.t[k]=q[0];cu.h[k]=resu(cuLee(k));if(!d[k]||d[k][1]!==q[1])cu.s=true}
  cuG();return c}
const cuRe=()=>{const i=window.enIntro;if(i&&i.va){i.luego=cuRe;return}limpio();if(!i)try{sessionStorage.setItem('remate-intro','1')}catch{}location.reload()};      // con la intro en marcha espera a que acabe; después no la repite
function cuTrae(r){            // llegó una copia más nueva de la cuenta: se junta con lo de aquí
  if(!cuQuieto())return false;cuMira();if(!cu)return false;const a=cuDoc(),m={};for(const k of CKS){const q=cuJunta(k,a[k],r.d[k]);if(q)m[k]=q}
  if(cuPonTodo(r.v,r.d,m)){cuRe();return true}return false}
function cuFuera(t){if(cu)cuUltU=cu.u;cu=null;cuG();cuMsg=t||'';cuPinta()}
async function cuSube(ya){     // manda lo nuevo
  if(!cu||cuVa)return;cuMira();if(!cu||!cu.s||!ya&&Date.now()-cuU<25000)return;cuVa=true;cuU=Date.now();
  const d=cuDoc(),r=await cuPide('guardar',{u:cu.u,v:cu.v,d},ya==='sale');cuVa=false;if(!cu)return;
  if(r&&r.no){cuFuera('La sesión se cerró. Entra otra vez para seguir guardando.');return}
  if(r&&r.choca){if(!cuTrae(r)&&cu&&cu.v===r.v)return cuSube(true);return}
  if(r&&r.v){cu.v=r.v;cu.s=false;cu.g=Date.now();cuG();cuMira()}if(!cuV)cuPinta()}
async function cuMiraNube(){   // al abrir o al volver al juego: ¿hay algo más nuevo?
  if(!/^https?:$/.test(location.protocol)||!window.crypto||!crypto.subtle)return;cuL=Date.now();
  const r=await cuPide('leer');if(!r||!(r.no||r.d))return;cuHay=true;$('cueB').hidden=false;$('nuC').hidden=!!cu||!r.no;
  if(r.no){if(cu)cuFuera('La sesión se cerró. Entra otra vez para seguir guardando.');return}
  if(!cu||cu.u!==r.u){cuEntra(r);return}
  if(r.v>cu.v){cuTrae(r)}else cuSube(true)}
const cuAlgo=()=>mis.pj>0||!!(lig||hi||leePartido()||pref.copas);
function cuEntra(r){           // recién entró en este teléfono
  if(!cuQuieto())return;const nada={u:r.u,v:r.v,t:{},h:{},s:false,g:Date.now()};
  const usa=()=>{cu=nada;for(const k of CKS)cuPon(k,r.d[k]?r.d[k][1]:null);cuPonTodo(r.v,r.d,r.d);cuRe()};
  const deja=()=>{cu=nada;cuG();cuMira();for(const k of CKS)if(!cu.t[k]&&r.d[k])cu.t[k]=Date.now();cu.s=true;cuG();cuSube(true);cuVe('')};
  if(!cuAlgo())return usa();
  cuDos=[usa,deja,r];ver('cue');cuVe('dos')}
let cuDos=null;
const cuCuando=t=>{const m=(Date.now()-t)/6e4|0;return m<1?'hace un momento':m<60?`hace ${m} min`:m<1440?`hace ${m/60|0} h`:`el ${new Date(t).toLocaleDateString()}`};
function cuVe(v){cuV=v;cuMsg='';cuPinta()}
function cuPinta(){
  $('cueB').classList.toggle('si',!!cu);if($('cue').hidden)return;
  const C=$('cueC'),v=cuV||(cu?'yo':cuUltU?'entrar':'crear'),p=(t,c)=>el('p',{textContent:t,className:c||''}),b_=(t,f,c='sec')=>{const n=el('button',{type:'button',className:c,textContent:t});n.onclick=f;return n};
  const campo=(id,t,o)=>el('label',{textContent:t},el('input',{id,autocapitalize:'none',spellcheck:false,required:true,...o}));
  const msg=el('p',{id:'cueM',textContent:cuMsg});msg.setAttribute('role','alert');
  const contra=(t,nueva)=>{const l=campo('cueP',t,{type:'password',autocomplete:nueva?'new-password':'current-password',maxLength:72}),i=l.lastChild,o=b_('Ver',()=>{const q=i.type==='password';i.type=q?'text':'password';o.textContent=q?'Ocultar':'Ver'});return el('div',{className:'jun'},l,o)};
  const forma=(bot,hace,...h)=>{const f=el('form',{className:'col'},...h,msg,el('button',{className:'gr',textContent:bot}));f.onsubmit=async e=>{e.preventDefault();const q=f.lastChild;if(q.disabled)return;q.disabled=true;q.textContent='Un momento…';cuMsg='';const m=await hace(id=>f.querySelector('#'+id).value).catch(()=>'No se pudo. Prueba otra vez');q.disabled=false;q.textContent=bot;if(typeof m==='string'){cuMsg=m;msg.textContent=m}};return f};
  const usu=()=>campo('cueU','Usuario',{autocomplete:'username',maxLength:16,value:cuUltU});
  const revisa=(u,c)=>!/^[a-z0-9_]{3,16}$/.test(u)?'El usuario lleva de 3 a 16 letras o números, sin espacios':c.length<8?'La contraseña lleva 8 signos o más':c.toLowerCase()===u?'La contraseña no puede ser igual al usuario':'';
  const RED='No hay conexión. Prueba otra vez';let h;$('cueX').hidden=v==='cod'||v==='dos';
  if(v==='crear'||v==='entrar'){
    const cr=v==='crear',ta=el('div',{className:'tres_ dosT'},...[['crear','Crear cuenta'],['entrar','Entrar']].map(([k,t])=>{const n=b_(t,()=>{const u=$('cueU');if(u)cuUltU=u.value;cuVe(k)},'');n.setAttribute('aria-pressed',k===v);return n}));
    h=[ta,p(cr?'Tus récords, copas, liga, torneo y ajustes quedan a salvo aunque cambies de teléfono. Lo que ya ganaste se guarda también.':'Entra y sigues donde te quedaste.'),
      forma(cr?'Crear cuenta':'Entrar',async q=>{const u=cuUltU=cuUs(q('cueU')),c=q('cueP'),m=cr?revisa(u,c):!u||!c?'Escribe tu usuario y tu contraseña':'';if(m)return m;const k=await cuClave(u,c);
        if(cr){const n={u,v:0,t:{},h:{},s:false};if(!pref.nom){pref.nom=corto(q('cueU').trim());guarda()}cu=n;cuG();cuMira();const d=cuDoc();cu=null;const r=await cuPide('crear',{u,k,d});if(!r||r.e)cuG();if(!r)return RED;if(r.e)return r.e;
          cu={...n,v:r.v,s:false,g:Date.now()};cuG();cuCod=r.r;cuVe('cod');return}
        const r=await cuPide('entrar',{u,k});if(!r)return RED;if(r.e)return r.e;cuEntra(r)},usu(),contra('Contraseña',cr)),
      cr?p('No pongas tu nombre completo ni tu correo como usuario.','peq'):b_('Olvidé mi contraseña',()=>{cuUltU=$('cueU').value;cuVe('olv')})]}
  else if(v==='olv')h=[p('Escribe el código de recuperación que te dimos al crear la cuenta y una contraseña nueva. En los demás teléfonos tendrás que entrar otra vez.'),
      forma('Cambiar contraseña',async q=>{const u=cuUltU=cuUs(q('cueU')),c=q('cueP'),m=revisa(u,c);if(m)return m;const r=await cuPide('recuperar',{u,r:q('cueR'),k:await cuClave(u,c)});if(!r)return RED;if(r.e)return r.e;cuDos=r;cuCod=r.r;cuVe('cod')},
        usu(),campo('cueR','Código de recuperación',{autocomplete:'off',maxLength:24,autocapitalize:'characters',placeholder:'XXXX-XXXX-XXXX-XXXX'}),contra('Contraseña nueva',true)),b_('Volver a entrar',()=>cuVe('entrar'))];
  else if(v==='cod'){const t=cuCod.match(/.{4}/g).join('-'),n=b_('Copiar',async()=>{try{await navigator.clipboard.writeText(`Remate. Usuario: ${cuUltU}. Código de recuperación: ${t}`);n.textContent='Copiado'}catch{n.textContent='Cópialo a mano'}});
    h=[el('h3',{textContent:'Guarda este código'}),el('output',{id:'cueK',textContent:t}),p('Es la única forma de recuperar tu cuenta si olvidas la contraseña. No lo vamos a enseñar otra vez: anótalo o hazle una captura.'),el('div',{className:'pie'},n,b_('Ya lo guardé',()=>{const r=cuDos;cuCod='';cuDos=null;if(r)cuEntra(r);else cuVe('')},'gr'))]}
  else if(v==='dos'){const n=jso((cuDos[2].d[DN]||[])[1])||{};
    h=[el('h3',{textContent:'¿Con cuál sigues?'}),p('Este teléfono ya tiene partidas guardadas. Te quedas con una de las dos y la otra se borra.'),
      b_(`Mi cuenta (${n.pj|0} partidos)`,()=>cuDos[0](),'gr'),b_(`Este teléfono (${mis.pj} partidos)`,()=>{const f=cuDos[1];cuDos=null;f()})]}
  else if(v==='bor')h=[p('Se borran para siempre tu cuenta y su copia. Lo que está en este teléfono se queda.'),forma('Borrar mi cuenta',async q=>{const r=await cuPide('borrar',{k:await cuClave(cu.u,q('cueP'))});if(!r)return RED;if(r.e)return r.e;cuV='';cuFuera(r.no?'La sesión ya estaba cerrada.':'Cuenta borrada.')},contra('Tu contraseña')),b_('Cancelar',()=>cuVe(''))];
  else h=[el('div',{className:'quien'},el('b',{textContent:cu.u}),el('span',{textContent:cu.s?'Falta guardar lo último. Se guarda solo cuando haya conexión.':cu.g?`Todo guardado ${cuCuando(cu.g)}`:'Todo guardado'})),p('Se guarda solo mientras juegas. En otro teléfono, entra con tu usuario y sigues donde ibas.'),msg,
      b_('Guardar ahora',async()=>{await cuSube(true);if(cu&&cu.s){cuMsg='No hay conexión. Prueba otra vez';cuPinta()}},'gr'),
      b_('Cerrar sesión',async()=>{await cuSube(true);if(!cu)return;if(cu.s||!await cuPide('salir')){cuMsg='Sin conexión no cierro la sesión, para que no pierdas lo último';cuPinta();return}
        for(const k of CKS)if(k!=='remate6x6')cuPon(k,null);cuPon('remate6x6','{}');cu=null;cuG();cuRe()}),b_('Borrar cuenta',()=>cuVe('bor'))];
  C.replaceChildren(...h)}
$('cueB').onclick=$('nuC').onclick=()=>{ver('cue');cuVe('')};$('cueX').onclick=()=>{cuV='';cuMsg='';ver('ini');pintaIni()};
setInterval(()=>{if(cu&&!document.hidden)cuSube()},10000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)cuSube('sale');else if(cuHay&&Date.now()-cuL>60000&&cuQuieto()&&(!cuV||cu))cuMiraNube()});
if(cu)$('cueB').hidden=false;cuMiraNube();cuPinta();

const esperaH=()=>{let k=0;const t=setInterval(()=>{if(++k>900||$('heroV').firstChild)clearInterval(t);else if(!$('ini').hidden&&nDemo>12)pintaIni()},150)};      // cuando el 3D ya dibujó algo, sale tu jugador
if(quiere3)import('./tres.js?v=7d709f0e').then(async m=>{await m.listo;R3=m.arranca();if(!R3)return;window.__r3=R3;nDemo=0;document.body.classList.add('tres');esperaH();
  const c=el('div',{id:'sel3'}),t3=el('p'),bo=(k,v,t)=>{const q=el('button',{textContent:t,onclick(){R3.pon(k,k==='noche'?+v:v);pinta()}});q.dataset.k=k;q.dataset.v=v;return q};
  c.append(el('p',{textContent:'Luz de la playa y la cancha urbana'}),el('div',{},bo('noche',0,'De día'),bo('noche',1,'De noche')),t3,el('div',{},bo('off',1,'Sin 3D'),bo('cal',0,'Rápidos'),bo('cal',1,'Medios'),bo('cal',2,'Altos')));
  const pinta=()=>{const f=R3.cfg;$('graf').hidden=!f.off;t3.textContent=f.off?'Gráficos 3D':`Gráficos 3D (va a ${R3.info.fps} fps)`;c.querySelectorAll('button').forEach(q=>{const{k,v}=q.dataset;q.classList.toggle('on',k==='off'?!!f.off:!f.off&&(k==='noche'?String(f.noche?1:0):String(f[k]))===v);if(k==='noche')q.disabled=f.est==='arcade'||!!f.off})};
  $('pau').firstElementChild.append(c);pinta();setInterval(()=>{if(!$('pau').hidden)pinta()},700);
}).catch(e=>console.warn('Sin 3D:',e));
window.__r={TOM,TOMS,repToma,repDibuja,dibuja,repToca,momRem,get momB(){return momB},ritmo,aguja,LLEG,FOTOS,revelaFoto,hisVa,hisHecho,abreHis,sigueEsc,hLee,CAPS,get his(){return his},get esc(){return esc},abreCre,heroe,get cre(){return cre},get hi(){return hi},luce,rep,repGraba,get lig(){return lig},abreLig,cierraLiga,nuevaLiga,get mus(){return mus},get ac(){return ac},audio,cuadro,replan0(){trasToque()},TAC,mis,get tor(){return tor},usaTor,nuevoTorneo,abreTor,foto,S,b,tick,nuevo,yo,us:()=>us,red,fx,get ra(){return ra},get plan(){return plan},get ctl(){return ctl},inp,mira,recto,globo,libre,DIF,pref,para(v){pausa=v},get tut(){return tut},TUT,abreTuto,dale,get ent(){return ent},EJ,abreEnt,cambiaEj,empiezaEnt,get cam(){return cam},get cs(){return cs},P,baja,sube,empieza,FMT};
}
