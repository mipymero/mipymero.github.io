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
const suav=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
export const linea=ca=>ca>0?-.05+.5*suav(.02,.55,ca)+.08*ca*ca:-.05-.43*ca*ca;      // dónde empieza el pelo (altura en radianes): frente despejada, patilla y nuca
const casco=(k,mas=0)=>rejilla(28,8,(a,t)=>{const c=Math.cos(a);return forma(a,t*(Math.PI/2-linea(c)-.03+(c<.2?mas:0)),k)},()=>[0,0]);
/* Peinados. Cada mechón nace en el cráneo y camina pegado a él siguiendo la corriente del peinado, con volumen arriba y corto a los lados, como un corte de verdad.
   n mechones, l largo arriba, la largo a los lados, w ancho, v volumen arriba, vl volumen a los lados, on onda, de desorden, va(P): hacia dónde va el pelo en ese punto */
const PEI={
 0:{n:124,l:.095,la:.04,w:.0179,v:.24,vl:.065,on:.004,de:.22,copete:.16,va:(x,y,z)=>[-1,y*3-.18,.1]},                                       // hacia arriba y atrás
 1:{n:150,rad:1,l:.1,la:.09,w:.0165,v:.17,vl:.17,on:.004,de:.3,copete:0},      // despeinado con capas y puntas sueltas, como en la lámina de referencia
 3:{n:124,l:.125,la:.045,w:.0190,v:.2,vl:.065,on:.004,de:.1,copete:.12,va:(x,y,z)=>y>.05?[-.35,1,-.5]:[-.5,-1,0]},                          // raya al lado
 4:{n:140,l:.036,la:.024,w:.0134,v:.07,vl:.052,on:0,de:.3,copete:.05,va:(x,y,z)=>[-.3,y*4-.35,.2]},                                         // corto
 5:{n:124,l:.095,la:.05,w:.0190,v:.27,vl:.090,on:.011,de:.35,copete:.12,va:(x,y,z)=>[-1,y*4,.05]},                                           // con cinta: echado atrás
 6:{n:124,l:.15,la:.085,w:.0179,v:.15,vl:.080,on:.003,de:.07,copete:.08,va:(x,y,z)=>[-1,y*1.5,-.05]},                                       // hacia atrás
 7:{n:124,l:.16,la:.13,w:.0190,v:.075,vl:.075,on:.002,de:.04,copete:.03,nudo:[-.125,0,.075]},
 8:{n:124,l:.17,la:.16,w:.0213,v:.11,vl:.085,on:.005,de:.07,copete:.06,va:(x,y,z)=>[-.45,(y>.012?1:-1)*1,-.5]},
 9:{n:124,l:.16,la:.13,w:.0190,v:.08,vl:.075,on:.002,de:.04,copete:.04,nudo:[-.07,0,.13]}};
const enCraneo=(v,k)=>forma(Math.atan2(v.y,v.x),Math.atan2(Math.hypot(v.x/.126,v.y/.109),v.z/.143),k);
const PEL={};
/* Peinado dibujado mechón a mechón: todos salen de un remolino arriba de la frente y acaban en punta, por capas.
   mechón: [giro donde acaba, altura donde acaba, ancho, volumen, cuánto se levanta la punta, dónde empieza (0 remolino), capa, curva] */
