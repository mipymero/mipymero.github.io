// Pabellón cubierto de la Copa Caribe (6 contra 6). Todo procedural. Lo estático se junta por material para gastar pocas llamadas de dibujo.
import*as T from'three';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
import{GRAD}from'./comun.js';
const PI=Math.PI,AZUL='#1f5fd0',VERDE='#0f8a55';
/* PALETAS: mismo pabellón, tres ambientes. falda = cuánto se apaga el piso lejos de la cancha; reb = fuerza de los reflejos del piso. */
const PAL={
 anime:{pista:'#f2965f',ata:'#e27f49',borde:'#2f959b',parq:'#f3c78d',linea:'#ffffff',grada:'#5577cc',huella:'#86a2e6',muro:'#3558b4',alto:'#5f86de',asA:'#2f74e6',asB:'#19a86a',asC:'#ffb52e',metal:'#e9eef8',oscuro:'#26356e',cercha:'#dfe7fa',
  cielo:['#4a78dc','#a9cdfb'],hemi:['#eef4ff','#d9a878'],sol:['#fff6e6',1],hk:1,gente:1,falda:.12,reb:.3,haz:.06,hazC:['#ffffff','#fff1c2'],neon:['#ffd23c','#ffffff'],texto:.92},
 arcade:{pista:'#d2541f',ata:'#a8380f',borde:'#0b4a63',parq:'#4a2c66',linea:'#ffffff',grada:'#1d1442',huella:'#2b1d5c',muro:'#160d38',alto:'#0e0828',asA:'#1c45c8',asB:'#0c8a5a',asC:'#8a1fb0',metal:'#8f93c8',oscuro:'#0d0a22',cercha:'#4a4290',
  cielo:['#05030f','#1c0d45'],hemi:['#cfd4ff','#7a3a8a'],sol:['#f4f0ff',1],hk:1,gente:.42,falda:.62,reb:.95,haz:.2,hazC:['#22e6ff','#ff2fc0','#8a5bff','#ffe14a'],neon:['#19f0ff','#ff2fb4'],texto:.85},
 hibrido:{pista:'#b8581f',ata:'#974313',borde:'#0f4d54',parq:'#96622f',linea:'#f7f7f2',grada:'#3c4450',huella:'#4d5663',muro:'#27303d',alto:'#151b25',asA:'#234f9e',asB:'#1f7450',asC:'#7d8794',metal:'#aab2bd',oscuro:'#161a21',cercha:'#8b93a0',
  cielo:['#05070b','#141b26'],hemi:['#dfe9f6','#80624a'],sol:['#fff3df',1],hk:1,gente:.62,falda:.5,reb:.6,haz:.1,hazC:['#fff4dc','#dcebff'],neon:['#e8f1ff','#e8f1ff'],texto:.8}};
