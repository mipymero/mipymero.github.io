// Esqueleto compartido por la fábrica de cuerpos (cuerpo.mjs) y por el juego (fuente.js).
// Coordenadas del cuerpo: x adelante, y izquierda, z arriba, para 1.85 m. Cada hueso es una matriz 3x4: ejes X,Y,Z y origen.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const uni=a=>{const n=Math.hypot(...a)||1;return[a[0]/n,a[1]/n,a[2]/n]};
export{sub,add,dot,cruz,uni};
export const HUESO=['cadera','pecho','cabeza','brazoI','brazoD','anteI','anteD','musloI','musloD','piernaI','piernaD','pieI','pieD',
  'manoI','dedoI','puntaI','indiceI','yemaI','manoD','dedoD','puntaD','indiceD','yemaD'];
export const TOB=.075;                         // altura del tobillo sobre el piso
export const BR=.305,AB=.265;                 // largo del brazo y del antebrazo
// codo o rodilla: dos tramos (l y m de largo) que llegan de a hasta q, doblados hacia `h`
export function dobla(a,q,l,h,m=l){
  let d=sub(q,a),n=Math.hypot(...d)||.01;const u=uni(d);if(n>.995*(l+m)){n=.995*(l+m);q=add(a,u,n)}else if(n<.12){n=.12;q=add(a,u,n)}
  const p=uni(add(h,u,-dot(h,u))),x=(n*n+l*l-m*m)/(2*n),e=Math.sqrt(Math.max(0,l*l-x*x));return[add(add(a,u,x),p,e),q]}
const sua=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
/* hacia dónde sale el codo: con la mano abajo, atrás y pegado al cuerpo; con la mano arriba, hacia afuera. ab lo abre a propósito (manos en la cintura) */
function codo(s,m,l,fr,iz,ab){const u=sua(-.12,.3,m[2]-s[2]),a=(1-u)*(.2+ab)+u*1;return add(add([0,0,-.35-.15*u],fr,-1+.75*u),iz,l*a)}
// ejes con Y a lo largo del hueso y Z lo más parecido a `ref`
function ejes(y,ref){y=uni(y);const x=uni(cruz(y,ref));return[x,y,cruz(x,y)]}
/* J: puntos h, c, i, d, pi, pd en [adelante, derecha, arriba]. mira: giro y cabeceo de la cabeza. Devuelve 13 huesos [X,Y,Z,O]. */
const gira=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]};
// J.g = [giro de la cadera, giro de los hombros]: el tronco se tuerce, no se mueve en bloque
export function huesos(J,mira=[0,0],punta=0){
  const L=q=>[q[0],-q[1],q[2]],h=L(J.h),c=L(J.c),up=uni(sub(c,h)),[gc,gh]=J.g||[0,0],iz=gira([0,1,0],gc),fr=uni(cruz(iz,up)),ih=gira([0,1,0],gh),fh=uni(cruz(ih,up));
  const ho=J.hom||.185,cla=(l,q)=>{const s=J.bz?sua(-.15,.42,q[2]-J.c[2]):0;return add(add(c,ih,l*(ho-.03*s)),up,-.03+.055*s)},hi=cla(1,J.i),hd=cla(-1,J.d),ci=add(h,iz,.085),cd=add(h,iz,-.085);
  const pie=q=>{const r=L(q);return[r[0],r[1],r[2]+TOB]};
  const[ki,fi]=dobla(ci,pie(J.pi),.47,add(add([0,0,0],fr,1),iz,.12)),[kd,fd]=dobla(cd,pie(J.pd),.47,add(add([0,0,0],fr,1),iz,-.12));
  const ab=J.ab||[0,0],qi=L(J.i),qd=L(J.d),// brazos a la medida del dibujo: más cortos colgando, y completos al alcanzar la pelota arriba
    bz=q=>J.bz?J.bz+(1-J.bz)*sua(0,.3,q[2]-hi[2]):1,fi_=bz(qi),fd_=bz(qd),[ei,mi]=dobla(hi,qi,BR*fi_,codo(hi,qi,1,fh,ih,ab[0]),AB*fi_),[ed,md]=dobla(hd,qd,BR*fd_,codo(hd,qd,-1,fh,ih,ab[1]),AB*fd_);
  const o=[[...ejes(up,fr),h],[...ejes(up,fh),c]];
  // cabeza: más derecha que el tronco, y mirando hacia donde le digan
  const cu=uni(add(up,[0,0,1],1.1)),[gy,gp]=mira,cg=Math.cos(gy),sg=Math.sin(gy),ic=[0,1,0],f0=uni(cruz(ic,cu)),fz=uni(add(add(add([0,0,0],f0,cg),ic,sg),cu,gp));
  const cx=ejes(uni(add(cu,fz,-dot(cu,fz))),fz);o.push([...cx,add(add(c,up,.1),cu,.105)]);
  const lim=(a,k,m)=>{const n=uni(cruz(sub(k,a),sub(m,k)));return[[...ejes(sub(k,a),n),a],[...ejes(sub(m,k),n),k]]};
  const[bi,ai]=lim(hi,ei,mi),[bd,ad]=lim(hd,ed,md),[ui,si]=lim(ci,ki,fi),[ud,sd]=lim(cd,kd,fd);
  if(J.bz)for(const[b,f]of[[bi,fi_],[ai,fi_],[bd,fd_],[ad,fd_]])b[1]=b[1].map(v=>v*f);
  o.push(bi,bd,ai,ad,ui,ud,si,sd);
  const pu=J.pu||[0,0];for(const[f,s,g]of[[fi,si,pu[0]],[fd,sd,pu[1]]]){if(Math.abs(g)>.01){o.push([...ejes([Math.cos(g),0,-Math.sin(g)],[Math.sin(g),0,Math.cos(g)]),f]);continue}const pl=[1,0,0],ab=uni(s[1]),y=uni(add([fr[0],fr[1],0],ab,punta));o.push([...ejes(punta?y:pl[0]*fr[0]>=0?uni([Math.max(.2,fr[0]),0,punta?0:0]):[1,0,0],[0,0,1]),f])}
  return o}