function mechones(g,r,oscu,raya){
  let W;const V=(...a)=>new Vector3(...a),nace=(a,e)=>W=V(Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)),CP=raya?[1.04,1.09,1.13,1.17]:[1.05,1.13,1.2,1.24],
  mechon=(a,e,w,vo,pu,t0,ca,cu=0,k=1)=>{const F=V(Math.cos(a)*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)),om=Math.acos(Math.max(-1,Math.min(1,W.dot(F)))),so=Math.sin(om)||1,m=7,q=[],uv=[];
    for(let j=0;j<=m;j++){const t=t0+(1-t0)*j/m,u=j/m,d=W.clone().multiplyScalar(Math.sin((1-t)*om)/so).addScaledVector(F,Math.sin(t*om)/so),l=V().crossVectors(W,F).normalize();d.addScaledVector(l,cu*Math.sin(u*Math.PI*.5)*Math.sin(u*Math.PI*.5)).normalize();
      const A=Math.atan2(d.y,d.x),E=Math.asin(Math.max(-1,Math.min(1,d.z))),h=CP[ca]+vo*Math.sin(Math.min(1,.12+u*.95)*Math.PI)-(ca>1?.05*u:0)+pu*1.75*u*u*u*u*u;q.push([V(...forma(A,Math.PI/2-E,h)),d])}
    const n=5,p=[],c=[],ix=[],T_=V(),L=V();
    for(let j=0;j<=m;j++){const u=j/m,[C,N]=q[j];T_.copy(q[Math.min(m,j+1)][0]).sub(q[Math.max(0,j-1)][0]).normalize();L.crossVectors(T_,N).normalize();
      const X=w*(u<.55?.5+.5*Math.sin(u/.55*Math.PI/2):Math.pow(Math.max(0,1-((u-.55)/.45)**1.5),.9)+.015);
      for(let i=0;i<n;i++){const x=i/(n-1)*2-1,y=(1-x*x)*X*.5;p.push(C.x+L.x*x*X+N.x*y,C.y+L.y*x*X+N.y*y,C.z+L.z*x*X+N.z*y);uv.push(x*X,X);
        const z=k*[.66,.84,1,1.08][ca]*(i===0||i===n-1?.4:i===2?1.16:.95)*(.72+.42*Math.sin(Math.min(1,u*1.15+.1)*Math.PI*.62))*(u>.75?.86:1);c.push(z,z,z*(1+.05*(1.1-z)))}}
    for(let j=0;j<m;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    const e_=new BufferGeometry();e_.setAttribute('position',new Float32BufferAttribute(p,3));e_.setAttribute('color',new Float32BufferAttribute(c,3));e_.setAttribute('uv',new Float32BufferAttribute(uv,2));e_.setIndex(ix);e_.computeVertexNormals();g.push(e_)};
  nace(0,1.12);g.push(oscu(casco(1.03),.5));
  if(raya){           // corto, con la raya casi al centro: los mechones salen de la frente hacia los lados y hacia atrás
    const o=x=>(r()-.5)*x;
    for(const s of[-1,1])for(const[a,e,w]of[[1.1,-.2,.017],[1.32,-.02,.021],[1.62,.0,.023],[1.92,-.16,.024],[2.22,-.34,.025],[2.52,-.48,.025],[2.84,-.56,.025]])mechon(s*a+o(.05),e+o(.06),w,.02,.03,.45,0,s*o(.1));mechon(Math.PI,-.58,.025,.02,.03,.45,0,0);
    for(const s of[-1,1])for(const[a,e,w,p]of[[1.2,.06,.023,.1],[1.55,.14,.026,.17],[1.95,.04,.028,.13],[2.3,-.04,.029,.08],[2.65,-.14,.029,.07],[3.0,-.18,.029,.07]])mechon(s*a+o(.08),e+o(.06),w,.035,p,.3,1,s*(.05+o(.08)));
    // de arriba hacia atrás
    nace(-.12,.62);for(const[a,e,w,p,c]of[[2.9,.22,.034,.1,.1],[-2.75,.24,.034,.12,-.1],[2.35,.34,.034,.13,.16],[-2.2,.36,.034,.13,-.16],[1.8,.4,.033,.16,.2],[-1.7,.42,.033,.15,-.2]])mechon(a+o(.1),e+o(.06),w,.07,p,.0,2,c);
    // los de la frente: nacen en la raya, suben un poco, se abren y acaban en punta en la sien
    for(const s_ of[-1,1])for(const[a,e,w,vo,p,c,k]of[[1.5,.42,.021,.09,.2,.3,2],[1.3,.33,.022,.1,.24,.34,3],[1.16,.2,.02,.09,.14,.42,2],[1.02,.24,.019,.11,.2,.4,3],[.98,.06,.019,.08,.07,.5,2],[.82,.14,.016,.1,.1,.52,3],[.74,.02,.013,.07,.03,.55,3]])mechon(s_*a+o(.1)-.05,e+o(.05),w,vo,p,.0,k,s_*c,.85+r()*.4);
    // la línea del pelo: puntas cortas y desparejas, con el pico de la raya
    nace(-.05,.86);for(const[a,e,w,c]of[[.08,.34,.014,.05],[-.18,.38,.014,-.05],[.3,.36,.016,.14],[-.38,.35,.017,-.14],[.5,.26,.018,.18],[-.58,.27,.018,-.18],[.68,.12,.018,.14],[-.74,.14,.018,-.14]])mechon(a,e,w,.04,.02,.0,2,c);
    nace(-.05,.8);for(const[a,e,w,p,c]of[[2.6,.95,.016,.16,.3],[-2.4,.9,.015,.16,-.25],[1.6,.8,.015,.18,.3],[-1.5,.85,.014,.14,-.3],[.7,1.0,.009,.16,.5]])mechon(a,e,w,.08,p,.0,3,c);return}
  {const q=forma(0,Math.PI/2-1.12,1.17);g.push(oscu(bolita(q[0],0,q[2],.02,.02,.012,8),.95))}const o=x=>(r()-.5)*x;
  // de abajo: patillas, encima de las orejas y nuca
  for(const s of[-1,1]){for(const[a,e,w]of[[1.12,-.2,.017],[1.36,.02,.022],[1.66,.0,.024],[1.95,-.16,.025],[2.25,-.34,.026],[2.55,-.5,.026],[2.86,-.6,.026]])mechon(s*a+o(.05),e+o(.07),w,.03,.05,.42,0,s*o(.14))}mechon(Math.PI,-.62,.026,.03,.05,.42,0,0);
  // de en medio, con las puntas que se abren
  for(const s of[-1,1]){for(const[a,e,w,p]of[[1.14,.1,.024,.16],[1.5,.2,.027,.24],[1.9,.06,.029,.2],[2.25,-.02,.031,.13],[2.62,-.14,.031,.12],[2.98,-.2,.03,.12]])mechon(s*a+o(.1),e+o(.08),w,.05,p,.25,1,s*(.06+o(.1)))}
  // de arriba
  for(const s of[-1,1]){for(const[a,e,w,p]of[[.98,.4,.027,.15],[1.42,.52,.03,.26],[1.95,.44,.032,.24],[2.45,.3,.034,.19],[2.92,.26,.034,.14]])mechon(s*a+o(.12),e+o(.08),w,.05,p,.05,2,s*(.08+o(.12)))}
  // flequillo: el mechón grande del centro cae entre las cejas; a los lados se ve la frente
  for(const[a,e,w,c,k]of[[.2,.42,.014,0,1],[-.24,.4,.014,-.02,1],[.5,.32,.015,.03,1],[-.4,.17,.017,-.05,1],[.42,.13,.016,.07,2],[-.64,.06,.021,-.1,2],[.72,.03,.021,.1,2],[-.92,-.1,.022,-.08,1],[.97,-.12,.022,.08,1],[-.02,-.01,.0225,.05,2]])mechon(a,e,w,.06,.03,0,k,c);
  // remolino: puntas que se levantan
  for(const[a,e,w,p,c]of[[1.9,.95,.018,.2,.3],[-2.0,1.0,.016,.13,-.25],[2.9,.8,.02,.16,.2],[-2.75,.72,.02,.12,-.1],[1.1,.8,.016,.09,.15],[-.9,.86,.015,.1,.2]])mechon(a,e,w,.05,p,.0,3,c)}
