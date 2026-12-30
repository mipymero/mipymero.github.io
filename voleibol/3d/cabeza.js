// Cabeza, cara y pelo. x adelante, y izquierda, z arriba; el centro de la cabeza es el origen.
import{BufferGeometry,Float32BufferAttribute,CanvasTexture,SRGBColorSpace,Vector3,Matrix4}from'three';
export function junta(gs){      // une mallas sueltas en una
  const p=[],n=[],u=[],c=[],ix=[];let b=0;for(const g of gs){const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,C=g.attributes.color;for(let i=0;i<P.count;i++){p.push(P.getX(i),P.getY(i),P.getZ(i));n.push(N.getX(i),N.getY(i),N.getZ(i));U?u.push(U.getX(i),U.getY(i)):u.push(0,0);C?c.push(C.getX(i),C.getY(i),C.getZ(i)):c.push(1,1,1)}
    if(g.index)for(let i=0;i<g.index.count;i++)ix.push(g.index.getX(i)+b);else for(let i=0;i<P.count;i++)ix.push(i+b);b+=P.count}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('normal',new Float32BufferAttribute(n,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setAttribute('color',new Float32BufferAttribute(c,3));g.setIndex(ix);return g}
const G_=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function forma(a,t,k=1,hom=0){        // a: giro (0 = al frente), t: 0 arriba, PI abajo. Cráneo de persona: pómulos, mandíbula ancha y mentón redondo
  const st=Math.sin(t),ct=Math.cos(t),fr=Math.cos(a),la=Math.sin(a);let x,y,z=ct*.143;
  if(ct<0){const q=-ct,an=Math.pow(st,hom?.6:.73);z*=hom?1.075:1.03;       // de los ojos hacia abajo
    y=an*la*(hom?.1065:.105)*(1-(hom?.27:.33)*Math.pow(q,1.3));x=an*fr*.122*(1-(fr>0?.1:.42)*Math.pow(q,1.3));if(fr<0)z+=.03*q*q*fr*-1;z-=.007*q*q*Math.max(0,fr)}
  else{x=st*fr*.126;y=st*la*.109}
  if(fr>0){const A=Math.abs(a);
    x+=.004*G_(z,.03,.014)*G_(A,.33,.3)                           // arco de las cejas
      -.0085*G_(z,-.006,.017)*G_(A,.34,.2)                        // cuencas
      +.0035*G_(z,-.045,.025)*G_(A,.62,.22)                       // pómulos
      +(.0085*G_(z,-.004,.03)+.013*G_(z,-.036,.022)+.0175*G_(z,-.054,.0105))*G_(A,0,.085+.05*G_(z,-.055,.014))     // nariz: puente, lomo y punta
      -.004*G_(z,-.073,.007)*G_(A,0,.12)                          // bajo la nariz
      +.0055*G_(z,-.0865,.0065)*G_(A,0,.25)+.006*G_(z,-.0995,.0065)*G_(A,0,.21)            // labios
      -.0045*G_(z,-.112,.007)*G_(A,0,.26)+(hom?.009:.006)*G_(z,-.135,.015)*G_(A,0,hom?.42:.33);              // surco y mentón
    y+=Math.sign(a)*.0035*G_(z,-.047,.024)*G_(A,.95,.35)}
  return[x*k,y*k,z*k]}
function rejilla(na,nt,fn,uv){
  const p=[],u=[],ix=[];for(let j=0;j<=nt;j++)for(let i=0;i<=na;i++){const a=(i/na*2-1)*Math.PI,q=fn(a,j/nt);p.push(...q);u.push(...uv(uv===UV?Math.atan2(q[1],q[0]):a,q))}
  for(let j=0;j<nt;j++)for(let i=0;i<na;i++){const a=j*(na+1)+i,b=a+na+1;ix.push(a,b,a+1,a+1,b,b+1)}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(p,3));g.setAttribute('uv',new Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();
  const n=g.attributes.normal;for(let j=0;j<=nt;j++){const a=j*(na+1),b=a+na,v=new Vector3(n.getX(a)+n.getX(b),n.getY(a)+n.getY(b),n.getZ(a)+n.getZ(b)).normalize();n.setXYZ(a,v.x,v.y,v.z);n.setXYZ(b,v.x,v.y,v.z)}return g}
const UV=(a,q)=>[Math.min(1,Math.max(0,.5+a/Math.PI)),Math.min(1,Math.max(0,.5+q[2]/.3))];
const bolita=(x,y,z,r,ry=r,rz=r,n=10)=>rejilla(n,n*.7|0,(a,t)=>{const s=Math.sin(t*Math.PI);return[x+s*Math.cos(a)*r,y+s*Math.sin(a)*ry,z+Math.cos(t*Math.PI)*rz]},()=>[0,.5]);
const CAB=[];
export const cabeza=(hom=0)=>CAB[hom]||(CAB[hom]=junta([rejilla(52,46,(a,t)=>{const s=a/Math.PI;return forma(Math.PI*(.5*s+.5*s*s*s),t*Math.PI,1,hom)},UV),...[1,-1].flatMap(l=>[bolita(-.012,l*.111,-.016,.021,.009,.033,12),bolita(-.004,l*.114,-.004,.013,.008,.019,10),bolita(-.004,l*.112,-.043,.01,.008,.012,8)])]));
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
const PEI=[[104,.05,.042,.025,.42,.25,.2,.018],[116,.062,.052,.027,.36,.45,.3,.014],null,[104,.07,.074,.027,.14,.6,.12,.012],[104,.03,.026,.022,.35,.3,.15,.004],[104,.055,.03,.025,.5,.35,.25,.02],[104,.085,.058,.027,.06,.75,.08,0],[96,.075,.06,.026,-.08,.2,.08,0],[104,.25,.07,.029,.06,.15,.08,0],[96,.07,.056,.026,-.08,.2,.08,0],null];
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
/* cara dibujada, con proporciones de persona */
export function cara(p,est,ge=0,T_=512){   // ge: gesto. 1 grita, 2 sonríe con maldad, 3 media sonrisa, 4 contento, 5 triste, 6 esfuerzo
  const c=document.createElement('canvas');c.width=c.height=T_;const g=c.getContext('2d');g.scale(T_/512,T_/512);g.fillStyle=p.piel;g.fillRect(0,0,512,512);
  const num=(col)=>[1,3,5].map(i=>parseInt(col.slice(i,i+2),16)),hex=v=>'#'+v.map(x=>Math.max(0,Math.min(255,Math.round(x))).toString(16).padStart(2,'0')).join(''),osc=(col,f)=>hex(num(col).map(x=>x*f)),mz=(a,b,k)=>{const A=num(a),B=num(b);return hex(A.map((x,i)=>x+(B[i]-x)*k))},X=a=>256+a*163,Y=z=>256-z/.3*512;    // a en radianes
  const som=mz(osc(p.piel,.66),'#7a2a1c',.22),luz_=osc(p.piel,1.12),lab=mz(osc(p.piel,.8),'#b8404a',p.fem?.5:.33),tin=mz(osc(p.piel,.28),'#1a0a0c',.5),osP=num(p.piel)[0]<150;
  const mancha=(x,y,rx,ry,col,al)=>{g.save();g.translate(x,y);g.scale(rx,ry);const a=g.createRadialGradient(0,0,0,0,0,1);a.addColorStop(0,col+al);a.addColorStop(1,col+'00');g.fillStyle=a;g.fillRect(-1,-1,2,2);g.restore()};
  // luz y sombra suaves de la piel
  {const a=g.createLinearGradient(0,Y(.08),0,Y(.036));a.addColorStop(0,som+'88');a.addColorStop(1,som+'00');g.fillStyle=a;g.fillRect(70,Y(.13),372,Y(.036)-Y(.13))}
  mancha(256,Y(.045),70,26,luz_,'66');mancha(256,Y(-.03),9,48,luz_,'99');mancha(256,Y(-.055),13,11,luz_,'99');mancha(256,Y(-.128),30,14,luz_,'66');
  for(const s of[-1,1]){mancha(X(s*.72),Y(-.05),44,34,'#e0503c',osP?'22':'38');mancha(X(s*.55),Y(-.034),34,16,luz_,'55');mancha(X(s*.34),Y(-.007),46,30,som,'66');mancha(X(s*.13),Y(-.012),13,34,som,'55');mancha(X(s*1.0),Y(-.1),44,46,som,'4c');mancha(X(s*.17),Y(-.058),9,9,som,'77')}
  mancha(256,Y(-.07),16,7,som,'77');mancha(256,Y(-.113),34,8,som,'88');mancha(256,Y(-.15),120,16,som,'99');
  // sombra de barba en algunos
  if(!p.fem&&p.num%3!==1){const k=p.num%3===0?'5c':'2e',b_=mz('#2a211f',p.piel,.35);for(const s of[-1,1]){mancha(X(s*.75),Y(-.105),62,44,b_,k)}mancha(256,Y(-.128),70,30,b_,k);mancha(256,Y(-.079),34,8,b_,k)}
  // aletas y agujeros de la nariz
  g.lineCap=g.lineJoin='round';for(const s of[-1,1]){g.strokeStyle=som+'cc';g.lineWidth=2.6;g.beginPath();g.moveTo(256+s*21,Y(-.05));g.quadraticCurveTo(256+s*28,Y(-.06),256+s*19,Y(-.065));g.stroke();g.fillStyle=tin+'c0';g.beginPath();g.ellipse(256+s*9.5,Y(-.0655),6,2.8,s*-.35,0,7);g.fill()}
  const iris=['#6b4222','#3f6f94','#4c7350','#7a4b1e','#4a3526','#3c6e7a','#80602a'][p.num%7],cer={5:.8,6:.62,4:.78,2:.72,1:1.12}[ge]||1,k_=est==='arcade'?1.32:1.2;
  for(const s of[-1,1]){g.save();g.translate(X(s*.335),Y(-.009));g.scale(s*k_*(p.fem?1.05:1),k_*(p.fem?1.1:1));
    const al=15.5*cer,ba=ge===4||ge===2?6:9.5,fo=()=>{g.beginPath();g.moveTo(-26,4);g.bezierCurveTo(-18,-al*.95,6,-al*1.35,27,-2.5);g.bezierCurveTo(18,ba*1.15,-8,ba*1.3,-26,4);g.closePath()};
    fo();g.fillStyle='#f4efec';g.fill();g.save();g.clip();mancha(-25,4,9,9,'#d98a80','aa');
    const im=g.createRadialGradient(0,1,1,0,0,14);im.addColorStop(0,osc(iris,1.35));im.addColorStop(.7,iris);im.addColorStop(1,osc(iris,.42));g.fillStyle=im;g.beginPath();g.ellipse(0,-1.5,11.2,13.8,0,0,7);g.fill();
    g.fillStyle='#0c0709';g.beginPath();g.ellipse(0,-1.5,4.7,5.9,0,0,7);g.fill();g.fillStyle='#ffffff2e';g.beginPath();g.ellipse(1,5,6.5,4.5,0,0,7);g.fill();
    const so=g.createLinearGradient(0,-al*1.2,0,-al*.1);so.addColorStop(0,'#2a141499');so.addColorStop(1,'#2a141400');g.fillStyle=so;g.fillRect(-34,-26,70,30);g.restore();
    g.fillStyle='#ffffffee';g.beginPath();g.ellipse(s*-4,-6,2.7,3.3,0,0,7);g.fill();
    // párpado: línea de pestañas fina que engorda hacia fuera, pliegue y borde de abajo
    g.fillStyle='#1c1012';g.beginPath();g.moveTo(-27,5);g.bezierCurveTo(-18,-al*.98,6,-al*1.4,28,-3);g.lineTo(p.fem?34:31,p.fem?-8:-4.5);g.bezierCurveTo(14,-al*1.4-(p.fem?5.5:4),-13,-al-(p.fem?3.4:2.2),-27,5);g.fill();
    if(p.fem){g.strokeStyle='#1c1012';g.lineWidth=2;g.beginPath();g.moveTo(24,-8);g.lineTo(34,-14);g.moveTo(17,-12);g.lineTo(25,-19);g.stroke()}
    g.strokeStyle=som+'dd';g.lineWidth=2;g.beginPath();g.moveTo(-22,-al*.62-5);g.bezierCurveTo(-12,-al*1.2-6,10,-al*1.35-6,30,-9);g.stroke();g.strokeStyle=som+'aa';g.lineWidth=1.8;g.beginPath();g.moveTo(-20,7.5);g.bezierCurveTo(-6,ba+3.5,14,ba+2.5,27,-1);g.stroke();
    g.strokeStyle=som+'55';g.lineWidth=2.4;g.beginPath();g.moveTo(-23,12);g.quadraticCurveTo(-8,20,10,18);g.stroke();
    // ceja de pelitos
    const cy=ge===1||ge===6||ge===2?[-21,-35,-34]:ge===5?[-39,-37,-24]:ge===4?[-34,-45,-35]:[-28,-39,-32],gr=p.fem?4:8.6,cl_=p.pc>'#888888'?osc(p.pc,.6):mz(p.pc,'#140c0c',.45);
    g.fillStyle=cl_+'dd';g.beginPath();g.moveTo(-30,cy[0]-gr*.6);g.quadraticCurveTo(4,cy[1]-gr*.75,38,cy[2]);g.quadraticCurveTo(6,cy[1]+gr*.9,-29,cy[0]+gr*.8);g.closePath();g.fill();
    g.strokeStyle=cl_+'aa';g.lineWidth=1.3;g.beginPath();for(let i=0;i<13;i++){const t=i/12,x=-29+62*t,y=(1-t)**2*cy[0]+2*t*(1-t)*cy[1]+t*t*cy[2];g.moveTo(x-2,y+gr*.8*(1-t*.6));g.lineTo(x+4,y-gr*(1-t*.6))}g.stroke();g.restore()}
  // boca: labios con volumen
  const my=Y(-.0925),hw=p.fem?31:35,labios=(u,d,a,sube)=>{      // u, d: alto de los labios; a: cuánto abre; sube: comisuras
    const y0=my-sube;g.fillStyle=lab+'c8';g.beginPath();g.moveTo(256-hw,y0);g.quadraticCurveTo(256-13,my-u-3,256-5,my-u);g.quadraticCurveTo(256,my-u+2.5,256+5,my-u);g.quadraticCurveTo(256+13,my-u-3,256+hw,y0);g.quadraticCurveTo(256,my+a*1.5+d*2+sube,256-hw,y0);g.fill();mancha(256,my+a+d*.55,15,4,luz_,'77')};
  const linea=(s1,s2,h)=>{g.strokeStyle=tin+'dd';g.lineWidth=3;g.beginPath();g.moveTo(256-hw,my-s1);g.quadraticCurveTo(256,my+h,256+hw,my-s2);g.stroke();for(const s of[-1,1])mancha(256+s*(hw+2),my-(s<0?s1:s2),6,6,som,'99')};
  const abre=(w,a,s,dA)=>{const f=()=>{g.beginPath();g.moveTo(256-w,my-s);g.quadraticCurveTo(256,my-s*.1-2,256+w,my-s);g.bezierCurveTo(256+w*.9,my+a*.8,256+w*.45,my+a,256,my+a);g.bezierCurveTo(256-w*.45,my+a,256-w*.9,my+a*.8,256-w,my-s);g.closePath()};
    g.lineWidth=11;g.strokeStyle=lab+'cc';f();g.stroke();g.fillStyle='#3f1016';f();g.fill();g.save();g.clip();mancha(256,my+a*.95,w*.7,a*.42,'#c25a5c','ff');g.fillStyle='#f3ece4';g.beginPath();g.moveTo(256-w,my-s-4);g.lineTo(256+w,my-s-4);g.lineTo(256+w*.82,my+dA*.55-s*.5);g.quadraticCurveTo(256,my+dA+2,256-w*.82,my+dA*.55-s*.5);g.fill();g.strokeStyle='#b9aaa055';g.lineWidth=1.2;g.beginPath();for(let i=-3;i<4;i++){g.moveTo(256+i*w*.22+w*.11,my-s-4);g.lineTo(256+i*w*.22+w*.11,my+dA)}g.stroke();if(ge===6){g.fillStyle='#f3ece4';g.fillRect(256-w,my+a-6,w*2,8)}g.restore();g.strokeStyle=tin+'cc';g.lineWidth=2;f();g.stroke()};
  const pliegue=al=>{g.strokeStyle=som+al;g.lineWidth=3;for(const s of[-1,1]){g.beginPath();g.moveTo(256+s*27,Y(-.056));g.quadraticCurveTo(256+s*46,Y(-.07),256+s*50,my+2);g.stroke()}};
  if(ge===1){pliegue('99');abre(31,40,7,11)}else if(ge===6){pliegue('99');abre(33,19,6,9)}else if(ge===4){pliegue('88');abre(39,23,10,11)}else if(ge===2){pliegue('88');abre(38,13,8,9)}
  else if(ge===5){labios(6,5,0,-5);linea(-6,-6,-4)}else if(ge===3||p.num%3===1){labios(6.5,5.5,0,3);linea(1,7,5);pliegue('33')}else if(p.num%3===0){labios(6.5,5.5,0,2);linea(3,3,4)}else{labios(6.5,5.5,0,0);linea(0,0,2)}
  const q=new CanvasTexture(c);q.colorSpace=SRGBColorSpace;q.anisotropy=4;return q}
