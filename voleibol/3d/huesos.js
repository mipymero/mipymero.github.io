// Esqueleto compartido por la fábrica de cuerpos (cuerpo.mjs) y por el juego (fuente.js).
// Coordenadas del cuerpo: x adelante, y izquierda, z arriba, para 1.85 m. Cada hueso es una matriz 3x4: ejes X,Y,Z y origen.
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cruz=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const uni=a=>{const n=Math.hypot(...a)||1;return[a[0]/n,a[1]/n,a[2]/n]};
export{sub,add,dot,cruz,uni};
export const HUESO=['cadera','pecho','cabeza','brazoI','brazoD','anteI','anteD','musloI','musloD','piernaI','piernaD','pieI','pieD'];
export const TOB=.075;                         // altura del tobillo sobre el piso
// codo o rodilla: dos tramos iguales que llegan de a hasta q, doblados hacia `h`
export function dobla(a,q,l,h){
  let d=sub(q,a),n=Math.hypot(...d)||.01;const u=uni(d);if(n>1.99*l){n=1.99*l;q=add(a,u,n)}
  const p=uni(add(h,u,-dot(h,u))),e=Math.sqrt(Math.max(0,l*l-n*n/4));return[add(add(a,u,n/2),p,e),q]}
// ejes con Y a lo largo del hueso y Z lo más parecido a `ref`
function ejes(y,ref){y=uni(y);const x=uni(cruz(y,ref));return[x,y,cruz(x,y)]}
/* J: puntos h, c, i, d, pi, pd en [adelante, derecha, arriba]. mira: giro y cabeceo de la cabeza. Devuelve 13 huesos [X,Y,Z,O]. */
const gira=(v,a)=>{const c=Math.cos(a),s=Math.sin(a);return[v[0]*c-v[1]*s,v[0]*s+v[1]*c,v[2]]};
// J.g = [giro de la cadera, giro de los hombros]: el tronco se tuerce, no se mueve en bloque
export function huesos(J,mira=[0,0],punta=0){
  const L=q=>[q[0],-q[1],q[2]],h=L(J.h),c=L(J.c),up=uni(sub(c,h)),[gc,gh]=J.g||[0,0],iz=gira([0,1,0],gc),fr=uni(cruz(iz,up)),ih=gira([0,1,0],gh),fh=uni(cruz(ih,up));
  const hi=add(add(c,ih,.185),up,-.03),hd=add(add(c,ih,-.185),up,-.03),ci=add(h,iz,.085),cd=add(h,iz,-.085);
  const pie=q=>{const r=L(q);return[r[0],r[1],r[2]+TOB]};
  const[ki,fi]=dobla(ci,pie(J.pi),.47,add(add([0,0,0],fr,1),iz,.12)),[kd,fd]=dobla(cd,pie(J.pd),.47,add(add([0,0,0],fr,1),iz,-.12));
  const[ei,mi]=dobla(hi,L(J.i),.34,[-.3,1,-.5]),[ed,md]=dobla(hd,L(J.d),.34,[-.3,-1,-.5]);
  const o=[[...ejes(up,fr),h],[...ejes(up,fh),c]];
  // cabeza: más derecha que el tronco, y mirando hacia donde le digan
  const cu=uni(add(up,[0,0,1],1.1)),[gy,gp]=mira,cg=Math.cos(gy),sg=Math.sin(gy),ic=[0,1,0],f0=uni(cruz(ic,cu)),fz=uni(add(add(add([0,0,0],f0,cg),ic,sg),cu,gp));
  const cx=ejes(uni(add(cu,fz,-dot(cu,fz))),fz);o.push([...cx,add(add(c,up,.105),cu,.115)]);
  const lim=(a,k,m)=>{const n=uni(cruz(sub(k,a),sub(m,k)));return[[...ejes(sub(k,a),n),a],[...ejes(sub(m,k),n),k]]};
  const[bi,ai]=lim(hi,ei,mi),[bd,ad]=lim(hd,ed,md),[ui,si]=lim(ci,ki,fi),[ud,sd]=lim(cd,kd,fd);
  o.push(bi,bd,ai,ad,ui,ud,si,sd);
  for(const[f,s]of[[fi,si],[fd,sd]]){const pl=[1,0,0],ab=uni(s[1]),y=uni(add([fr[0],fr[1],0],ab,punta));o.push([...ejes(punta?y:pl[0]*fr[0]>=0?uni([Math.max(.2,fr[0]),0,punta?0:0]):[1,0,0],[0,0,1]),f])}
  return o}
const s=Math.SQRT1_2;
export const REPOSO={h:[0,0,.95],c:[0,0,1.46],i:[.03,-.185-.67*s,1.43-.67*s],d:[.03,.185+.67*s,1.43-.67*s],pi:[0,-.1,.95-.932-TOB],pd:[0,.1,.95-.932-TOB]};
