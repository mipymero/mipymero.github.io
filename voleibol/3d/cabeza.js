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
/* Pelo: muchos mechones anchos y con punta, repartidos por el cráneo. Cada peinado dice hacia dónde caen, cuánto se levantan y qué tan largos son. */
function mecha(o,N,D,l,w,cae,tono,g){     // o: raíz, N: hacia fuera, D: hacia dónde va
  const n=5,m=5,p=[],c=[],ix=[],A=new Vector3().crossVectors(D,N).normalize(),q=new Vector3(),t_=new Vector3(),B=new Vector3();
  for(let j=0;j<=m;j++){const t=j/m,W=w*(j===m?0:(.72+1.1*t)*Math.pow(1-t,.62)*1.25);q.copy(o).addScaledVector(D,l*t);q.z-=cae*l*t*t;t_.copy(D);t_.z-=2*cae*t;t_.normalize();B.crossVectors(A,t_).normalize();if(B.dot(N)<0)B.negate();
    for(let i=0;i<n;i++){const a=i/(n-1)*Math.PI,x=Math.cos(a)*W,y=Math.sin(a)*W*.55;p.push(q.x+A.x*x+B.x*y,q.y+A.y*x+B.y*y,q.z+A.z*x+B.z*y);const k=tono*(.7+.42*t);c.push(k,k,k)}}
  for(let j=0;j<m;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+1,a+n,a+1,a+n+1,a+n)}
  const e=new BufferGeometry();e.setAttribute('position',new Float32BufferAttribute(p,3));e.setAttribute('color',new Float32BufferAttribute(c,3));e.setIndex(ix);e.computeVertexNormals();g.push(e)}
//          mechones, largo atrás, largo del flequillo, ancho, cuánto se levantan, cuánto caen, desorden, punta del copete
const PEI=[[74,.08,.06,.031,.7,.25,.35,.03],[88,.1,.066,.035,.72,.3,.45,.045],null,[78,.09,.088,.031,.28,.6,.2,.02],[80,.04,.034,.024,.7,.2,.25,.01],[74,.09,.036,.030,1.0,.15,.35,.05],[84,.1,.066,.031,.12,.75,.1,0],[78,.075,.066,.029,-.08,.2,.12,0],[90,.25,.078,.033,.1,.1,.1,0],[78,.07,.06,.029,-.08,.2,.12,0],null];
const PEL={};
export function pelo(est){
  if(PEL[est])return PEL[est];let s=est*97+13;const r=()=>(s=(s*16807)%2147483647)/2147483647,g=[],V=(...a)=>new Vector3(...a),oscu=(e,k)=>{const n=e.attributes.position.count;e.setAttribute('color',new Float32BufferAttribute(new Float32Array(n*3).fill(k),3));return e};
  if(est===2){g.push(oscu(casco(1.08,.3,.5,.68),.6));for(let i=0;i<150;i++){const e=Math.asin(1-(i+.5)/150*1.25),a=i*2.39996;if(e<(Math.cos(a)>0?.05+.6*Math.cos(a)**2:-.3))continue;const q=forma(a,Math.PI/2-e,1.1+r()*.07),z=.021+r()*.011;g.push(oscu(bolita(...q,z,z,z,6),.8+r()*.35))}}   // rizos
  else if(est===10){g.push(oscu(casco(1.022,.29,.41,.62),.9))}
  else{
    const[N,la,lf,w,lev,cae,des,cop]=PEI[est],atado=est===7||est===9,nudo=est===7?V(-.125,0,.075):V(-.07,0,.13);
    g.push(oscu(casco(1.045,.29,est===8?.56:.47,est===8?.74:.66),.62));
    for(let i=0;i<N;i++){
      const e=Math.asin(1-(i+.5)/N*1.32),a=i*2.39996,ca=Math.cos(a),li=ca>0?-.02+.62*ca*ca:-.02-.42*ca*ca;if(e<li)continue;
      const o=V(...forma(a,Math.PI/2-e,1.02)),n=V(ca*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)),fr=ca>.25&&e<1.15,co=e>.8&&!fr&&est<6;let d;
      if(atado&&!fr)d=nudo.clone().sub(o).normalize();
      else{const lado=est===3?V(.35,-1,-.15):fr?V(.55,Math.sin(a)*.8+(est===1?.25:0),-.7):V(ca*.6,Math.sin(a)*.8,e>.9?.1:-.75);if(co)lado.set(Math.cos(a+.7),Math.sin(a+.7),.42);if(est===8&&!fr)lado.set(ca*.3,Math.sin(a)*.34,-1);d=lado.addScaledVector(n,lev*(fr?.75:co?.25:1)).add(V((r()-.5)*des,(r()-.5)*des,(r()-.5)*des)).normalize()}
      const l=fr?lf*(.8+r()*.45):(atado?Math.min(.12,nudo.distanceTo(o)):(est===8&&e>.45?.13:la)*(.75+r()*.5)+(e>.8?cop:0));
      mecha(o,n,d,l,w*(.85+r()*.4)*(e>.85&&!atado?1.25:1),fr?.35+cae*.5:co?.95:cae,.82+r()*.34,g)}
    if(est===8)for(let i=0;i<15;i++){const a=Math.PI+(i/14-.5)*4,n=V(Math.cos(a),Math.sin(a),0);mecha(V(...forma(a,Math.PI/2-.12,1.05)),n,V(Math.cos(a)*.12,Math.sin(a)*.12,-1).normalize(),.26+r()*.05,.034,0,.78+r()*.3,g)}
    else for(const l of[-1,1])for(let i=0;i<2;i++)mecha(V(...forma(l*(1.15+i*.25),Math.PI/2-.2,1.04)),V(.2,l,0).normalize(),V(.12,l*.14,-1).normalize(),(atado&&!i?.15:.085),.017,0,.9,g);      // patillas
    if(est===7){g.push(oscu(bolita(-.135,0,.078,.026,.028,.028,8),.5));for(let i=0;i<11;i++){const a=i/11*6.283,y=Math.cos(a)*.02,z=Math.sin(a)*.02;mecha(V(-.14,y,.08+z),V(-.4,y*20,.6+z*20).normalize(),V(-.95,y*7,.35+z*4).normalize(),.3+r()*.06,.031,1.05,.8+r()*.35,g)}}
    if(est===9){g.push(oscu(bolita(-.078,0,.158,.05,.055,.047,14),.95));for(let i=0;i<9;i++){const a=i/9*6.283,n=V(Math.cos(a),Math.sin(a),.5).normalize();mecha(V(-.078+Math.cos(a)*.03,Math.sin(a)*.03,.19),n,V(Math.cos(a+1),Math.sin(a+1),-.6).normalize(),.07,.021,.4,.85+r()*.3,g)}}}
  return PEL[est]=junta(g)}
