// Cabeza, cara y pelo. x adelante, y izquierda, z arriba; el centro de la cabeza es el origen.
import{BufferGeometry,Float32BufferAttribute,CanvasTexture,SRGBColorSpace,Vector3,Matrix4}from'three';
export function junta(gs){      // une mallas sueltas en una
  const p=[],n=[],u=[],c=[],ix=[];let b=0;for(const g of gs){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));U?u.push(U.getX(i),U.getY(i)):u.push(0,0);C?c.push(C.getX(i),C.getY(i),C.getZ(i)):c.push(1,1,1)}
    if(g.index)for(let i=0;i<g.index.count;i++)ix.push(g.index.getX(i)+b);else for(let i=0;i<P.count;i++)ix.push(i+b);b+=P.count}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setAttribute('color',new Float32BufferAttribute(c,3));g.setIndex(ix);return g}
function forma(a,t,k=1){        // a: giro (0 = al frente), t: 0 arriba, PI abajo
  const st=Math.sin(t),ct=Math.cos(t),fr=Math.cos(a);let x=st*Math.cos(a)*.126,y=st*Math.sin(a)*.112,z=ct*.142;
  if(ct<0){const q=Math.pow(-ct,1.25);y*=1-.4*q;x*=1-.3*q;x+=.03*q*(fr>0?1:.6);z*=.98}      // quijada
  if(fr>0){const m=fr*fr;x-=.012*m*Math.exp(-Math.pow((z+.0)/.03,2));x+=.017*Math.pow(Math.max(0,fr),40)*Math.exp(-Math.pow((z+.042)/.018,2))}   // cuencas y nariz
  return[x*k,y*k,z*k]}