const s=Math.SQRT1_2,lb=(BR+AB)*.99;
export const REPOSO={h:[0,0,.95],c:[0,0,1.46],i:[.03,-.185-lb*s,1.43-lb*s],d:[.03,.185+lb*s,1.43-lb*s],pi:[0,-.1,.95-.932-TOB],pd:[0,.1,.95-.932-TOB]};
/* Manos: cinco huesos cada una (palma, dedos, puntas, índice y su punta). ma = [[hacia dónde mira la palma, doblez, doblez del índice] izquierda, derecha].
   El doblez va de 0 (abierta) a 1.6 (puño). */
export const MANO={ny:.092,fa:.036};         // dónde empiezan los dedos y a qué distancia doblan
const eje=(h,p)=>[0,1,2].map(i=>h[3][i]+h[0][i]*p[0]+h[1][i]*p[1]+h[2][i]*p[2]);
const giraY=([X,Y,Z],a,O)=>{const c=Math.cos(a),s=Math.sin(a);return[add(add([0,0,0],X,c),Z,-s),Y,add(add([0,0,0],X,s),Z,c),O]};
const giraZ=([X,Y,Z],a,O)=>{const c=Math.cos(a),s=Math.sin(a);return[add(add([0,0,0],X,c),Y,s),add(add([0,0,0],X,-s),Y,c),Z,O]};
export function manos(H,ma,g=1,suel){
  const r=[];for(let l=0;l<2;l++){const[t,c,ci=c,mu=0]=ma[l],F=H[5+l],gi=t?Math.atan2(dot(t,F[2]),-dot(t,F[0])):0,m=giraZ(giraY(F,gi,eje(F,[0,AB,0])),mu,eje(F,[0,AB,0]));r.push(m);
    for(const k of[c,ci]){const d=giraZ(m,k,eje(m,[0,MANO.ny*g,0]));r.push(d,giraZ(d,k*1.15,eje(d,[0,MANO.fa*g,0])))}}
  if(suel)for(let l=0;l<2;l++){const c=ma[l][1],m=r[l*5];for(const e of[.1,.2]){const k=c+e*Math.min(1,Math.abs(c)*1.6+.25),d=giraZ(m,k,eje(m,[0,MANO.ny*g,0]));suel.push(d,giraZ(d,k*1.15,eje(d,[0,MANO.fa*g,0])))}}      // anular y meñique, cada uno un poco más cerrado
  return r}
/* Mano en la pelota: juego.js calcula la muñeca como si el brazo estuviera recto; aquí se corrige con el codo de verdad, para que la palma quede apoyada y los dedos no se metan dentro.
   J.pa = por mano, {B: centro de la pelota, u: hacia dónde sale, r: radio, W y mu: lo calculado, w: cuánto manda}. */
export function alcanza(J,mira,g=1){
  const Q={...J,m:[...(J.m||[])]};for(let v=0;v<5;v++){const H=huesos(Q,mira);J.pa.forEach((a,l)=>{if(!a)return;const F=uni(H[5+l][1]),B=[a.B[0],-a.B[1],a.B[2]],u=[a.u[0],-a.u[1],a.u[2]],q=Math.max(-1,Math.min(1,dot(u,F))),mu=Math.max(-.75,Math.min(1.05,-Math.asin(q)));
    let N=add(u,F,-q);if(Math.hypot(...N)<.2)N=add(N,add([0,0,1],F,-F[2]),-.3);N=uni(N);const n=add(N.map(x=>x*Math.cos(mu)),F,-Math.sin(mu)),Y=add(F.map(x=>x*Math.cos(mu)),N,Math.sin(mu)),W=add(add(B,n,-a.r-.022),Y,-.082*g),k=l?'d':'i',b=J[k],w=a.w,h=v?.7:1;
    const T=[b[0]+(W[0]-a.W[0])*w,b[1]+(-W[1]-a.W[1])*w,b[2]+(W[2]-a.W[2])*w];Q[k]=Q[k].map((x,i)=>x+(T[i]-x)*h);const m=J.m[l];Q.m[l]=[m[0].map((x,i)=>x+([N[0],N[1],N[2]][i]-x)*w),m[1],m[2],m[3]+(mu-a.mu)*w]})}
  return Q}
// cómo van las manos si la pose no lo dice: abiertas y de frente cuando están arriba, juntas al recibir, sueltas a los lados
export function agarre(J){const j=sua(.24,.1,Math.hypot(J.i[0]-J.d[0],J.i[1]-J.d[1],J.i[2]-J.d[2]))*sua(1.5,1.2,J.i[2]);
  return['i','d'].map((k,l)=>{if(J.m&&J.m[l])return J.m[l];const u=sua(J.c[2]-.1,J.c[2]+.22,J[k][2]);return[[u+.12,(l?1:-1)*(1-u*.75),-.1*u],.5-.38*u+.67*j,.3-.2*u+.85*j,0]})}