export const cinta=()=>rejilla(30,1,(a,t)=>{const q=forma(a,1.08+t*.2,1.09);return q},()=>[0,0]);
/* cara dibujada */
export function cara(p,est,ge=0,T_=512){   // ge: gesto. 1 grita, 2 sonríe con maldad, 3 media sonrisa, 4 contento, 5 triste, 6 esfuerzo
  const c=document.createElement('canvas');c.width=c.height=T_;const g=c.getContext('2d');g.scale(T_/512,T_/512);g.fillStyle=p.piel;g.fillRect(0,0,512,512);
  const osc=(col,f)=>'#'+[1,3,5].map(i=>Math.min(255,Math.round(parseInt(col.slice(i,i+2),16)*f)).toString(16).padStart(2,'0')).join(''),X=a=>256+a*163,Y=z=>256-z/.3*512,som=osc(p.piel,.8);    // a en radianes
  // sombra del flequillo, mejillas y nariz
  {const a=g.createLinearGradient(0,Y(.075),0,Y(.03));a.addColorStop(0,osc(p.piel,.78));a.addColorStop(1,p.piel+'00');g.fillStyle=a;g.fillRect(90,Y(.12),332,Y(.03)-Y(.12))}
  for(const s of[-1,1]){const x=X(s*.66),y=Y(-.047),a=g.createRadialGradient(x,y,2,x,y,36);a.addColorStop(0,'#ff5a4a3a');a.addColorStop(1,'#ff5a4a00');g.fillStyle=a;g.fillRect(x-40,y-40,80,80)}
  g.fillStyle=som;g.beginPath();g.moveTo(256,Y(-.05));g.quadraticCurveTo(268,Y(-.056),262,Y(-.063));g.quadraticCurveTo(252,Y(-.064),248,Y(-.06));g.fill();
  const iris=['#8a4b1c','#2f7fd0','#2f8f58','#a8641c','#5b57c0','#2496a8','#a87418'][p.num%7],ec=(est==='arcade'?1.3:1.24)*(p.fem?1.05:1),cer=ge===5?.75:ge===6?.8:ge===4?1.03:1;
  for(const s of[-1,1]){const x=X(s*.42),y=Y(-.012);g.save();g.translate(x,y);g.scale(s*ec,ec);
    const fo=()=>{g.beginPath();g.moveTo(-29,3);g.quadraticCurveTo(-14,-30*cer,24,-24*cer);g.quadraticCurveTo(35,-9,29,11);g.quadraticCurveTo(6,29,-19,18);g.closePath()};
    fo();g.fillStyle='#fdfbff';g.fill();g.save();g.clip();const im=g.createLinearGradient(0,-26,0,24);im.addColorStop(0,osc(iris,.42));im.addColorStop(.45,iris);im.addColorStop(1,osc(iris,1.65));
    g.fillStyle=im;g.beginPath();g.ellipse(3,0,17,24,0,0,7);g.fill();g.lineWidth=3;g.strokeStyle=osc(iris,.35);g.stroke();g.fillStyle='#0d0810';g.beginPath();g.ellipse(3,-2,7.5,11,0,0,7);g.fill();g.fillStyle='#ffffff55';g.beginPath();g.ellipse(4,14,9,6,0,0,7);g.fill();
    g.fillStyle='#1a102a55';g.fillRect(-40,-34,80,18);g.restore();
    g.fillStyle='#fff';g.beginPath();g.ellipse(s>0?-4:11,-9,5.5,7,0,0,7);g.fill();g.beginPath();g.arc(s>0?10:-3,7,2.6,0,7);g.fill();
    g.fillStyle='#17101a';g.beginPath();g.moveTo(-33,7);g.quadraticCurveTo(-18,-33*cer,25,-27*cer);g.quadraticCurveTo(34,-22*cer,40,-10);g.quadraticCurveTo(28,-17*cer,22,-18*cer);g.quadraticCurveTo(-12,-22*cer,-25,4);g.closePath();g.fill();      // pestaña de arriba, gruesa
    g.strokeStyle='#17101a';g.lineCap='round';if(p.fem){g.lineWidth=4.5;g.beginPath();g.moveTo(27,-24);g.lineTo(43,-33);g.moveTo(34,-17);g.lineTo(48,-22);g.stroke()}
    g.lineWidth=2.4;g.beginPath();g.moveTo(-14,20);g.quadraticCurveTo(8,29,28,13);g.stroke();
    // ceja con forma: gruesa por dentro, en punta por fuera
    const cy=ge===1||ge===6||ge===2?[-24,-39,-46]:ge===5?[-46,-42,-31]:ge===4?[-42,-53,-45]:[-33,-47,-42],gr=p.fem?6:10;g.fillStyle=osc(p.pc,p.pc>'#888888'?.66:.9);g.beginPath();g.moveTo(-32,cy[0]-gr*.5);g.quadraticCurveTo(2,cy[1]-gr*.6,41,cy[2]);g.quadraticCurveTo(4,cy[1]+gr*.75,-30,cy[0]+gr*.6);g.closePath();g.fill();g.restore()}
  const my=Y(-.094),lab=()=>{g.strokeStyle='#5e2226';g.lineCap=g.lineJoin='round';g.lineWidth=5;g.stroke()};g.beginPath();
  if(ge===1||ge===6){const a=ge===1?37:22;g.fillStyle='#6a1626';g.moveTo(224,my-9);g.quadraticCurveTo(256,my-2,288,my-9);g.quadraticCurveTo(290,my+a-3,256,my+a);g.quadraticCurveTo(222,my+a-3,224,my-9);g.fill();g.save();g.clip();g.fillStyle='#ff8a8a';g.beginPath();g.ellipse(256,my+a-6,18,9,0,0,7);g.fill();g.fillStyle='#fff';g.fillRect(222,my-10,70,ge===1?13:12);if(ge===6)g.fillRect(222,my+a-9,70,9);g.restore();g.beginPath();g.moveTo(224,my-9);g.quadraticCurveTo(256,my-2,288,my-9);g.quadraticCurveTo(290,my+a-3,256,my+a);g.quadraticCurveTo(222,my+a-3,224,my-9);lab()}
  else if(ge===2){g.fillStyle='#fff';g.moveTo(218,my-9);g.quadraticCurveTo(256,my+7,296,my-13);g.quadraticCurveTo(286,my+22,254,my+22);g.quadraticCurveTo(228,my+20,218,my-9);g.fill();lab();g.lineWidth=2.5;g.beginPath();g.moveTo(226,my+6);g.quadraticCurveTo(256,my+15,288,my+3);for(const x of[240,256,272]){g.moveTo(x,my);g.lineTo(x,my+20)}g.stroke()}
  else if(ge===4){g.fillStyle='#7a1f2b';g.moveTo(222,my-8);g.quadraticCurveTo(256,my+4,290,my-8);g.quadraticCurveTo(278,my+27,256,my+27);g.quadraticCurveTo(234,my+27,222,my-8);g.fill();g.save();g.clip();g.fillStyle='#fff';g.fillRect(220,my-10,72,14);g.fillStyle='#ff8a8a';g.beginPath();g.ellipse(256,my+25,16,8,0,0,7);g.fill();g.restore();g.beginPath();g.moveTo(222,my-8);g.quadraticCurveTo(256,my+4,290,my-8);g.quadraticCurveTo(278,my+27,256,my+27);g.quadraticCurveTo(234,my+27,222,my-8);lab()}
  else if(ge===5){g.moveTo(236,my+7);g.quadraticCurveTo(256,my-6,276,my+7);lab()}
  else if(ge===3||p.num%3===1){g.moveTo(230,my+1);g.quadraticCurveTo(262,my+12,288,my-6);lab()}else if(p.num%3===0){g.moveTo(232,my);g.quadraticCurveTo(256,my+9,280,my);lab()}else{g.moveTo(238,my+2);g.quadraticCurveTo(258,my+5,276,my+1);lab()}
  g.fillStyle=som;g.beginPath();g.ellipse(256,my+(ge===1?50:ge===4?40:22),13,3,0,0,7);g.fill();if(p.fem&&!ge){g.fillStyle='#d0605a66';g.beginPath();g.ellipse(257,my+8,14,4,0,0,7);g.fill()}
  const q=new CanvasTexture(c);q.colorSpace=SRGBColorSpace;q.anisotropy=4;return q}