function rejilla(na,nt,fn,uv){
  const p=[],u=[],ix=[];for(let j=0;j<=nt;j++)for(let i=0;i<=na;i++){const a=(i/na*2-1)*Math.PI,q=fn(a,j/nt);p.push(...q);u.push(...uv(a,q))}
  for(let j=0;j<nt;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+na+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  const n=g.attributes.normal;for(let j=0;j<=nt;j++){const a=j*(na+1),b=a+na,v=new Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}return g}
const UV=(a,q)=>[Math.min(1,Math.max(0,.5+a/Math.PI)),Math.min(1,Math.max(0,.5+q[2]/.3))];
const bolita=(x,y,z,r,ry=r,rz=r,n=10)=>rejilla(n,n*.7|0,(a,t)=>{const s=Math.sin(t*Math.PI);return[x+s*Math.cos(a)*r,y+s*Math.sin(a)*ry,z+Math.cos(t*Math.PI)*rz]},()=>[0,.5]);
let CAB=null;
export const cabeza=()=>CAB||(CAB=junta([rejilla(30,22,(a,t)=>forma(a,t*Math.PI),UV),bolita(-.008,.112,-.012,.02,.012,.034),bolita(-.008,-.112,-.012,.02,.012,.034)]));
/* pelo */
function mechon(o,d,l,r,cae=.35){    // un mechón: cono curvo que nace en o, sale hacia d y se dobla
  const p=[],ix=[],D=new Vector3(...d).normalize(),A=new Vector3(0,0,1).cross(D);if(A.length()<.1)A.set(1,0,0);A.normalize();const B=D.clone().cross(A),n=5,m=3;
  for(let j=0;j<=m;j++){const t=j/m,R=r*Math.pow(1-t,.75)*(1+.25*Math.sin(t*3)),c=new Vector3(...o).addScaledVector(D,l*t).add(new Vector3(0,0,-cae*l*t*t));for(let i=0;i<n;i++){const a=i/n*6.283,v=c.clone().addScaledVector(A,Math.cos(a)*R*1.25).addScaledVector(B,Math.sin(a)*R*.7);p.push(v.x,v.y,v.z)}}
  for(let j=0;j<m;j++)for(let i=0;i<n;i++){const a=j*n+i,b=j*n+(i+1)%n;ix.push(a,b,a+n,b,b+n,a+n)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();return g}
const casco=(k,fr,la,at)=>rejilla(22,8,(a,t)=>{const c=Math.cos(a),lim=c>0?la+(fr-la)*c*c:la+(at-la)*c*c;return forma(a,t*lim*Math.PI,k)},()=>[0,0]);
const dir=(a,e)=>[Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)];
const PEL={};
export function pelo(est){
  if(PEL[est])return PEL[est];let s=est*97+13;const r=()=>(s=(s*16807)%2147483647)/2147483647,g=[],nace=(a,e,k=.93)=>{const q=forma(a,Math.PI/2-e,k);return q};
  const corona=(n,e,l,R,cae,sube=0,ab=6.283,a0=0)=>{for(let i=0;i<n;i++){const a=a0+(i+.5)/n*ab-ab/2+(r()-.5)*.2,E=e+(r()-.5)*.14;g.push(mechon(nace(a,E),dir(a,E+sube),l*(.8+r()*.4),R,cae))}};
  if(est===2){g.push(casco(1.07,.3,.5,.66));for(let i=0;i<70;i++){const a=r()*6.283,e=Math.asin(.12+r()*.88),q=nace(a,Math.cos(a)>.3?Math.max(e,.62):e,1.09),z=.026+r()*.012;g.push(bolita(...q,z,z,z,6))}}   // rizos
  else if(est===4){g.push(casco(1.045,.29,.42,.64),casco(1.1,.27,.3,.4));corona(9,.95,.07,.03,.1,.2,2.6)}           // corto
  else if(est===6){g.push(casco(1.09,.36,.5,.7));corona(9,.62,.09,.036,1.1,-.9,2.4);corona(12,.35,.07,.034,.9,-1,3.6,Math.PI)}   // hongo
  else if(est===3){g.push(casco(1.06,.29,.5,.7));for(let i=0;i<9;i++){const y=(i/8-.5)*.17;g.push(mechon([.075,y+.03,.098],[.55,-.75,.25],.13+r()*.03,.034,.75))}corona(12,.8,.1,.036,.5,-.1,5,Math.PI);corona(10,.25,.09,.034,.7,-.7,3.4,Math.PI)}   // de lado
  else if(est===7||est===9){g.push(casco(1.06,.29,.47,.66));corona(5,.8,.1,.036,.9,-.8,1.9);for(const l of[-1,1])g.push(mechon(nace(l*1.2,.25),[.12,l*.2,-1],.15,.022,.1));      // recogido: cola o moño
    if(est===7){g.push(bolita(-.128,0,.075,.03,.03,.03,8));for(let i=0;i<7;i++){const y=(i-3)*.013;g.push(mechon([-.135,y,.08],[-.75,y*5,.15],.34+r()*.05,.036,1.05))}}
    else{g.push(bolita(-.085,0,.135,.058,.062,.052,12));for(let i=0;i<6;i++){const a=i/6*6.283;g.push(mechon([-.085+Math.cos(a)*.03,Math.sin(a)*.03,.15],[Math.cos(a),Math.sin(a),.5],.05,.02,.9))}}}
  else if(est===8){g.push(casco(1.08,.3,.62,.8));corona(6,.75,.12,.042,.8,-.7,2.1);for(let i=0;i<13;i++){const a=Math.PI+(i/12-.5)*3.7;g.push(mechon(nace(a,.05,1),[Math.cos(a)*.22,Math.sin(a)*.22,-1],.27+r()*.05,.046,.05))}}   // largo y suelto
  else if(est===10)g.push(casco(1.018,.29,.41,.62));   // rapado
  else{const R=est===1?1.2:est===5?1.12:.95;g.push(casco(1.075,.3,.5,.7));      // puntas: pocas y gruesas
    corona(5,.78,.1*R,.044,est===5?-.15:.9,est===5?.7:-.62,1.9);corona(8,.5,.115*R,.05,.35,.05,4.7,Math.PI);corona(6,.95,.125*R,.052,.12,.12,5.4,Math.PI);corona(3,1.3,.12*R,.05,.1,-.1);corona(6,.08,.09*R,.044,.55,-.55,2.9,Math.PI);
    for(const l of[-1,1])g.push(mechon(nace(l*1.25,.2),[.15,l*.35,-1],.1,.026,.1))}
  return PEL[est]=junta(g)}
export const cinta=()=>rejilla(30,1,(a,t)=>{const q=forma(a,1.08+t*.2,1.09);return q},()=>[0,0]);
/* cara dibujada */
export function cara(p,est,ge=0){   // ge: gesto de la viñeta. 1 grita, 2 sonríe con maldad, 3 media sonrisa

  const c=document.createElement('canvas');c.width=c.height=512;const g=c.getContext('2d');g.fillStyle=p.piel;g.fillRect(0,0,512,512);
  const osc=(col,f)=>'#'+[1,3,5].map(i=>Math.round(parseInt(col.slice(i,i+2),16)*f).toString(16).padStart(2,'0')).join(''),X=a=>256+a*163,Y=z=>256-z/.3*512;    // a en radianes
  g.fillStyle=osc(p.piel,.9);g.beginPath();g.ellipse(256,Y(-.066),9,4,0,0,7);g.fill();
  const iris=['#5b3a1c','#2f6fb3','#3c7a44','#7a4a22','#4b4f9a','#2c8f99','#8a5a1c'][p.num%7],ec=est==='arcade'?1.18:1.05;
  for(const s of[-1,1]){const x=X(s*.41),y=Y(-.006);g.save();g.translate(x,y);g.scale(s*ec,ec);
    g.beginPath();g.moveTo(-31,-1);g.quadraticCurveTo(-12,-29,27,-20);g.quadraticCurveTo(36,-6,30,10);g.quadraticCurveTo(6,27,-20,15);g.closePath();g.fillStyle='#fff';g.fill();g.save();g.clip();
    g.fillStyle='#0b2a4022';g.fillRect(-40,-32,80,16);g.fillStyle=iris;g.beginPath();g.ellipse(3,-1,15,20,0,0,7);g.fill();g.fillStyle='#ffffff44';g.beginPath();g.ellipse(3,8,10,9,0,0,7);g.fill();g.fillStyle='#120c14';g.beginPath();g.ellipse(3,-2,7,10,0,0,7);g.fill();g.restore();
    g.fillStyle='#fff';g.beginPath();g.arc(s>0?-3:9,-9,5,0,7);g.fill();
    g.strokeStyle='#17101a';g.lineCap=g.lineJoin='round';if(p.fem){g.lineWidth=5;g.beginPath();g.moveTo(26,-21);g.lineTo(43,-31);g.moveTo(32,-16);g.lineTo(47,-21);g.stroke()}g.lineWidth=p.fem?9:8;g.beginPath();g.moveTo(-32,1);g.quadraticCurveTo(-12,-31,28,-22);g.lineTo(37,-14);g.stroke();g.lineWidth=2.5;g.beginPath();g.moveTo(-16,17);g.quadraticCurveTo(8,26,28,12);g.stroke();
    g.strokeStyle=osc(p.pc,p.pc>'#888888'?.7:1);g.lineWidth=p.fem?7:11;g.beginPath();if(ge){g.lineWidth=13;g.moveTo(-34,-20);g.quadraticCurveTo(-4,-40,38,-52)}else{g.moveTo(-32,-31);g.quadraticCurveTo(-2,-47,36,-44)}g.stroke();g.restore()}
  g.strokeStyle='#6b2a2a';g.lineCap='round';g.lineWidth=5;g.beginPath();const my=Y(-.093),t=ge?9:p.num%3;
  if(ge===1){g.fillStyle='#6a1626';g.moveTo(222,my-10);g.quadraticCurveTo(256,my-2,290,my-10);g.quadraticCurveTo(292,my+34,256,my+37);g.quadraticCurveTo(220,my+34,222,my-10);g.fill();g.fillStyle='#ff8a8a';g.beginPath();g.ellipse(256,my+27,19,8,0,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.moveTo(227,my-7);g.quadraticCurveTo(256,my+1,285,my-7);g.lineTo(282,my+3);g.quadraticCurveTo(256,my+10,230,my+3);g.fill();g.beginPath();g.moveTo(222,my-10);g.quadraticCurveTo(256,my-2,290,my-10);g.quadraticCurveTo(292,my+34,256,my+37);g.quadraticCurveTo(220,my+34,222,my-10);g.stroke()}
  else if(ge===2){g.fillStyle='#fff';g.moveTo(218,my-9);g.quadraticCurveTo(256,my+7,296,my-13);g.quadraticCurveTo(286,my+22,254,my+22);g.quadraticCurveTo(228,my+20,218,my-9);g.fill();g.stroke();g.lineWidth=2.5;g.beginPath();g.moveTo(226,my+6);g.quadraticCurveTo(256,my+15,288,my+3);for(const x of[240,256,272]){g.moveTo(x,my);g.lineTo(x,my+20)}g.stroke()}
  else if(ge===3){g.lineWidth=6;g.moveTo(226,my+5);g.quadraticCurveTo(264,my+14,292,my-10);g.lineTo(298,my-7);g.stroke()}else
  if(t===0){g.fillStyle='#7a1f2b';g.moveTo(228,my-3);g.quadraticCurveTo(256,my+4,284,my-3);g.quadraticCurveTo(272,my+20,256,my+20);g.quadraticCurveTo(240,my+20,228,my-3);g.fill();g.fillStyle='#fff';g.fillRect(238,my,36,5);g.stroke()}
  else if(t===1){g.moveTo(230,my+3);g.quadraticCurveTo(262,my+12,286,my-5);g.stroke()}else{g.moveTo(236,my+3);g.lineTo(276,my+3);g.stroke()}
  g.fillStyle='#e8505018';for(const s of[-1,1]){g.beginPath();g.ellipse(X(s*.62),Y(-.05),30,15,0,0,7);g.fill()}
  const q=new CanvasTexture(c);q.colorSpace=SRGBColorSpace;q.anisotropy=4;return q}