export function pelo(est){
  if(PEL[est])return PEL[est];let s=est*97+13;const r=()=>(s=(s*16807)%2147483647)/2147483647,g=[],V=(...a)=>new Vector3(...a),oscu=(e,k)=>{const n=e.attributes.position.count;e.setAttribute('color',new Float32BufferAttribute(new Float32Array(n*3).fill(k),3));return e};
  // cinta que pasa por unos puntos: [centro, hacia fuera], ancha en medio y fina en la punta
  const tira=(q,w,k0,k1,gr=.34,romo=0)=>{const n=4,m=q.length-1,p=[],c=[],ix=[],T_=V(),A=V();for(let j=0;j<=m;j++){const t=j/m,[C,N]=q[j];T_.copy(q[Math.min(m,j+1)][0]).sub(q[Math.max(0,j-1)][0]).normalize();A.crossVectors(T_,N).normalize();const W=w*(romo?j===m?.45:1:j===m?.05:Math.min(1,.65+t*1.6)*Math.pow(1-t*t*t,.8));
      for(let i=0;i<n;i++){const a=i/(n-1)*Math.PI,x=-Math.cos(a)*W,y=Math.sin(a)*W*gr;p.push(C.x+A.x*x+N.x*y,C.y+A.y*x+N.y*y,C.z+A.z*x+N.z*y);const z=(k0+(k1-k0)*t)*(i===0||i===n-1?.8:1);c.push(z,z,z)}}
    for(let j=0;j<m;j++)for(let i=0;i<n-1;i++){const a=j*n+i;ix.push(a,a+n,a+1,a+1,a+n,a+n+1)}
    const e=new BufferGeometry();e.setAttribute('position',new Float32BufferAttribute(p,3));e.setAttribute('color',new Float32BufferAttribute(c,3));e.setIndex(ix);e.computeVertexNormals();g.push(e)};
  if(est===10)g.push(oscu(casco(1.034),.9));
  else if(est===11||est===12)mechones(g,r,oscu,est===12);
  else if(est===2){                 // rizos: resortes cortos, apretados a los lados y con volumen arriba
    g.push(oscu(casco(1.05),.5));
    for(let i=0;i<104;i++){const e=Math.asin(1-(i+.5)/104*1.34),a=i*2.39996,ca=Math.cos(a);if(e<linea(ca)+.02)continue;const al=suav(.15,.9,e),n=V(ca*Math.cos(e),Math.sin(a)*Math.cos(e),Math.sin(e)),o=V(...forma(a,Math.PI/2-e,1.03+.05*al)),u=V(r()-.5,r()-.5,r()-.5).cross(n).normalize(),v=n.clone().cross(u),
        R=(.0125+r()*.004)*(.8+.4*al),L=.012+.024*al+r()*.01,f=r()*6.28,gi=r()<.5?-1:1,q=[],m=5;for(let j=0;j<=m;j++){const t=j/m,w=f+gi*t*6.4,c=o.clone().addScaledVector(n,L*t).addScaledVector(u,Math.cos(w)*R+.012*t*(r()-.5)).addScaledVector(v,Math.sin(w)*R);q.push([c,u.clone().multiplyScalar(Math.cos(w)).addScaledVector(v,Math.sin(w)).addScaledVector(n,.5).normalize()])}
      const k=.8+r()*.4;tira(q,.0115+.002*al,k*.6,k*1.15,.8,1)}}
  else{
    const E=PEI[est],nu=E.nudo&&V(...E.nudo);g.push(oscu(casco(1.03,est===8?.2:0),.58));
    for(let i=0;i<E.n;i++){
      const e=Math.asin(1-(i+.5)/E.n*1.4),a=i*2.39996+r()*.2,ca=Math.cos(a);if(e<linea(ca)+(ca>.12?.05:0))continue;
      const al=E.rad?1:suav(.28,.95,e),fr=suav(.3,.9,ca)*suav(1.25,.7,e)*suav(.25,.5,e),P_=V(...forma(a,Math.PI/2-e,1.01)),L=E.rad?(ca>.2?.068+.05*suav(.5,1.2,e):.075+.03*suav(.3,1.2,e))*(.8+r()*.45):(E.la+(E.l-E.la)*al)*(.8+r()*.4),m=5,vo=(E.vl+(E.v-E.vl)*al)*(.75+r()*.5)+E.copete*fr,q=[],de=[(r()-.5)*E.de,(r()-.5)*E.de,(r()-.5)*E.de],fa=r()*6.28;
      const c=P_.clone(),D=V(),a_=Math.sin(a*5.1+1);for(let j=0;j<=m;j++){const t=j/m,N=c.clone().normalize();
        if(nu)D.copy(nu).sub(c);else if(E.rad)D.set(c.x*2.2+.035,c.y*2.6+(c.x>.04?.05*Math.sign(a_):0),-.16);else{const lado=1-al,w=E.va(c.x,c.y,c.z);const de_=suav(-.35,.35,ca);D.set(w[0]*al-(.35+.9*de_)*lado,w[1]*al,w[2]*al-lado*(1.05-.8*de_))}
        D.normalize();D.x+=de[0];D.y+=de[1];D.z+=de[2];D.addScaledVector(N,-D.dot(N)).normalize();
        const h=E.rad?1.02+vo*Math.sin(Math.min(1,t*1.5)*Math.PI/2)*(1-.12*t)+.05*t*t*(i%3):1.012+vo*Math.sin(Math.min(1,t*1.25+.0)*Math.PI*.62)*(1-.35*t*t),b=V(...enCraneo(c,h)).addScaledVector(V().crossVectors(D,N),Math.sin(t*7+fa)*E.on*t);q.push([b,N]);
        if(nu&&c.distanceTo(nu)<L/m*1.2&&j<m){for(let z=j+1;z<=m;z++)q.push([b.clone().lerp(nu,(z-j)/(m-j)),N]);break}
        c.addScaledVector(D,L/m);c.set(...enCraneo(c,1))}
      const k=.84+r()*.3;tira(q,E.w*(.8+r()*.45)*(1-.2*(1-al)),k*.72,k*1.1)}
    if(est===8)for(let i=0;i<30;i++){const a=Math.PI+(i/29-.5)*4.1,n=V(Math.cos(a),Math.sin(a),0),o=V(...forma(a,Math.PI/2-.62,1.05)),L=.31+r()*.06,q=[],fa=r()*6;for(let j=0;j<=6;j++){const t=j/6;q.push([o.clone().add(V(n.x*(.022*Math.sin(t*2.6)+(i%2)*.008),n.y*(.022*Math.sin(t*2.6)+(i%2)*.008)+Math.sin(t*6+fa)*.004,-L*t)),n])}const k=.78+r()*.4;tira(q,.0235,k*.85,k*1.1)}      // melena
    if(est===7){g.push(oscu(bolita(-.135,0,.078,.024,.026,.026,8),.5));for(let i=0;i<12;i++){const a=i*2.4,R=.022*Math.sqrt((i+.5)/12),y=Math.cos(a)*R,z=Math.sin(a)*R,q=[],n=V(-.6,y*30,.5+z*30).normalize(),L=.27+r()*.06;for(let j=0;j<=6;j++){const t=j/6;q.push([V(-.14-.075*Math.sin(t*2.2)-z*.3,y*(1+1.1*Math.sin(t*2.7))+Math.sin(t*5+i)*.004,.08+z+.035*Math.sin(t*2)-L*t*t),n])}const k=.78+r()*.4;tira(q,.0155,k*.85,k*1.1)}}      // cola
    if(est===9){g.push(oscu(bolita(-.078,0,.158,.044,.048,.04,14),.62));for(let i=0;i<20;i++){const a=i*2.4,e=.1+i/20*1.25,q=[],gi=.9+r()*.4;for(let j=0;j<=5;j++){const t=j/5,b=a+gi*t,z=e+(t-.5)*.3,n=V(Math.cos(b)*Math.cos(z),Math.sin(b)*Math.cos(z),Math.sin(z));q.push([V(-.078+n.x*.046,n.y*.05,.155+n.z*.042),n])}const k=.78+r()*.4;tira(q,.0175,k*.8,k*1.1)}}}      // moño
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