export function crea(K,{L,W}){
  const est=K.est,P=PAL[est],arc=est==='arcade',ani=est==='anime',hib=est==='hibrido',cal=K.cal,r=K.r,uT={value:0},uF={value:0},esc=K.escena;
  K.ambiente(P.hemi[0],P.hemi[1],P.hk);K.sol(-7,-5,17,P.sol[0],P.sol[1]);K.cielo(...P.cielo);
  const col=c=>{const q=new T.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,Math.min(1,h.s*K.E.sat),h.l)},osc=(c,k)=>new T.Color(c).multiplyScalar(k);
  /* LOTE: junta piezas pintadas por vértice en una sola malla */
  const lote=()=>{const gs=[],o={gs,
    mete(g,c,m,uv){if(!uv)g.deleteAttribute('uv');if(m)g.applyMatrix4(m);if(!g.attributes.color){const q=c.isColor?c:col(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)q.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3))}gs.push(g);return o},
    caja(w,d,h,c,x,y,z,rz=0,rx=0,ry=0){return o.mete(new T.BoxGeometry(w,d,h),c,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'ZYX')).setPosition(x,y,z+h/2))},
    barra(a,b,e,c,capsula,m){const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A),l=D.length(),g=capsula?new T.CapsuleGeometry(e,l,1,6):new T.BoxGeometry(e,l,e),M=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.normalize())).setPosition(A.add(B).multiplyScalar(.5));return o.mete(g,c,m?m.clone().multiply(M):M)},
    malla(mat,q={}){const m=K.pon(mergeGeometries(gs),mat,0,0,0,q);if(q.orden)m.renderOrder=q.orden;return m}};return o};
  const solido=K.mat('#ffffff',{vc:true,rough:.6}),firme=K.mat('#ffffff',{vc:true,rough:.9,lados:false}),
    basico=o=>new T.MeshBasicMaterial({toneMapped:false,...o}),suma=o=>basico({transparent:true,blending:T.AdditiveBlending,depthWrite:false,vertexColors:true,...o});
  const S=lote(),G=lote(),B=lote(),A=lote();   // S: muebles y gente (dan sombra) · G: gradas y techo · B: luces encendidas · A: resplandores

  /* ── PISO ── */
  const madera=K.tela(512,512,(g,w,h)=>{g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);const n=16,a=h/n;for(let f=0;f<n;f++){let x=-r()*200;while(x<w){const l=130+r()*130,v=218+r()*37|0;g.fillStyle=`rgb(${v},${v-3},${v-7})`;for(const dx of[0,-w])g.fillRect(x+dx,f*a,l,a);g.strokeStyle='rgba(90,55,25,.05)';for(let k=0;k<5;k++){const y=f*a+r()*a;g.beginPath();g.moveTo(x,y);g.bezierCurveTo(x+l*.3,y+3,x+l*.6,y-3,x+l,y);g.stroke()}g.fillStyle='rgba(60,30,10,.30)';g.fillRect(x+l-1,f*a,1.5,a);x+=l}g.fillStyle='rgba(60,30,10,.26)';g.fillRect(0,f*a,w,1.4)}},[1,1]);
  // techo de focos que se refleja en el piso brillante (solo en los estilos con materiales reales)
  const entorno=ani?null:K.tela(512,256,(g,w,h)=>{g.fillStyle=arc?'#0a0620':'#14181f';g.fillRect(0,0,w,h);const luz=(az,el,aw,ah,c)=>{const x=((az+360)%360)/360*w,y=(90-el)/180*h;for(const dx of[-w,0,w]){g.fillStyle=c;g.fillRect(x+dx-aw/360*w/2,y-ah/180*h/2,aw/360*w,ah/180*h)}};
    for(let a=0;a<360;a+=15)for(const e of[33,44,56,68])luz(a+7.5,e,e>60?8:5,3.4,arc?['#38e8ff','#ff4fc4','#a884ff','#ffffff'][(a/15+e)%4|0]:'#fffaf0');});
  if(entorno)entorno.mapping=T.EquirectangularReflectionMapping;
  const pisoMat=(rough,k)=>{const m=K.mat('#ffffff',{vc:true,map:madera,rough});if(entorno){m.envMap=entorno;m.envMapIntensity=k;m.envMapRotation.set(PI/2,0,0);m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <lights_fragment_maps>','vec3 irr_=irradiance;\n#include <lights_fragment_maps>\nirradiance=irr_;')}}return m}; // el entorno solo da brillo, no aclara el color
  const losa=(x0,x1,y0,y1,c,z,esc_=4,nx=1,ny=1)=>{const g=new T.PlaneGeometry(x1-x0,y1-y0,nx,ny),p=g.attributes.position,u=g.attributes.uv,q=col(c),a=[];g.translate((x0+x1)/2,(y0+y1)/2,z);
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),d=Math.max(0,Math.hypot(Math.max(0,Math.abs(x)-6),Math.max(0,Math.abs(y)-3))-1.5),k=1-P.falda*Math.min(1,d/8);a.push(q.r*k,q.g*k,q.b*k);u.setXY(i,x/esc_,y/esc_)}g.setAttribute('color',new T.Float32BufferAttribute(a,3));return g};
  K.pon(losa(-16,14.2,-11.2,11.2,P.parq,0,4,20,16),pisoMat(.24,arc?3:2.5));
  K.pon(mergeGeometries([losa(-11,11,-6,6,P.borde,.004,7,22,12),losa(-L,-3,-W,W,P.pista,.008,6,6,6),losa(3,L,-W,W,P.pista,.008,6,6,6),losa(-3,3,-W,W,P.ata,.008,6,6,6)]),pisoMat(.2,arc?3:2.5));
  {const l=lote(),e=.06,R=(x0,x1,y0,y1)=>l.mete(new T.PlaneGeometry(x1-x0,y1-y0).translate((x0+x1)/2,(y0+y1)/2,.014),P.linea);for(const y of[-W,W])R(-L-e/2,L+e/2,y-e/2,y+e/2);for(const x of[-L,-3,3,L])R(x-e/2,x+e/2,-W+e/2,W-e/2);
   l.malla(arc?basico({vertexColors:true}):K.mat('#ffffff',{vc:true,rough:.5}))}
  // tira de resplandor en el piso: brilla al centro y se apaga a los lados
  const tira=(a,b,an,c,z=.018,k=1)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy),nx=-dy/l*an,ny=dx/l*an,q=osc(col(c),k),g=new T.BufferGeometry(),ps=[],cs=[];for(const s of[-1,-.55,-.25,0,.25,.55,1]){const f=(1-Math.abs(s))**3;for(const p of[a,b]){ps.push(p[0]+nx*s,p[1]+ny*s,z);cs.push(q.r*f,q.g*f,q.b*f)}}
    g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ps.map((_,i)=>+(i%3===2)),3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex([0,2,4,6,8,10].flatMap(i=>[i,i+1,i+2,i+1,i+3,i+2]));A.mete(g)};
  // marco de resplandor con esquinas a inglete
  const marco=(x,y,an,c,k)=>{const q=osc(col(c),k),ps=[],cs=[],id=[],pasos=[-1,-.55,-.25,0,.25,.55,1];pasos.forEach((s,i)=>{const f=(1-Math.abs(s))**3,e=s*an;for(const[u,v]of[[1,1],[-1,1],[-1,-1],[1,-1]]){ps.push(u*(x+e),v*(y+e),.018);cs.push(q.r*f,q.g*f,q.b*f)}if(i<6)for(let j=0;j<4;j++){const a=i*4+j,b=i*4+(j+1)%4;id.push(a,a+4,b,b,a+4,b+4)}});
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(ps,3));g.setAttribute('normal',new T.Float32BufferAttribute(ps.map((_,i)=>+(i%3===2)),3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));g.setIndex(id);A.mete(g)};
  if(arc){marco(L,W,.6,'#ff9a5a',.55);for(const x of[-3,3])tira([x,-W],[x,W],.3,'#ff9a5a',.018,.4);marco(11,6,.75,P.neon[0],.7);for(const s of[-1,1]){B.caja(22,.05,.02,P.neon[0],0,s*6,.004);B.caja(.05,12,.02,P.neon[0],s*11,0,.004)}}
  // charco de luz redondo
  const disco=(n=16)=>{const g=new T.CircleGeometry(1,n),q=new T.RingGeometry(0,1,n,3),c=[],p=q.attributes.position;for(let i=0;i<p.count;i++){const d=Math.hypot(p.getX(i),p.getY(i)),f=(1-d*d)**2;c.push(f,f,f)}g.dispose();q.setAttribute('color',new T.Float32BufferAttribute(c,3));return q};
  const charco=(x,y,rx,ry,c,k,z=.02)=>{const g=disco(),a=g.attributes.color,q=osc(col(c),k);for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*q.r,a.getX(i)*q.g,a.getX(i)*q.b);g.scale(rx,ry,1);A.mete(g,0,new T.Matrix4().makeTranslation(x,y,z))};
  if(hib||arc)for(const[x,k]of[[-7.4,1],[-3.9,.7],[1.6,.9],[5.4,.6]])for(const y of[-2.6,2.6]){const c=arc?P.hazC[(y>0?0:y<0?1:2)]:'#fff3dc';charco(x,y*(1+x*.02),1.9,.5,c,(arc?.055:.042)*k);charco(x,y*(1+x*.02),3,1.2,c,(arc?.06:.042)*k)}   // reflejo alargado de los focos en la laca
  if(ani){ // brillo diagonal de dibujo animado sobre el piso encerado
    for(const[x,an,k]of[[-8.2,.3,.05],[-7.3,.95,.075],[1.2,.3,.05],[2.1,1,.075],[8.6,.7,.075]]){const g=new T.PlaneGeometry(an,12),p=g.attributes.position;for(let i=0;i<4;i++)p.setX(i,p.getX(i)+p.getY(i)*.35);A.mete(g,osc('#fff4dd',k),new T.Matrix4().makeTranslation(x,0,.02))}}

  /* ── LETREROS LED ── */
  const letra=(g,t,x,y,s,c,al='center')=>{g.font=`italic 900 ${s}px "Arial Black",Impact,Arial,sans-serif`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=c;g.fillText(t,x,y)};
  const led=K.tela(1024,128,(g,w,h)=>{const F=arc?[['#ff1f9c','#7a12d8'],['#06b8e8','#1238c8'],['#ffb400','#ff4a00']]:[['#e8263f','#b80f3a'],['#12449c','#0a2a6e'],['#ffc21f','#ff9410']];let x=0;
    [['REMATE',300,'#fff'],['COPA CARIBE',444,'#fff'],['VOLEA',280,'#1a1030']].forEach(([t,a,c],i)=>{const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,F[i][0]);d.addColorStop(1,F[i][1]);g.fillStyle=d;g.fillRect(x,0,a,h);
      g.fillStyle='rgba(255,255,255,.16)';for(const k of[0,1]){const q=x+(k?a-46:0);g.beginPath();g.moveTo(q+20,0);g.lineTo(q+46,0);g.lineTo(q+26,h);g.lineTo(q,h);g.fill()}
      g.save();g.beginPath();g.rect(x,0,a,h);g.clip();g.translate(x+a/2,h/2+4);g.scale(i===1?.78:.86,1);letra(g,t,0,0,74,c);g.restore();x+=a});},[1,1]);
  const luzLed=basico({map:led,vertexColors:true}),D=lote(),R=lote(),LARGO=7.6;
  // cartel: centro (x,y) de la base, ancho w, alto h; g=giro (0 mira a -y, -PI/2 mira a -x)
  const plano=(w,h,x,y,z,g,inc=0,u=1)=>{const q=new T.PlaneGeometry(w,h);q.translate(0,h/2,0);if(u!==1){const a=q.attributes.uv;for(let i=0;i<4;i++)a.setX(i,a.getX(i)*u)}return q.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(PI/2-inc,0,g,'ZYX')).setPosition(x,y,z))};
  const cartel=(x,y,w,g,h=.92,reb=1)=>{const fx=Math.sin(g),fy=-Math.cos(g),rx=Math.cos(g),ry=Math.sin(g);D.mete(plano(w,h-.06,x+fx*.07,y+fy*.07,.04,g,0,w/LARGO),'#ffffff',0,1);S.caja(w+.06,.12,h,P.oscuro,x,y,0,g);
    for(let k=-Math.floor(w/3);k<=w/3;k++)S.caja(.06,.5,.5,P.oscuro,x+rx*k*1.45-fx*.25,y+ry*k*1.45-fy*.25,0,g);
    if(!reb)return;const l=1.7,p=[],c=[],u=[],id=[],pasos=[1,.5,.2,0];pasos.forEach((f,i)=>{const d=.08+l*i/3;for(const s of[-1,1]){p.push(x+rx*w/2*s+fx*d,y+ry*w/2*s+fy*d,.024);c.push(f*P.reb,f*P.reb,f*P.reb);u.push((s+1)/2*w/LARGO,i/3)}if(i<3){const b=i*2;id.push(b,b+2,b+1,b+1,b+2,b+3)}});
    const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(p,3));q.setAttribute('normal',new T.Float32BufferAttribute(p.map((_,i)=>+(i%3===2)),3));q.setAttribute('uv',new T.Float32BufferAttribute(u,2));q.setAttribute('color',new T.Float32BufferAttribute(c,3));q.setIndex(id);R.mete(q,0,0,1)};
  cartel(12.1,0,11.7,-PI/2);for(const s of[-1,1]){cartel(-1,s*9.3,21,s>0?0:PI,.92,s>0);cartel(11,s*9,2.2,s>0?-PI/4:-PI*.75)}cartel(-13.3,0,15,PI/2,.92,0);

  /* ── LETRAS EN EL PISO ── un solo lienzo con todos los rótulos */
  const rot=K.tela(1024,512,(g,w,h)=>{const L_=(t,x,y,a,s)=>{g.save();g.translate(x,y);const m=(g.font=`italic 900 ${s}px "Arial Black",Impact,Arial,sans-serif`,g.measureText(t).width);g.scale(Math.min(1,a/m),1);letra(g,t,0,0,s,'#fff');g.restore()};L_('COPA CARIBE',512,70,980,140);L_('VOLEA',256,200,480,120);L_('REMATE',768,200,480,120);L_('TOCORO',256,330,480,110);L_('CAIMÁN',768,335,480,104);
    g.fillStyle='#fff';for(let i=0;i<9;i++){g.beginPath();g.moveTo(20+i*110,490);g.lineTo(70+i*110,490);g.lineTo(110+i*110,425);g.lineTo(60+i*110,425);g.fill()}});
  const rotulo=(t,w,h,x,y,z,g,inc,c='#ffffff')=>{const q=plano(w,h,x,y,z,g,inc),a=q.attributes.uv,[u0,v0,u1,v1]={copa:[0,1-140/512,1,1],volea:[0,1-265/512,.5,1-140/512],remate:[.5,1-265/512,1,1-140/512],toc:[0,1-395/512,.5,1-275/512],cai:[.5,1-395/512,1,1-275/512],flecha:[0,.03,.98,.18]}[t];for(let i=0;i<4;i++)a.setXY(i,u0+(u1-u0)*a.getX(i),v0+(v1-v0)*a.getY(i));U.mete(q,c,0,1)};
  const U=lote();rotulo('copa',9.4,1.25,9.4,0,.016,-PI/2,PI/2);rotulo('volea',4.6,1.05,-10.6,0,.016,-PI/2,PI/2);
  for(const s of[-1,1]){rotulo('remate',4,.95,3.5,s*(s>0?5.7:4.8)*1,.016,PI,PI/2);rotulo('volea',4,.95,-4,s*(s>0?5.7:4.8),.016,PI,PI/2)}

  /* ── GRADAS ── anillo de esquinas redondas alrededor de la cancha; d = distancia hacia afuera */
  const XF=13.3,XN=-15,YO=10.4,RE=3,esquinas=[[XF-RE,YO-RE,0],[XN+RE,YO-RE,1],[XN+RE,RE-YO,2],[XF-RE,RE-YO,3]],NA=6;
  const camino=d=>{const q=[];for(const[cx,cy,k]of esquinas)for(let i=0;i<=NA;i++){const a=(k+i/NA)*PI/2,c=Math.cos(a),s=Math.sin(a);q.push([cx+c*(RE+d),cy+s*(RE+d),c,s])}q.push(q[0]);return q};
  const anillo=(l,d0,z0,d1,z1,c,uv)=>{const a=camino(d0),b=camino(d1),p=[],n=[],u=[],id=[],dl=Math.hypot(d1-d0,z1-z0),nd=-(z1-z0)/dl,nz=(d1-d0)/dl;let s=0;
    for(let i=0;i<a.length-1;i++){const e=Math.hypot(a[i+1][0]-a[i][0],a[i+1][1]-a[i][1]),k=p.length/3;for(const[q,z,v]of[[a[i],z0,0],[a[i+1],z0,0],[b[i],z1,1],[b[i+1],z1,1]])p.push(q[0],q[1],z),n.push(q[2]*nd,q[3]*nd,nz);u.push(-s/uv,0,-(s+e)/uv,0,-s/uv,1,-(s+e)/uv,1);s+=e;id.push(k,k+2,k+1,k+1,k+2,k+3)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(id);l.mete(g,c,0,uv)};
  const FI=9,HU=.85,SU=.45,Z0=.6,D0=.15,zf=i=>Z0+i*SU,df=i=>D0+i*HU,FA=5,ZA=6.2,DA=8.3,SA=.55,ap=(c,z)=>hib||arc?osc(col(c),1-.055*z):col(c);
  anillo(G,0,0,0,1.05,P.muro);anillo(G,0,1.05,D0,1.05,P.metal);anillo(G,D0,1.05,D0,Z0,P.oscuro);
  for(let i=0;i<FI;i++){if(i)anillo(G,df(i),zf(i-1),df(i),zf(i),ap(P.grada,zf(i)));anillo(G,df(i),zf(i),df(i+1),zf(i),ap(P.huella,zf(i)));if(arc&&i)anillo(B,df(i)-.012,zf(i)-.06,df(i)-.012,zf(i),osc(col(i%2?P.neon[1]:'#6a3cff'),.75))}
  anillo(G,df(FI),zf(FI-1),df(FI),5.15,P.muro);anillo(D,DA-.35,5.2,DA-.35,6,osc(new T.Color('#fff'),hib?.75:.95),LARGO);anillo(G,DA-.35,6,DA,6.3,P.metal);anillo(G,DA-.35,5.12,DA-.35,5.2,P.metal);
  for(let i=0;i<FA;i++){if(i)anillo(G,DA+i*HU,ZA+(i-1)*SA,DA+i*HU,ZA+i*SA,ap(P.grada,ZA+i*SA));anillo(G,DA+i*HU,ZA+i*SA,DA+(i+1)*HU,ZA+i*SA,ap(P.huella,ZA+i*SA))}
  anillo(G,DA+FA*HU,ZA+(FA-1)*SA,DA+FA*HU,10.6,P.muro);anillo(G,DA+FA*HU,10.6,DA+FA*HU,15,P.alto);anillo(B,DA+FA*HU-.03,10.5,DA+FA*HU-.03,10.66,osc(col(P.neon[0]),hib?.5:1));
  anillo(B,-.02,.97,-.02,1.05,osc(col(P.neon[0]),hib?.45:1));
  for(const y of[-3,3])rotulo('flecha',5.6,.5,XF-.02,y,.32,-PI/2,0,ani?'#ffd23c':P.neon[y>0?0:1]);
  // baranda del frente
  for(const[z,k]of[[1.32,.03]])anillo(G,.05,z,.05,z+k,P.metal),anillo(G,.05,z+k,.09,z+k,P.metal);for(const q of camino(.07))G.caja(.035,.035,.3,P.metal,q[0],q[1],1.04);for(let y=-7;y<7.1;y+=1.4)G.caja(.035,.035,.3,P.metal,XF+.07,y,1.04);for(let x=-11;x<10;x+=1.5)for(const s of[-1,1])G.caja(.035,.035,.3,P.metal,x,s*(YO+.07),1.04);
  // puestos: recorre el anillo y da [x,y,giro,tramo,posición]
  const puestos=(d,paso)=>{const q=[],R_=RE+d,ys=YO-RE;for(let y=-ys+paso/2;y<ys;y+=paso)q.push([XF+d,y,PI,'F',y]),q.push([XN-d,y,0,'N',y]);for(let x=XN+RE+paso/2;x<XF-RE;x+=paso)q.push([x,YO+d,-PI/2,'I',x]),q.push([x,-YO-d,PI/2,'D',x]);
    for(const[cx,cy,k]of esquinas){const n=Math.floor(R_*PI/2/paso);for(let i=0;i<n;i++){const a=(k+(i+.5)/n)*PI/2;q.push([cx+Math.cos(a)*R_,cy+Math.sin(a)*R_,a+PI,'E'+k,a])}}return q};
  const pasF=[5.67],pasI=[-8,0,7.6],hueco=(s,u,m=.45)=>s==='F'||s==='N'?pasF.some(p=>Math.abs(Math.abs(u)-p)<m):s==='I'||s==='D'?pasI.some(p=>Math.abs(u-p)<m):false;
  // escaleras de los pasillos con canto amarillo y pasamanos
  const escalera=(x,y,nx,ny)=>{const g=Math.atan2(ny,nx),tx=-ny,ty=nx;for(let i=0;i<FI;i++){const d=df(i);if(i<FI-1)G.caja(.42,.8,SU/2,P.huella,x+nx*(d+HU-.21),y+ny*(d+HU-.21),zf(i),g);if(i){const e=d-.42;B.caja(.05,.8,.012,osc(col(arc?P.neon[0]:'#ffd23c'),hib?.55:.95),x+nx*(d+.03),y+ny*(d+.03),zf(i),g);B.caja(.05,.8,.012,osc(col(arc?P.neon[0]:'#ffd23c'),hib?.45:.8),x+nx*(e+.03),y+ny*(e+.03),zf(i)-SU/2,g)}}
    for(const s of[-.42]){const f=i=>[x+nx*(df(i)+.4)+tx*s,y+ny*(df(i)+.4)+ty*s,zf(i)+.85];G.barra(f(1),f(FI-1),.05,P.metal);for(const i of[1,4,FI-1]){const q=f(i);G.caja(.04,.04,.85,P.metal,q[0],q[1],zf(i))}}};
  for(const p of pasF)for(const s of[-1,1]){escalera(XF,s*p,1,0);escalera(XN,s*p,-1,0)}for(const p of pasI)for(const s of[-1,1])escalera(p,s*YO,0,s);

  /* ── PANTALLAS Y MARCADOR ── */
  const lz=document.createElement('canvas');lz.width=1024;lz.height=430;const mg=lz.getContext('2d'),tm=new T.CanvasTexture(lz);tm.colorSpace=T.SRGBColorSpace;tm.anisotropy=8;let clave='';
  const marcador=info=>{const p=info.pts||[0,0],s=info.sets||[0,0],N=info.nom||['Tocororos','Caimanes'],C=info.col||[AZUL,VERDE],k=p+'|'+s+'|'+N+info.tit;if(k===clave)return;const antes=clave.split('|')[0].split(','),g=mg;clave=k;const w=1024,h=430;
    [0,1].map(i=>[i,'#'+new T.Color(C[i]).multiplyScalar(1.5).getHexString(),'#'+new T.Color(C[i]).multiplyScalar(.4).getHexString(),N[i].toUpperCase()]).forEach(([i,a,b,n])=>{const x=i*512,gana=antes.length>1&&+antes[i]<p[i],d=g.createLinearGradient(0,60,0,h);d.addColorStop(0,a);d.addColorStop(1,b);g.fillStyle=d;g.fillRect(x,0,512,h);g.fillStyle='rgba(255,255,255,.07)';for(let j=0;j<5;j++){g.beginPath();g.moveTo(x+j*120,h);g.lineTo(x+j*120+50,h);g.lineTo(x+j*120+170,70);g.lineTo(x+j*120+120,70);g.fill()}
      g.save();g.translate(x+(i?290:222),122);g.scale(.92,1);letra(g,n,0,0,82*Math.min(1,6.4/n.length),'#fff');g.restore();
      if(gana){g.fillStyle='rgba(255,226,74,.95)';g.fillRect(x+(i?122:52),172,340,232)}
      letra(g,p[i],x+(i?290:222),296,250,gana?'#14204a':'#fff')});
    g.fillStyle='#0a0f22';g.fillRect(0,0,w,64);letra(g,'COPA CARIBE'+(info.tit?' · '+info.tit:''),w/2,35,42,'#ffd23c');g.fillStyle='#0a0f22';g.beginPath();g.moveTo(438,64);g.lineTo(586,64);g.lineTo(566,h);g.lineTo(458,h);g.fill();letra(g,'SETS',512,112,38,'#ffd23c');letra(g,s[0],512,210,118,'#7db0ff');g.fillStyle='#ffffff55';g.fillRect(484,277,56,5);letra(g,s[1],512,346,118,'#5fe6a5');
    g.fillStyle='rgba(0,0,0,.13)';for(let y=0;y<h;y+=5)g.fillRect(0,y,w,1.5);tm.needsUpdate=true};
  const V=lote(),visor=(x,y,z,g,w,h,inc)=>{V.mete(plano(w,h,x,y,z,g,inc),'#ffffff',0,1);const fx=Math.sin(g),fy=-Math.cos(g),q=new T.BoxGeometry(w+.3,h+.3,.22);q.translate(0,h/2,-.13);G.mete(q,P.oscuro,new T.Matrix4().makeRotationFromEuler(new T.Euler(PI/2-inc,0,g,'ZYX')).setPosition(x,y,z));
    const e=.07,M=new T.Matrix4().makeRotationFromEuler(new T.Euler(PI/2-inc,0,g,'ZYX')).setPosition(x,y,z);for(const[a,b,cx,cy]of[[w+.3,e,0,-.11],[w+.3,e,0,h+.11],[e,h+.3,-w/2-.11,h/2],[e,h+.3,w/2+.11,h/2]])B.mete(new T.PlaneGeometry(a,b).translate(cx,cy,.01),osc(col(P.neon[arc?1:0]),hib?.55:1),M)};
  visor(13.22,0,1.22,-PI/2,5.9,2.48,.42);G.caja(1.3,5.9,1.3,P.oscuro,14.35,0,1);visor(1,YO+DA-.5,5.3,0,7,2.9,.05);visor(XN-DA+.5,0,5.3,PI/2,7,2.9,.05);visor(1,-YO-DA+.5,5.3,PI,7,2.9,.05);

  /* ── TÚNELES de salida, uno por equipo ── */
  for(const[s,c,t]of[[1,AZUL,'toc'],[-1,VERDE,'cai']]){const y=s*7.1,an=2.1;G.caja(3.6,an+.5,2.3,P.muro,XF+1.4,y,0);G.caja(1.1,an+.7,.16,c,XF-.75,y,2.22);for(const k of[-1,1])S.caja(1,.18,2.22,c,XF-.75,y+k*(an/2+.15),0);S.caja(.1,an+.66,.5,c,XF-1.28,y,1.82);rotulo(t,1.95,.46,XF-1.345,y,1.84,-PI/2,0);
    const q=plano(an+.12,1.9,XF-.42,y,0,-PI/2),o=q.attributes.position,a=[];for(let i=0;i<4;i++)osc(col(c),o.getZ(i)>.5?.05:arc?1:.5).toArray(a,i*3);q.setAttribute('color',new T.Float32BufferAttribute(a,3));B.mete(q);B.caja(.03,an+.7,.05,arc?c===AZUL?'#3aa0ff':'#2dffa0':'#ffffff',XF-1.35,y,1.76);
    S.caja(1.9,an-.3,.02,osc(col(c),.85),11.9,y,0);rotulo('flecha',1.5,.5,11.15,y,.026,-PI/2,PI/2)}

  /* ── PERSONAS DEL PABELLÓN (árbitros, fotógrafos, mesa) ── */
  const PIEL=['#f2c39b','#d99a6c','#a86b42','#7a4a2c'],PELO=['#1c1418','#3a2417','#6b3d1e','#17131a','#c79a4a'];
  const persona=(x,y,z,g,o={})=>{const M=new T.Matrix4().makeRotationZ(g).setPosition(x,y,z),pi=o.piel||PIEL[r()*4|0],pe=PELO[r()*5|0],ca=o.camisa||'#fff',pa=o.pant||'#1d2640',za=o.zap||'#f4f4f4',cad=o.pose==='pie'?.9:o.pose==='foto'?.42:.5,B_=(a,b,e,c)=>S.barra(a,b,e,c,1,M),E=(rr,sx,sy,sz,c,px,py,pz,ah=8,av=6,te=PI)=>S.mete(new T.SphereGeometry(rr,ah,av,0,2*PI,0,te).rotateX(PI/2).scale(sx,sy,sz),c,M.clone().multiply(new T.Matrix4().makeTranslation(px,py,pz)));
    for(const s of[-1,1]){if(o.pose==='pie'){B_([0,s*.1,.84],[0,s*.12,.14],.078,pa);B_([-.02,s*.12,.05],[.13,s*.13,.05],.05,za)}else if(o.pose==='foto'){B_([0,s*.1,.4],[s>0?.38:.1,s*.14,s>0?.45:.1],.08,pa);B_([s>0?.38:.1,s*.14,s>0?.45:.1],[s>0?.36:-.3,s*.14,.07],.065,pa)}else{B_([.02,s*.1,.5],[.42,s*.11,.5],.08,pa);B_([.42,s*.11,.46],[.42,s*.11,.1],.062,pa);B_([.4,s*.11,.05],[.54,s*.12,.05],.05,za)}}
    B_([0,0,cad+.1],[o.pose==='foto'?.06:.01,0,cad+.4],.155,ca);const h=cad+.48,bz=o.brazos||[[.12,.3,cad+.2,.3,.2,cad+.18],[.12,-.3,cad+.2,.3,-.2,cad+.18]];bz.forEach((b,i)=>{const s=i?-1:1;B_([.02,s*.18,h],b.slice(0,3),.054,ca);B_(b.slice(0,3),b.slice(3),.045,pi)});
    const c=K.E.cab,hz=cad+.74;B_([.01,0,cad+.5],[.02,0,cad+.6],.055,pi);E(.125*c,1,.93,1.1,pi,.03,0,hz);E(.137*c,1,1,1.08,o.gorra||pe,.005,0,hz+.03,8,4,PI*.52);if(o.gorra)S.caja(.13,.18,.02,o.gorra,...new T.Vector3(.17,0,hz+.035).applyMatrix4(M).toArray(),g);return M};
  // silla del árbitro
  {const y=-6.75,m=ani?'#e9eef8':P.metal,f=ani?'#ffb52e':arc?'#ff2fb4':'#1d3f86';for(const x of[-.42,.42]){S.barra([x,y+.42,0],[x*.8,y+.22,1.25],.06,m);S.barra([x,y-.62,0],[x*.8,y-.3,2.15],.06,m);S.barra([x*.8,y+.22,1.25],[x*.8,y+.1,1.72],.05,m);S.barra([x,y-.62,.08],[x,y+.42,.08],.05,m);S.barra([x*.95,y-.5,.7],[x*.9,y+.33,.7],.04,m)}
   for(let i=0;i<5;i++)S.barra([-.4+i*.012,y-.6+i*.065,.3+i*.32],[.4-i*.012,y-.6+i*.065,.3+i*.32],.045,m);S.caja(.8,.62,.07,f,0,y,1.22);S.caja(.62,.5,.09,f,0,y-.1,1.7);S.caja(.62,.08,.55,f,0,y-.36,1.78);S.caja(.86,.16,1.05,f,0,y+.42,.1);
   persona(0,y-.12,1.27,PI/2,{camisa:'#ffffff',pant:'#1b2a55',brazos:[[.2,.34,.72,.42,.2,.95],[.12,-.3,.7,.34,-.2,.62]]})}
  const arb={camisa:'#ffffff',pant:'#1b2a55'},baja=[[.05,.27,1.12,.12,.25,.9],[.05,-.27,1.12,.12,-.25,.9]];
  persona(.9,6.55,0,-PI/2,{pose:'pie',...arb,brazos:[[-.12,.3,1.18,-.2,.08,1.02],[-.12,-.3,1.18,-.2,-.08,1.02]]});
  // jueces de línea con banderín
  for(const[x,y,g]of[[9.55,6.55,-2.6],[9.55,-6.6,2.6],[-9.6,6.6,-.6],[-9.6,-6.6,.6]]){const M=persona(x,y,0,g,{pose:'pie',...arb,camisa:hib?'#c8342f':'#ff4a3a',gorra:'#ffffff',brazos:[baja[0],[.16,-.26,1.12,.34,-.2,1.2]]});S.barra([.34,-.2,1.12],[.46,-.2,1.62],.022,'#ffffff',0,M);S.mete(new T.BoxGeometry(.3,.02,.24),'#ff2a2a',M.clone().multiply(new T.Matrix4().makeRotationY(-.22).setPosition(.6,-.2,1.5)))}
  // fotógrafos arrodillados con cámara y chaleco
  const foto=(x,y,g,c)=>{const M=persona(x,y,0,g,{pose:'foto',camisa:c,pant:'#2a2f3c',zap:'#22252e',brazos:[[.24,.2,.82,.3,.05,1.08],[.24,-.2,.82,.3,-.05,1.08]]});S.barra([.24,0,1.12],[.36,0,1.12],.16,'#1a1c22',0,M);S.barra([.36,0,1.12],[.68,0,1.1],.1,'#2c2f38',0,M);S.barra([.62,0,1.1],[.7,0,1.1],.12,'#dfe3ea',0,M)};
  const chal=ani?['#ffd23c','#ff7a3c']:arc?['#ffe14a','#19f0ff']:['#c9a227','#4a5568'];[[11.55,4.6,PI+.15],[11.6,3.55,PI],[11.55,-4.9,PI-.1],[6.1,-7,PI/2+.5],[4.7,-7.2,PI/2+.35]].slice(0,[2,3,5][cal]).forEach((p,i)=>foto(...p,chal[i%2]));
  // carritos con balones
  const pelotas=[],carrito=(x,y)=>{const m=P.metal,c=arc?'#19f0ff':'#ffb52e';for(const a of[-1,1])for(const b of[-1,1]){S.barra([x+a*.18,y+b*.18,.1],[x+a*.36,y+b*.36,.98],.045,m);S.caja(.09,.05,.1,'#20242e',x+a*.2,y+b*.2,0)}for(const[z,k]of[[.95,.36],[.6,.29]])for(const s of[-1,1]){S.caja(k*2+.05,.05,.05,c,x,y+s*k,z);S.caja(.05,k*2+.05,.05,c,x+s*k,y,z)}S.caja(.52,.52,.04,c,x,y,.42);
    for(const[a,b,z]of[[-.15,-.15,.57],[.15,-.15,.57],[-.15,.15,.57],[.15,.15,.57],[-.2,-.2,.82],[.2,-.2,.82],[-.2,.2,.82],[.2,.2,.82],[-.13,-.1,1],[.14,.1,1.01],[-.1,.17,1]])pelotas.push([x+a,y+b,z])};
  carrito(8,-6.95);carrito(10.75,6.65);carrito(-7.4,-7);
  {const g=new T.IcosahedronGeometry(.125,1),p=g.attributes.position,a=[],cs=['#ffd23c','#2468dc','#ffffff'].map(col);g.computeVertexNormals();for(let i=0;i<p.count;i+=3){const x=p.getX(i)+p.getX(i+1)+p.getX(i+2),z=p.getZ(i)+p.getZ(i+1)+p.getZ(i+2),q=cs[(Math.floor((Math.atan2(z,x)+PI)/2.1)+(p.getY(i)>0?1:0))%3];for(let k=0;k<3;k++)q.toArray(a,(i+k)*3)}for(let i=0;i<p.count;i++)g.attributes.normal.setXYZ(i,p.getX(i)*8,p.getY(i)*8,p.getZ(i)*8);g.setAttribute('color',new T.Float32BufferAttribute(a,3));g.deleteAttribute('uv');
   const m=new T.InstancedMesh(g,solido,pelotas.length),M=new T.Matrix4();pelotas.forEach((q,i)=>m.setMatrixAt(i,M.makeRotationFromEuler(new T.Euler(r()*6,r()*6,0)).setPosition(...q)));esc.add(m)}
  // mesa de anotadores
  {S.caja(3,.62,.05,P.metal,0,8.05,.74);S.caja(3,.05,.74,arc?'#2b1d5c':'#12449c',0,7.76,0);rotulo('copa',2.7,.42,0,7.725,.18,0,0);S.caja(.05,.6,.74,P.oscuro,-1.45,8.05,0);S.caja(.05,.6,.74,P.oscuro,1.45,8.05,0);for(const x of[-1,0,1]){persona(x,8.6,-.02,-PI/2,{camisa:['#ffd23c','#ffffff','#ff7a3c'][x+1]});S.caja(.42,.44,.05,P.oscuro,x,8.62,.4);S.caja(.4,.05,.45,P.oscuro,x,8.86,.45);S.caja(.38,.26,.02,'#20242e',x,8,.79);S.caja(.38,.02,.25,'#20242e',x,7.88,.8,0,.2);B.caja(.33,.012,.2,'#9fd4ff',x,7.9,.83,0,.2)}}
  // bancos de los equipos
  const banca=[];for(const[s,c,t]of[[-1,AZUL,'toc'],[1,VERDE,'cai']]){const x=s*6;S.caja(5,.42,.07,c,x,7.35,.4);S.caja(5,.07,.42,c,x,7.6,.52);for(const k of[-2.3,0,2.3])S.caja(.08,.4,.4,P.metal,x+k,7.38,0);rotulo(t,2.4,.55,x,6.95,.03,0,PI/2);S.caja(5.4,1.5,.02,osc(col(c),.7),x,7.15,0);
    for(let i=0;i<7;i++)banca.push([x-2.1+i*.7,7.36,0,-PI/2,i===6?'#1c2233':c]);persona(x-s*3.2,6.75,0,-PI/2,{pose:'pie',camisa:'#1c2233',pant:'#1c2233',brazos:[[.2,.24,1.14,.22,-.1,1.2],[.2,-.24,1.14,.24,.1,1.16]]});
    for(let i=0;i<4;i++)S.barra([x-1.6+i*1.1,6.72,.02],[x-1.6+i*1.1,6.72,.2],.04,['#ffffff','#ff7a3c'][i%2],1)}

  /* ── TECHO: cerchas, focos y haces ── (nada cerca de la cámara) */
  const cercha=(a,b)=>{const n=Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.1),ex=a[1]===b[1],t=.26,z=a[2],pt=(k,s,v)=>{const x=a[0]+(b[0]-a[0])*k,y=a[1]+(b[1]-a[1])*k;return ex?[x,y+s*t,z+v*t]:[x+s*t,y,z+v*t]};for(const s of[-1,1])for(const v of[-1,1])G.barra(pt(0,s,v),pt(1,s,v),.075,P.cercha);for(let i=0;i<n;i++)for(const s of[-1,1])G.barra(pt(i/n,s,i%2?1:-1),pt((i+1)/n,s,i%2?-1:1),.04,P.cercha)};
  const ZT=10.3;for(const x of[8.5,14.5])cercha([x,-14,ZT],[x,14,ZT]);for(const s of[-1,1])cercha([7,s*8,ZT+.5],[21,s*8,ZT+.5]);cercha([-17.5,-14,9.8],[-17.5,14,9.8]);
  const focos=[];for(const x of[8.5,14.5,-17.5])for(let i=0;i<9;i++)focos.push([x,(i-4)*2.9,(x<0?9.8:ZT)-.55]);
  for(const[x,y,z]of focos){const s=x<0?1:-1,d=[s*.34,0,-.42];G.mete(new T.CylinderGeometry(.24,.15,.45,8,1,true).rotateX(-PI/2),P.oscuro,new T.Matrix4().makeRotationY(s*-.65).setPosition(x,y,z));G.mete(new T.CircleGeometry(.15,8),P.oscuro,new T.Matrix4().makeRotationY(s*-.65).setPosition(x-s*.13,y,z+.2));B.mete(new T.CircleGeometry(.22,10).rotateX(PI),arc?P.hazC[Math.round(y/2.9+4)%4]:'#fffdf2',new T.Matrix4().makeRotationY(s*-.65).setPosition(x+s*.11,y,z-.15))}
  // haces: conos que se apagan hacia abajo; en arcade se mueven y pintan el piso
  const haces=arc?[[8.5,-5.8,6,-8.6],[8.5,5.8,6,8.6],[8.5,-2.9,1,-5.6],[8.5,2.9,1,5.6],[14.5,-8.7,11.5,-3.5],[14.5,8.7,11.5,3.5],[-17.5,-2.9,-12,-6],[-17.5,2.9,-12,6]]:[[8.5,-8.7,1.5,-4],[8.5,8.7,1.5,4],[14.5,-5.8,6.5,-3],[14.5,5.8,6.5,3],[-17.5,-5.8,-9,-3],[-17.5,5.8,-9,3]],nh=haces.length;
  const mh=new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending,uniforms:{k:{value:P.haz}},vertexShader:'varying vec3 c;varying float f;varying vec3 n,v;void main(){vec4 p=modelViewMatrix*instanceMatrix*vec4(position,1.);c=instanceColor;f=-position.z;n=normalize(normalMatrix*mat3(instanceMatrix)*vec3(normal.xy*vec2(1.),0.));v=-normalize(p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'varying vec3 c;varying float f;varying vec3 n,v;uniform float k;void main(){float b=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(c*b*k*pow(1.-f,1.4),1.);\n#include <colorspace_fragment>\n}'});
  const gh=new T.CylinderGeometry(.05,1,1,20,4,true);gh.rotateX(PI/2);gh.translate(0,0,-.5);const HZ=new T.InstancedMesh(gh,mh,nh);HZ.frustumCulled=false;HZ.renderOrder=5;esc.add(HZ);
  const CH=arc?new T.InstancedMesh(disco(20),suma({}),nh):null;if(CH){CH.frustumCulled=false;CH.renderOrder=3;esc.add(CH)}
  const O=new T.Vector3(),Q=new T.Vector3(),N=new T.Vector3(),ab=new T.Vector3(0,0,-1),qt=new T.Quaternion(),es=new T.Vector3(),MM=new T.Matrix4(),cq=new T.Color();
  const mueveHaces=t=>{haces.forEach((h,i)=>{O.set(h[0],h[1],h[0]<0?9.2:ZT-.6);const a=arc?1:0;Q.set(h[2]+a*Math.sin(t*.7+i*1.7)*2.2,h[3]+a*Math.cos(t*.55+i*2.1)*1.4*(Math.abs(h[3])>5?.7:1),0);const l=N.copy(Q).sub(O).length();qt.setFromUnitVectors(ab,N.divideScalar(l));const rr=arc?1.15:2.3;HZ.setMatrixAt(i,MM.compose(O,qt,es.set(rr,rr,l*1.04)));if(CH){Q.z=.03;CH.setMatrixAt(i,MM.makeScale(1.7,1.35,1).setPosition(Q))}});HZ.instanceMatrix.needsUpdate=true;if(CH)CH.instanceMatrix.needsUpdate=true};
  haces.forEach((h,i)=>{cq.set(P.hazC[(i>>1)%P.hazC.length]);HZ.setColorAt(i,cq);if(CH)CH.setColorAt(i,cq.multiplyScalar(.5))});mueveHaces(0);
  // banderolas colgadas en la pared alta y banderas invitadas (inventadas)
  const banda=[['#1f5fd0','#ffffff'],['#e2263c','#1f9bb0'],['#0f8a55','#ffd23c'],['#ff7a3c','#1c2f7a'],['#1f9bb0','#ffd23c'],['#8a3cc0','#ffffff']];
  {let i=0;const cu=(x,y,g)=>{const[a,b]=banda[i++%6],k=hib?.6:arc?.8:1,w=1.5,h=2.6,z=11.2,fx=Math.sin(g)*.03,fy=-Math.cos(g)*.03;for(const[j,c,q]of[[0,a,1],[1,b,.34],[2,a,1]]){G.mete(plano(w/3,h,x+Math.cos(g)*(j-1)*w/3,y+Math.sin(g)*(j-1)*w/3,z,g).deleteAttribute('uv'),osc(col(c),k))}};
   const d=DA+FA*HU-.1;for(let y=-6;y<=6;y+=2.4){cu(XF+d,y,-PI/2);cu(XN-d,y,PI/2)}for(let x=-10;x<=9;x+=2.7){cu(x,YO+d,0);cu(x,-YO-d,PI)}}

  /* ── PÚBLICO ── tres niveles de detalle; brazos animados en la tarjeta gráfica: saludan, hacen la ola y saltan con el punto */
  const cuerpo=lod=>{const p=[],n=[],pa=[],br=[],mete=(g,c,b=0)=>{const q=g.index?g.toNonIndexed():g,A_=q.attributes.position,B_=q.attributes.normal;for(let i=0;i<A_.count;i++){p.push(A_.getX(i),A_.getY(i),A_.getZ(i));n.push(B_.getX(i),B_.getY(i),B_.getZ(i));pa.push(...(typeof c==='function'?c(A_.getZ(i)):c));br.push(b)}},CA=[1,0,0],PL=[0,1,0],PE=[0,0,1],PT=[0,0,0],cl=(r1,r2,h,k,z,x=0,y=0)=>new T.CylinderGeometry(r2,r1,h,k,1,true).rotateX(PI/2).scale(.8,1,1).translate(x,y,z+h/2);
    if(lod===2){mete(new T.CapsuleGeometry(.185,.26,2,7).rotateX(PI/2).scale(.8,1.08,1).translate(0,0,.7),CA);mete(new T.SphereGeometry(.14,8,5).rotateX(PI/2).translate(.02,0,1.18),PL);mete(new T.SphereGeometry(.155,8,3,0,2*PI,0,1.65).rotateX(PI/2).translate(-.015,0,1.2),PE);
      for(const s of[-1,1]){mete(new T.CapsuleGeometry(.05,.36,1,4).rotateX(PI/2).translate(0,s*.21,.7),z=>z>.74?CA:PL,s);mete(new T.CapsuleGeometry(.08,.3,1,4).rotateZ(-PI/2).translate(.2,s*.1,.5),PT);mete(new T.CapsuleGeometry(.06,.3,1,4).rotateX(PI/2).translate(.4,s*.11,.24),PT)}}
    else if(lod===1){mete(cl(.2,.21,.4,5,.44),CA);mete(cl(.21,0,.13,5,.84),CA);mete(new T.SphereGeometry(.15,6,3).rotateX(PI/2).translate(.02,0,1.15),PL);mete(new T.SphereGeometry(.17,5,2,0,2*PI,0,1.6).rotateX(PI/2).translate(-.02,0,1.17),PE);for(const s of[-1,1])mete(cl(.05,.06,.46,3,.46,0,s*.23),z=>z>.7?CA:PL,s)}
    else{mete(cl(.2,.23,.42,4,.44),CA);mete(cl(.23,0,.14,4,.86),CA);mete(new T.OctahedronGeometry(.17).translate(.02,0,1.15),PL);mete(cl(.2,0,.15,4,1.2),PE)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));g.setAttribute('parte',new T.Float32BufferAttribute(pa,3));g.setAttribute('brazo',new T.Float32BufferAttribute(br,1));return g};
  const mGente=ani?new T.MeshToonMaterial({gradientMap:GRAD}):new T.MeshLambertMaterial();
  mGente.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT,uF,uK:{value:P.gente}});s.vertexShader='attribute vec3 parte,piel_,pelo_;attribute float brazo,fase_;uniform float uT,uF,uK;varying vec3 vC,vW;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;vec2 lu=instanceMatrix[3].xy;float an=atan(lu.y,lu.x),al=instanceMatrix[3].z;
    float ola=smoothstep(.9,1.,sin(uT*.8-an)),an2=step(.72,fase_),sube=clamp(uF*1.2*step(.12,fase_)+ola+an2*(.35+.25*sin(uT*5.+fase_*40.)),0.,1.);
    if(brazo!=0.){vec3 q=transformed-vec3(0.,brazo*.2,.88);float a=mix(.22,2.75+.2*sin(uT*9.+fase_*30.),sube),c=cos(a),d=sin(a)*brazo;transformed=vec3(q.x+.1*sin(sube*3.),brazo*.2+q.y*c-q.z*d,.88+q.y*d+q.z*c);}
    transformed.z+=abs(sin(uT*7.+fase_*6.28))*.26*uF+ola*.12+sin(uT*1.6+fase_*6.28)*.012;transformed.y+=sin(uT*1.1+fase_*9.)*.025*step(.5,transformed.z);
    vC=(instanceColor*parte.x+piel_*parte.y+pelo_*parte.z+vec3(.022,.03,.07)*(1.-parte.x-parte.y-parte.z))*uK*${hib||arc?'mix(1.,.45,clamp(al/9.,0.,1.))':'1.'};
    vW=${arc?'vec3(.05,1.3,1.8)*pow(max(0.,sin(an*3.+uT*1.3)),3.)+vec3(2.,.1,1.3)*pow(max(0.,sin(an*3.+uT*1.3+3.14)),3.)+vec3(1.2,.9,.3)*uF':'vec3(0.)'};`);
    s.fragmentShader='varying vec3 vC,vW;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=vC*vW;')};
  const TON=['#ff6a1f','#ffd23c','#e2263c','#fffdf6','#1f9bb0','#f78fb3','#8a5bd6'],pub=(q,lod)=>{if(!q.length)return;const g=cuerpo(lod),n=q.length,m=new T.InstancedMesh(g,mGente,n),a=new Float32Array(n*3),b=new Float32Array(n*3),f=new Float32Array(n),M=new T.Matrix4(),c=new T.Color();q.forEach((p,i)=>{const k=.92+r()*.14;m.setMatrixAt(i,M.makeRotationZ(p[3]+(r()-.5)*.35).scale(es.set(k,k,k)).setPosition(p[0],p[1],p[2]));m.setColorAt(i,c.copy(col(p[4])));c.set(PIEL[r()*4|0]).toArray(a,i*3);c.set(PELO[r()*5|0]).toArray(b,i*3);f[i]=r()});g.setAttribute('piel_',new T.InstancedBufferAttribute(a,3));g.setAttribute('pelo_',new T.InstancedBufferAttribute(b,3));g.setAttribute('fase_',new T.InstancedBufferAttribute(f,1));m.computeBoundingSphere();m.receiveShadow=false;esc.add(m)};
  const cam=y=>r()<.62?(y>0?AZUL:VERDE):TON[r()*7|0],cerca=[],medio=[],lejos=[],lados=[[],[]],fondo=[[],[],[]],alta=[[],[]],asientos=[[],[]],llenura=[.6,.78,.9][cal];
  for(let i=0;i<FI;i++)for(const[x,y,g,s,u]of puestos(df(i)+.42,.6)){if(hueco(s,u))continue;const far=s==='F'||s==='E0'||s==='E3',tun=(s==='F'||s==='E0'||s==='E3')&&Math.abs(y)>5.75&&Math.abs(y)<8.45&&i<5&&x<16.7;if(tun||s==='F'&&Math.abs(u)<3.1&&i<3)continue;
    if(far||i<5&&(s==='I'||s==='D'))asientos[far?0:1].push([x,y,zf(i),g,s==='F'?u>0?P.asA:P.asB:s==='E0'?P.asA:s==='E3'?P.asB:(i+(u>0?1:0))%3?P.asC:x>0?P.asB:P.asA]);
    if(r()>llenura*(s==='N'?.42:!far&&i>1?.72:1))continue;const p=[x,y,zf(i),g,cam(far?y:x<0?1:-1)];if(s==='F'&&i<2)cerca.push(p);else if(far)(i<6?medio:lejos).push(p);else if(s==='I'||s==='D'){if(cal===2||(i%2))(i<2?lados:fondo)[s==='I'?0:1].push(p)}else fondo[2].push(p)}
  if(cal>0)for(let i=0;i<FA;i++)for(const[x,y,g,s,u]of puestos(DA+i*HU+.42,cal===2?.9:1.2)){if(hueco(s,u))continue;if((s==='N'&&Math.abs(u)<3.9||(s==='I'||s==='D')&&Math.abs(u-1)<3.9)&&i<4||r()>(x>8?.86:.48))continue;alta[x>8?0:1].push([x,y,ZA+i*SA,g,cam(x>8?y:x<0?1:-1)])}
  pub(banca,2);pub(cerca,cal?2:1);pub(medio,1);pub(lados[0],1);pub(lados[1],1);pub(lejos,0);for(const q of fondo)pub(q,0);pub(alta[0],0);pub(alta[1],0);
  // butacas
  {const g=mergeGeometries([new T.BoxGeometry(.07,.5,.42).translate(-.24,0,.62),new T.BoxGeometry(.4,.5,.07).translate(-.03,0,.39)]);g.deleteAttribute('uv');g.setIndex([...g.index.array].filter((_,i)=>[0,4].includes(Math.floor(i/6)%6)));const m=ani?K.mat('#ffffff'):new T.MeshLambertMaterial();for(const a of asientos){const q=new T.InstancedMesh(g,m,a.length),M=new T.Matrix4();a.forEach((p,i)=>{q.setMatrixAt(i,M.makeRotationZ(p[3]).setPosition(p[0],p[1],p[2]));q.setColorAt(i,osc(col(p[4]),hib?.8:1))});q.computeBoundingSphere();esc.add(q)}}
  // banderas que ondean entre el público
  {const q=[];for(const s of[-1,1])for(const[y,i]of[[4.6,1],[5.6,4],[6.9,6],[4.4,6],[8.3,7]])q.push([XF+df(i)+.5,s*y,zf(i)+.5,0,s>0?AZUL:VERDE]);for(const[x,i]of[[-9,3],[-5,6],[-2,2],[3,5],[5.5,2],[9,6]]){q.push([x,YO+df(i)+.5,zf(i)+.5,PI/2,x<0?AZUL:VERDE]);q.push([x,-YO-df(i+2>8?8:i+2)-.5,zf(i+2>8?8:i+2)+.5,PI/2,x<0?AZUL:VERDE])}q.length=[8,14,q.length][cal];
   const te=new T.PlaneGeometry(1.25,.84,8,3).toNonIndexed(),p=te.attributes.position,c=[];for(let i=0;i<p.count;i+=3){const y=(p.getY(i)+p.getY(i+1)+p.getY(i+2))/3,w=Math.abs(y)<.14?0:1;for(let k=0;k<3;k++)c.push(w,0,0)}te.setAttribute('parte',new T.Float32BufferAttribute(c,3));te.rotateX(PI/2).rotateZ(PI/2).translate(0,.64,1.7);const pa=new T.CylinderGeometry(.022,.022,2.1,4,1,true).rotateX(PI/2).translate(0,0,1.08).toNonIndexed();pa.setAttribute('parte',new T.Float32BufferAttribute(new Array(pa.attributes.position.count).fill([0,1,0]).flat(),3));const g=mergeGeometries([te,pa]);
   const m=ani?new T.MeshToonMaterial({gradientMap:GRAD,side:T.DoubleSide}):new T.MeshLambertMaterial({side:T.DoubleSide});m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.uniforms.uF=uF;s.vertexShader='attribute vec3 parte;uniform float uT,uF;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>',`vec3 transformed=position;float fa=instanceMatrix[3].y*3.+instanceMatrix[3].x;transformed.x+=sin(uT*6.+fa-position.y*5.)*.13*position.y*(1.-parte.y);transformed.y+=(position.z)*sin(uT*(1.8+uF*3.)+fa)*.2;transformed.z-=.1*position.y;vC=(instanceColor*parte.x+vec3(.75)*parte.y+vec3(.95)*(1.-parte.x-parte.y))*${arc?'.8':hib?'.7':'1.'};`);s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC;')};
   const F=new T.InstancedMesh(g,m,q.length),M=new T.Matrix4();q.forEach((b,i)=>{F.setMatrixAt(i,M.makeRotationZ(b[3]).setPosition(b[0],b[1],b[2]));F.setColorAt(i,col(i%3===2?['#8a3cc0','#ffb52e','#1f9bb0'][i%4%3]:b[4]))});F.computeBoundingSphere();esc.add(F)}
  // destellos de cámaras en las gradas
  {const n=[20,40,70][cal],p=[],f=[];for(let i=0;i<n;i++){const k=r()*FI|0,a=puestos(df(k)+.4,.6),q=a[r()*a.length|0];p.push(q[0]+Math.cos(q[2])*.35,q[1]+Math.sin(q[2])*.35,zf(k)+1.2);f.push(r())}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('fa',new T.Float32BufferAttribute(f,1));
   const m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT,uF},vertexShader:'attribute float fa;uniform float uT,uF;varying float a;void main(){vec4 p=modelViewMatrix*vec4(position,1.);a=pow(max(0.,sin(uT*(1.3+fa*1.5)+fa*60.)),mix(60.,8.,uF));gl_Position=projectionMatrix*p;gl_PointSize=min(60.,(projectionMatrix[1][1]*420.)*(.4+a)/-p.z);}',fragmentShader:'varying float a;void main(){vec2 q=abs(gl_PointCoord-.5)*2.;float d=length(q),e=max(0.,1.-d);float k=pow(e,3.)*1.6+max(0.,1.-q.x*14.)*e*.8+max(0.,1.-q.y*14.)*e*.8;gl_FragColor=vec4(vec3(k*a),1.);}'});const o=new T.Points(g,m);o.renderOrder=6;esc.add(o)}
  // confeti: cae solo cuando hay fiesta
  const uC={value:99},nc=[0,120,240][cal];let conf=null;
  if(nc){const g=new T.InstancedBufferGeometry(),b=new T.PlaneGeometry(.13,.08),a=[],d=[];g.index=b.index;g.setAttribute('position',b.attributes.position);for(let i=0;i<nc;i++){a.push(-9+r()*24,(r()-.5)*17,7+r()*5,r());col(['#ffd23c','#ff3d7a','#19c8ff','#ffffff','#2fd98a',AZUL][r()*6|0]).toArray(d,i*3)}g.setAttribute('b',new T.InstancedBufferAttribute(new Float32Array(a),4));g.setAttribute('q',new T.InstancedBufferAttribute(new Float32Array(d),3));g.instanceCount=nc;
   conf=new T.Mesh(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uC},vertexShader:'attribute vec4 b;attribute vec3 q;uniform float uC;varying vec3 c;void main(){float t=uC*(.8+b.w*.5),z=b.z-t*2.6,g=min(t,b.z/2.6)*(4.+b.w*5.)+b.w*30.;c=q*(.75+.35*abs(sin(g)));vec3 p=position;p=vec3(p.x*cos(g),p.y*cos(g*.7)-p.x*sin(g)*.4,p.x*sin(g)+p.y*sin(g*.7));p*=1.-smoothstep(4.6,5.6,uC);p+=vec3(b.x+sin(t*2.+b.w*9.)*.4,b.y+cos(t*1.7+b.w*20.)*.4,max(z,.04));gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}',fragmentShader:'varying vec3 c;void main(){gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'}));conf.frustumCulled=false;conf.visible=false;esc.add(conf)}

  /* ── CIERRE DE LOTES ── */
  S.malla(solido,{sombra:true});G.malla(firme);B.malla(basico({vertexColors:true}),{recibe:false});D.malla(luzLed,{recibe:false});
  R.malla(suma({map:led}),{recibe:false,orden:2});if(A.gs.length)A.malla(suma({}),{recibe:false,orden:1});
  const mt=basico({map:rot,transparent:true,opacity:P.texto,depthWrite:false,vertexColors:true,toneMapped:hib});U.malla(mt,{recibe:false,orden:1});
  const mv=basico({map:tm,vertexColors:true});V.malla(mv,{recibe:false});let previa=0;
  return{tick(t,dt,info={}){const f=info.fiesta||0;uT.value=t;uF.value+=(f-uF.value)*Math.min(1,dt*6);led.offset.x=(t*.055)%1;marcador(info);if(arc)mueveHaces(t);
    if(conf){if(f>.5&&previa<=.5){uC.value=0;conf.visible=true}if(conf.visible&&(uC.value+=dt)>5.7)conf.visible=false}previa=f;
    const k=1+uF.value*.35*Math.max(0,Math.sin(t*14));mv.color.setScalar(k)}}}
