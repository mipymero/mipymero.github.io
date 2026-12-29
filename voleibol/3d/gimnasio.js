// Gimnasio de la Escuela La Ceiba: de día, con luz por los ventanales. Lo usan la historia y el entrenamiento bajo techo.
// Lo estático se junta por material para gastar pocas llamadas de dibujo. Paredes y techo solo se ven por dentro, así la cámara puede quedar fuera.
import*as T from'three';
import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';
const PI=Math.PI,X0=-15.5,X1=14.5,Y1=10.2,ALTO=8.4,GAL=3.7;     // GAL: altura del pasillo de arriba
export function crea(K,{L,W}){
  const est=K.est,ani=est==='anime',real=est==='hibrido',noche=K.noche,cal=K.cal,r=K.r,E=K.escena;
  K.cielo(noche?'#10183a':'#cfe6fb',noche?'#0b1028':'#f6efe0');K.ambiente(noche?'#aab6ff':'#fff8ec',noche?'#5a4a6a':ani?'#e4dcdc':'#c9a684',ani?1.15:real?1.5:1.25);
  const sol=K.sol(-6,9,15,noche?'#dfe6ff':ani?'#fff8ea':'#fff0d2',ani?.8:.8);{const c=sol.shadow.camera;c.left=c.bottom=-15;c.right=c.top=15;c.updateProjectionMatrix()}
  const col=c=>{const q=new T.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,Math.min(1,h.s*K.E.sat),h.l)};
  const lote=()=>{const gs=[],o={
    mete(g,c,m,uv){if(!uv)g.deleteAttribute('uv');if(m)g.applyMatrix4(m);const q=col(c),n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)q.toArray(a,i*3);g.setAttribute('color',new T.BufferAttribute(a,3));gs.push(g.index?g.toNonIndexed():g);return o},
    caja(w,d,h,c,x,y,z,rz=0,rx=0){return o.mete(new T.BoxGeometry(w,d,h),c,new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,0,rz,'ZYX')).setPosition(x,y,z+h/2))},
    tubo(a,b,e,c,n=7){const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A);return o.mete(new T.CylinderGeometry(e,e,D.length(),n,1),c,new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.normalize())).setPosition(A.add(B).multiplyScalar(.5)))},
    // rectángulo parado: base centrada en (x,y,z); g: 0 mira a −y, PI a +y, −PI/2 a −x, PI/2 a +x
    muro(w,h,c,x,y,z,g,uv){return o.mete(new T.PlaneGeometry(w,h).translate(0,h/2,0),c,new T.Matrix4().makeRotationFromEuler(new T.Euler(PI/2,0,g,'ZYX')).setPosition(x,y,z),uv)},
    malla(mat,q={}){if(!gs.length)return null;return K.pon(mergeGeometries(gs),mat,0,0,0,q)}};return o};
  const fijo=K.mat('#ffffff',{vc:true,rough:.75}),S=lote(),G=lote(),B=lote();        // S: muebles (dan sombra) · G: paredes y galería · B: ventanas y luces, que brillan solas

  /* ── PISO de tablas ── */
  const tabla=K.tela(512,512,(g,w,h)=>{const n=16,a=h/n;for(let f=0;f<n;f++){let x=-r()*200;while(x<w){const l=120+r()*150,v=222+r()*33|0;g.fillStyle=`rgb(${v},${v-3},${v-8})`;for(const d of[0,-w])g.fillRect(x+d,f*a,l,a);g.fillStyle='rgba(80,45,15,.22)';for(const d of[0,-w])g.fillRect(x+d,f*a,1.5,a);x+=l}g.fillStyle='rgba(80,45,15,.2)';g.fillRect(0,f*a,w,1.4)}},[1,1]);
  const losa=(x0,x1,y0,y1,c,z)=>{const g=new T.PlaneGeometry(x1-x0,y1-y0).translate((x0+x1)/2,(y0+y1)/2,z),p=g.attributes.position,u=g.attributes.uv;for(let i=0;i<4;i++)u.setXY(i,p.getX(i)/4,p.getY(i)/4);return[g,c]};
  {const l=lote();for(const q of[losa(-26,X1,-Y1,Y1,ani?'#e3bb88':'#dca468',0),losa(-L,L,-W,W,ani?'#eebb83':'#dc924e',.004),losa(-3,3,-W,W,ani?'#e5a868':'#cb7a38',.006)])l.mete(q[0],q[1],0,1);l.malla(K.mat('#ffffff',{vc:true,map:tabla,rough:.42}))}
  {const l=lote(),R=(x0,x1,y0,y1,c,z=.012)=>l.mete(new T.PlaneGeometry(x1-x0,y1-y0).translate((x0+x1)/2,(y0+y1)/2,z),c),e=.028,aro=(x,y,q,a0,a1,c)=>l.mete(new T.RingGeometry(q-.04,q+.04,40,1,a0,a1-a0).translate(x,y,.009),c);
   // las otras canchas del gimnasio: básquet en azul y la de recreo en verde
   for(const y of[-7.2,7.2])R(-13.4,12.6,y-.04,y+.04,'#3a6fb8',.009);for(const x of[-13.4,12.6])R(x-.04,x+.04,-7.2,7.2,'#3a6fb8',.009);aro(-.4,0,1.8,0,PI*2,'#3a6fb8');aro(-13.4,0,5.6,-PI/2,PI/2,'#3a6fb8');aro(12.6,0,5.6,PI/2,PI*1.5,'#3a6fb8');
   for(const y of[-8.6,8.6])R(-14.4,13.4,y-.03,y+.03,'#3c9a6a',.008);
   const b='#ffffff';for(const y of[-W,W])R(-L-e,L+e,y-e,y+e,b);for(const x of[-L,-3,0,3,L])R(x-e,x+e,-W+e,W-e,b,.0125);l.malla(K.mat('#ffffff',{vc:true,rough:.5}))}

  /* ── PAREDES ── zócalo de madera, franja azul y pared clara */
  const CR=ani?'#f2ecdf':'#f3e6cd',ZO='#b97a45',AZ='#2b62c4';
  const pared=(w,x,y,g)=>{const nx=Math.sin(g)*.012,ny=-Math.cos(g)*.012;G.muro(w,ALTO,CR,x,y,0,g);G.muro(w,1.9,ZO,x+nx,y+ny,0,g);G.muro(w,.16,AZ,x+nx*2,y+ny*2,1.9,g);const n=Math.round(w/.75),rx=Math.cos(g),ry=Math.sin(g);for(let i=1;i<n;i++){const u=(i/n-.5)*w;G.muro(.03,1.9,'#96592c',x+nx*2+rx*u,y+ny*2+ry*u,0,g)}};
  pared(X1-X0,(X0+X1)/2,Y1,0);pared(X1-X0,(X0+X1)/2,-Y1,PI);pared(Y1*2,X0,0,PI/2);pared(Y1*2,X1,0,-PI/2);

  /* ── VENTANALES a los dos lados, arriba de la galería ── */
  const vent=K.tela(256,256,(g,w,h)=>{const d=g.createLinearGradient(0,0,0,h);if(noche){d.addColorStop(0,'#131b45');d.addColorStop(1,'#33407a')}else{d.addColorStop(0,'#a9d8ff');d.addColorStop(.6,'#e2f4ff');d.addColorStop(1,'#fffbe8')}g.fillStyle=d;g.fillRect(0,0,w,h);
    if(!noche){g.fillStyle='rgba(255,255,255,.85)';for(const[x,y,q]of[[60,90,26],[92,80,34],[128,94,24],[200,150,22],[226,142,28]]){g.beginPath();g.arc(x,y,q,0,7);g.fill()}g.fillStyle='#8cc98a';for(let i=0;i<9;i++){g.beginPath();g.arc(i*34,h+6,30+(i*37%17),0,7);g.fill()}}
    g.fillStyle='#fbfaf5';for(const x of[0,82,164,246])g.fillRect(x,0,10,h);for(const y of[0,82,164,246])g.fillRect(0,y,w,10)});
  const V=lote(),VX=[-12.6,-9,-5.4,-1.8,1.8,5.4,9,12.2];for(const s of[-1,1])for(const x of VX){V.muro(2.7,2.5,'#ffffff',x,s*(Y1-.03),4.95,s>0?0:PI,1);S.caja(2.95,.16,.1,'#ffffff',x,s*(Y1-.08),4.84);S.caja(2.95,.1,.1,'#ffffff',x,s*(Y1-.05),7.46)}
  V.malla(new T.MeshBasicMaterial({map:vent,vertexColors:true,toneMapped:false}),{recibe:false});
  // manchas de sol en el piso y haces de luz
  if(!noche){const mk=(ps,op,c)=>{const g=new T.BufferGeometry(),q=[],cs=[];for(const[a,b,c_,d,k0,k1]of ps){q.push(...a,...b,...c_,...a,...c_,...d);cs.push(...[k0,k0,k1,k0,k1,k1].flatMap(v=>[v,v,v]))}g.setAttribute('position',new T.Float32BufferAttribute(q,3));g.setAttribute('color',new T.Float32BufferAttribute(cs,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({color:c,vertexColors:true,transparent:true,opacity:op,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,toneMapped:false}));m.frustumCulled=false;E.add(m);return m};
    const man=[],haz=[];VX.forEach((x,i)=>{for(const[a,b]of[[-1.25,-.45],[-.38,.38],[.45,1.25]])man.push([[x+a+1.6,5.6,.02],[x+b+1.6,5.6,.02],[x+b+2.7,2.2,.02],[x+a+2.7,2.2,.02],1,.7]);if(i%2===0||cal>1)haz.push([[x-1.3,Y1-.1,7.4],[x+1.3,Y1-.1,7.4],[x+4,2.4,.1],[x+1.4,2.4,.1],1,0])});
    mk(man,ani?.13:.15,'#ffdf9a');mk(haz,ani?.1:.07,'#fff0c8')}

  /* ── GALERÍA con baranda y telas ── */
  for(const s of[-1,1]){const y=s*(Y1-.62);G.caja(X1-X0-.4,1.2,.16,'#e9dcc2',-.5,y,GAL-.16);G.caja(X1-X0-.4,.05,.24,AZ,-.5,s*(Y1-1.23),GAL-.2);S.tubo([X0+.3,s*(Y1-1.2),GAL+.98],[X1-.3,s*(Y1-1.2),GAL+.98],.035,'#f7f7f2');S.tubo([X0+.3,s*(Y1-1.2),GAL+.52],[X1-.3,s*(Y1-1.2),GAL+.52],.02,'#f7f7f2');
    for(let x=X0+.6;x<X1;x+=1.2)S.tubo([x,s*(Y1-1.2),GAL],[x,s*(Y1-1.2),GAL+.98],.02,'#f7f7f2',5);for(let x=-14;x<X1;x+=4)G.caja(.12,1.1,.34,'#d8c7a6',x,y,GAL-.48)}
  const letra=(g,t,x,y,s,c,a,bor)=>{g.font=`400 ${s}px 'Dela Gothic One',Impact,sans-serif`;const m=g.measureText(t).width;g.save();g.translate(x,y);g.scale(Math.min(1,a/m),1);g.textAlign='center';g.textBaseline='middle';if(bor){g.lineWidth=s*.14;g.lineJoin='round';g.strokeStyle=bor;g.strokeText(t,0,0)}g.fillStyle=c;g.fillText(t,0,0);g.restore()};
  const arbol=(g,x,y,s,c)=>{g.fillStyle=c;for(const[a,b,q]of[[0,-.5,.42],[-.42,-.3,.32],[.42,-.3,.32],[-.2,-.68,.28],[.22,-.68,.28]]){g.beginPath();g.arc(x+a*s,y+b*s,q*s,0,7);g.fill()}g.beginPath();g.moveTo(x-.1*s,y-.2*s);g.lineTo(x+.1*s,y-.2*s);g.quadraticCurveTo(x+.12*s,y+.42*s,x+.38*s,y+.62*s);g.lineTo(x-.38*s,y+.62*s);g.quadraticCurveTo(x-.12*s,y+.42*s,x-.1*s,y-.2*s);g.fill()};
  const rot=K.tela(1024,1024,(g,w,h)=>{       // todos los letreros en un lienzo
    g.fillStyle='#1d49b8';g.fillRect(0,0,1024,200);g.fillStyle='#ffd23c';g.fillRect(0,0,1024,12);g.fillRect(0,188,1024,12);letra(g,'ESCUELA LA CEIBA',560,104,108,'#ffffff',800);arbol(g,90,118,82,'#ffd23c');
    g.fillStyle='#ff6a1f';g.fillRect(0,210,1024,180);letra(g,'¡VAMOS CEIBAS!',512,304,120,'#ffffff',960,'#7a2408');
    g.fillStyle='#fffdf6';g.fillRect(0,400,1024,180);letra(g,'QUE NO TOQUE EL PISO',512,494,104,'#1d49b8',970);
    g.fillStyle='#1b1f33';g.fillRect(0,590,300,300);g.fillStyle='#fdfdf8';g.beginPath();g.arc(150,740,132,0,7);g.fill();g.strokeStyle='#1b1f33';g.lineWidth=9;for(let i=0;i<12;i++){const a=i*PI/6;g.beginPath();g.moveTo(150+Math.cos(a)*108,740+Math.sin(a)*108);g.lineTo(150+Math.cos(a)*122,740+Math.sin(a)*122);g.stroke()}g.lineWidth=13;g.beginPath();g.moveTo(150,740);g.lineTo(108,690);g.moveTo(150,740);g.lineTo(186,648);g.stroke();
    g.fillStyle='#fffdf6';g.fillRect(310,590,330,250);g.strokeStyle='#d6303a';g.lineWidth=14;g.strokeRect(317,597,316,236);g.strokeRect(405,690,140,104);
    g.fillStyle='#2b62c4';g.fillRect(650,590,180,400);g.fillStyle='#cfe9ff';g.beginPath();g.arc(740,690,46,0,7);g.fill();g.fillStyle='#e8edf5';g.fillRect(664,800,22,90);g.fillStyle='#1f4a9a';g.fillRect(650,590,8,400);g.fillRect(822,590,8,400)},[1,1]);
  const U=lote(),let_=(u0,v0,u1,v1,w,h,x,y,z,g)=>{const p=new T.PlaneGeometry(w,h).translate(0,h/2,0),a=p.attributes.uv;for(let i=0;i<4;i++)a.setXY(i,(u0+(u1-u0)*a.getX(i))/1024,1-(v0+(v1-v0)*(1-a.getY(i)))/1024);U.mete(p,'#ffffff',new T.Matrix4().makeRotationFromEuler(new T.Euler(PI/2,0,g,'ZYX')).setPosition(x,y,z),1)};
  for(const s of[-1,1]){const y=s*(Y1-1.27),g=s>0?0:PI;let_(0,210,1024,390,5.4,.95,-6.2*s-.5,y,GAL-.02,g);let_(0,400,1024,580,5.4,.95,5.4*s-.5,y,GAL-.02,g)}

  /* ── ESCENARIO al fondo, con su telón ── */
  const x=X1-.05;G.muro(10.4,5,'#8a5527',x,0,0,-PI/2);S.caja(1.6,10.4,1,'#a5672f',X1-.7,0,0);S.caja(1.66,10.6,.09,'#e0a765',X1-.7,0,1);
  const telon=K.tela(512,256,(g,w,h)=>{for(let i=0;i<w;i++){const v=.5+.5*Math.sin(i*.19)+.18*Math.sin(i*.47);g.fillStyle=`rgb(${120+v*92|0},${14+v*24|0},${30+v*26|0})`;g.fillRect(i,0,1,h)}const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,'rgba(40,0,20,.45)');d.addColorStop(.3,'rgba(40,0,20,0)');g.fillStyle=d;g.fillRect(0,0,w,h);g.fillStyle='#e0b23a';g.fillRect(0,h-12,w,7)});
  const TE=lote();TE.muro(9.6,3.5,'#ffffff',X1-.5,0,1.09,-PI/2,1);TE.malla(K.mat('#ffffff',{vc:true,map:telon,rough:.95}));
  S.caja(.5,.4,3.9,'#efe0c4',X1-.35,-5,1);S.caja(.5,.4,3.9,'#efe0c4',X1-.35,5,1);S.caja(.6,10.4,.5,'#efe0c4',X1-.35,0,4.5);S.caja(.62,10.4,.07,'#e0b23a',X1-.36,0,4.44);let_(0,0,1024,200,7.8,1.5,X1-.7,0,5.25,-PI/2);
  let_(0,590,300,890,.95,.95,X1-.06,7.2,5,-PI/2);for(let i=0;i<3;i++)S.caja(.36,1.5,.34*(3-i),'#c98b4f',X1-1.75+0-.36*i+.36,-4,0);

  /* ── TABLEROS de básquet, uno a cada lado de la puerta ── */
  for(const s of[-1,1]){const yy=s*(Y1-1.45);let_(310,590,640,840,1.7,1.15,-11.5,yy,2.75,s>0?0:PI);S.caja(1.76,.06,1.2,'#d9dde6',-11.5,yy+s*.05,2.72);S.mete(new T.TorusGeometry(.23,.02,6,18),'#ff5a1f',new T.Matrix4().makeTranslation(-11.5,yy-s*.3,3.02));for(const d of[-.5,.5])S.tubo([-11.5+d,yy+s*.06,3.3],[-11.5+d,s*Y1,3.3],.03,'#8b93a0',5)}

  /* ── PUERTAS: la de la derecha está abierta y entra luz ── */
  for(const y of[-.95,.95])let_(650,590,830,990,1.75,2.7,-9.5+y,Y1-.05,0,0);S.caja(3.9,.16,.16,'#e8edf5',-9.5,Y1-.06,2.7);
  B.muro(3,2.8,noche?'#2a356e':'#fff6d8',-5.5,-(Y1-.03),0,PI);for(const s of[-1,1]){S.caja(.16,.2,2.9,'#e8edf5',-5.5+s*1.58,-(Y1-.08),0);S.caja(.08,1.45,2.7,AZ,-5.5+s*1.62,-(Y1-.85),0,s*-.22)}S.caja(3.4,.2,.18,'#e8edf5',-5.5,-(Y1-.08),2.8);

  /* ── COSAS del gimnasio ── */
  for(const s of[-1,1])for(const x_ of[2.4,4.6,6.8]){const y=s*(Y1-.14);for(const d of[-.9,.9])S.caja(.07,.14,2.7,'#c98b4f',x_+d,y,.1);for(let i=0;i<11;i++)S.tubo([x_-.88,y-s*.06,.3+i*.23],[x_+.88,y-s*.06,.3+i*.23],.02,'#e6b678',5)}   // espalderas
  const banca=(a,b,l,g=0)=>{S.caja(l,.36,.07,'#d89a58',a,b,.42,g);for(const d of[-.42,.42])S.caja(.08,.32,.42,'#8b93a0',a+Math.cos(g)*l*d,b+Math.sin(g)*l*d,0,g)};for(const s of[-1,1])for(const a of[-6.6,-3.7,3.7,6.6])if(!(s<0&&a===-6.6))banca(a,s*8.75,2.5);
  // colchonetas, potro y cajón de saltos
  for(let i=0;i<4;i++)S.caja(2.3,1.3,.17,i%2?'#2f7de0':'#e8484a',11.6+(i%2)*.05,8.9,i*.175,.04*i);S.caja(1.5,.5,.42,'#9a5b2c',11.7,-8.4,.78);for(const[a,b]of[[-.6,-.2],[.6,-.2],[-.6,.2],[.6,.2]])S.tubo([11.7+a*1.15,-8.4+b*1.4,0],[11.7+a,-8.4+b,.8],.04,'#8b93a0');for(let i=0;i<4;i++)S.caja(1.3-.1*i,.75-.06*i,.27,i===3?'#c0392b':'#e2b071',8.9,-9.1,i*.28);
  // carritos de pelotas
  const ama=lote(),carro=(a,b)=>{for(const u of[-.55,.55])for(const v of[-.35,.35])S.tubo([a+u,b+v,.08],[a+u,b+v,.95],.025,'#3a4152',6);for(const z of[.35,.95])for(const[p,q]of[[[-.55,-.35],[.55,-.35]],[[.55,-.35],[.55,.35]],[[.55,.35],[-.55,.35]],[[-.55,.35],[-.55,-.35]]])S.tubo([a+p[0],b+p[1],z],[a+q[0],b+q[1],z],.022,'#3a4152',6);
    for(let i=0;i<17;i++){const c=i<6?0:i<12?1:2,j=c<2?i%6:i-12,u=c<2?(j%3-1)*.35:(j%3-1)*.3,v=c<2?((j/3|0)-.5)*.34:(j/3|0)*.26-.13;S.mete(new T.SphereGeometry(.165,12,9),['#ffd23c','#3a72e0','#fffdf6'][(i*2+c)%3],new T.Matrix4().makeTranslation(a+u,b+v,.52+c*.29))}};
  carro(-10.6,-8.6);carro(9.4,8.4);for(const[a,b]of[[-12.2,7.6],[-8.2,-8.1],[7.7,7.9]])S.mete(new T.SphereGeometry(.165,14,10),'#ffd23c',new T.Matrix4().makeTranslation(a,b,.165));
  // mochilas y botellas en las bancas
  for(const[a,b,c]of[[-4.3,8.75,'#e2483d'],[3.2,8.75,'#2fa36a'],[6.9,-8.75,'#7a4fd0'],[-3.4,-8.75,'#ffb52e']]){S.caja(.36,.26,.42,c,a,b,.49);S.caja(.24,.06,.2,'#ffffff',a,b-Math.sign(b)*.15,.55);S.tubo([a+.45,b,.49],[a+.45,b,.72],.04,'#bfe6ff')}
  // mesa con el marcador de hojitas
  S.caja(1.4,.5,.05,'#e6b678',0,6.6,.74);for(const d of[-.6,.6])S.caja(.06,.4,.74,'#8b93a0',d,6.6,0);

  /* ── MARCADOR electrónico, junto al escenario ── */
  const lz=document.createElement('canvas');lz.width=512;lz.height=256;const mg=lz.getContext('2d'),tm=new T.CanvasTexture(lz);tm.colorSpace=T.SRGBColorSpace;let cl='';
  S.caja(.16,3.1,1.65,'#161a2b',X1-.12,-7.6,3.3);{const m=new T.Mesh(new T.PlaneGeometry(2.9,1.45),new T.MeshBasicMaterial({map:tm,toneMapped:false}));m.rotation.set(PI/2,-PI/2,0,'ZYX');m.quaternion.setFromEuler(new T.Euler(PI/2,0,-PI/2,'ZYX'));m.position.set(X1-.21,-7.6,4.12);E.add(m)}
  const marca=i=>{const p=i.pts||[0,0],N=i.nom||['',''],k=p+N;if(k===cl)return;cl=k;const g=mg;g.fillStyle='#0b0f1e';g.fillRect(0,0,512,256);[0,1].forEach(j=>{const x=128+j*256;letra(g,String(N[j]).toUpperCase(),x,40,40,'#fff',220);letra(g,String(p[j]),x,155,150,j?'#ff8a3c':'#5fb2ff',210)});g.fillStyle='#ffd23c';g.fillRect(252,90,8,20);g.fillRect(252,150,8,20);tm.needsUpdate=true};

  /* ── TECHO: cerchas y lámparas. Va en grupo aparte porque se esconde cuando la cámara está por encima ── */
  const techo=new T.Group();E.add(techo);{const c=lote();c.mete(new T.PlaneGeometry(X1-X0,Y1*2).rotateX(PI).translate((X0+X1)/2,0,ALTO),'#e7d8bb');for(let a=X0+2;a<X1;a+=3.6){c.caja(.16,Y1*2,.16,'#d2573a',a,0,ALTO-.2);c.caja(.12,Y1*2,.12,'#d2573a',a,0,ALTO-1.05);for(let i=-7;i<7;i++){const y=i*1.4+.7;c.tubo([a,y-.7,ALTO-(i%2?1:.15)],[a,y+.7,ALTO-(i%2?.15:1)],.04,'#d2573a',5)}}
    const m=c.malla(fijo,{en:techo,recibe:false});const l=lote();for(let a=X0+3.8;a<X1;a+=3.6)for(const y of[-5.6,0,5.6]){l.mete(new T.CircleGeometry(.42,18).rotateX(PI),'#fffbe6',new T.Matrix4().makeTranslation(a,y,ALTO-1.32))}l.malla(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),{en:techo,recibe:false});const h=lote();for(let a=X0+3.8;a<X1;a+=3.6)for(const y of[-5.6,0,5.6])h.mete(new T.ConeGeometry(.5,.45,18,1,true).rotateX(PI/2),'#f1f3f8',new T.Matrix4().makeTranslation(a,y,ALTO-1.1));h.malla(fijo,{en:techo,recibe:false})}
  S.malla(fijo,{sombra:true});G.malla(fijo);B.malla(new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),{recibe:false});U.malla(K.mat('#ffffff',{vc:true,map:rot,rough:.9,lados:true}));

  /* ── COMPAÑEROS mirando desde la galería y las bancas ── */
  const pu=[];for(const s of[-1,1]){for(let a=-12.5;a<13;a+=[1.7,1.15,.85][cal])if(r()<.72)pu.push([a+r()*.4,s*(Y1-.85),GAL+.28,s>0?-PI/2:PI/2]);for(const a of[-6.9,-3.9,3.9,6.3,7])if(!(s<0&&a<-6)&&r()<.75)pu.push([a,s*8.8,.3,s>0?-PI/2:PI/2])}
  const pb=K.publico(pu,['#ffffff','#ffffff','#1f5fd0','#ff8a3c','#ffd23c','#e9eef8']);
  return{techo,tick(t,dt,i){pb.tick(t,i.fiesta||0);marca(i)}}}
