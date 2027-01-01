/* Remate en 3D. El juego sigue siendo el mismo (reglas, física, controles y en línea): aquí solo se dibuja.
   juego.js llama a estas funciones en cada cuadro con sus propias posiciones; las guías y los letreros van encima, en el canvas de siempre. */
import*as T from'three';
import{Kit,ESTILOS}from'./comun.js';import{Jugador3D,tela}from'./personajes.js';export{listo}from'./modelo.js';
import{crea as playa}from'./playa.js';import{crea as urbana}from'./urbana.js';import{crea as estadio}from'./estadio.js';import{crea as gimnasio}from'./gimnasio.js';import{revela,olvida}from'./foto.js';
const TINTA=1.35;      // grueso del contorno negro, en píxeles de la pantalla
const ESC={playa,tres:urbana,patio:gimnasio,gim:gimnasio,seis:estadio},NET=2.43,NB=1.43,GU='remate3d';let Zr=1;      // Zr: la red se dibuja a la escala de los jugadores (ZV en juego.js)
export{ESTILOS};
export function arranca(){
  let r;try{r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'})}catch{return null}
  let cfg={est:'hibrido',cal:2,auto:true};try{Object.assign(cfg,JSON.parse(localStorage.getItem(GU)||'{}'))}catch{}cfg.est='hibrido';      // el único estilo; lo que hubiera guardado de antes no cuenta
  // si la vez anterior la página murió con el 3D andando, baja un escalón; si ya estaba en el más bajo, se queda en 2D
  const VI='remate3d-vivo',marca=v=>{try{v?localStorage.setItem(VI,'1'):localStorage.removeItem(VI)}catch{}};
  try{if(localStorage.getItem(VI)){if(cfg.cal>0)cfg.cal--;else cfg.off=true;localStorage.setItem(GU,JSON.stringify(cfg))}}catch{}
  marca(!cfg.off);document.addEventListener('visibilitychange',()=>marca(!cfg.off&&!document.hidden));addEventListener('pagehide',()=>marca(false));
  const cv=r.domElement;cv.style.cssText='position:fixed;inset:0;width:100%;height:100%;z-index:-1';document.body.prepend(cv);if(cfg.off)cv.style.display='none';
  
  r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;const cam=new T.Camera();cam.matrixAutoUpdate=false;
  let esc=null,K=null,mundo=null,clave='',js=new Map(),pel=null,net=null,aros=[],nA=0,hue=null,roto=false,fps=60,lento=0,tU=0,nC=0,tC=0,w=0,h=0,dpr=0,fiesta=0,libre=null,puntos=[],ant=null,tope=false;
  cv.addEventListener('webglcontextlost',e=>{e.preventDefault();roto=true;cv.style.display='none'});
  const guarda=()=>{try{localStorage.setItem(GU,JSON.stringify(cfg))}catch{}};
  function limpia(){olvida();js.forEach(q=>q.quita());js.clear();if(esc)esc.traverse(o=>{o.geometry&&!o.isSkinnedMesh&&o.geometry.dispose();const m=o.material;m&&[].concat(m).forEach(q=>{for(const k in q)q[k]&&q[k].isTexture&&k!=='gradientMap'&&q[k].dispose();q.dispose()});o.isLight&&o.shadow&&o.shadow.map&&o.shadow.map.dispose()});if(esc&&esc.background&&esc.background.isTexture)esc.background.dispose()}
  function monta(S,L,W,fo){
    limpia();const est=cfg.est;esc=new T.Scene();K=new Kit(esc,est,fo?2:cfg.cal,!fo&&cfg.noche);const E=K.E;r.toneMapping=E.tono;r.toneMappingExposure=E.exp;aros=[];puntos=[];
    mundo=ESC[S.gim?'gim':S.fmt](K,{L,W});
    // pelota de paneles
    const tx=K.tela(512,256,(g,w,h)=>{g.fillStyle='#ffd23c';g.fillRect(0,0,w,h);const co=['#1d49b8','#fffdf6'];for(let i=0;i<6;i++){g.fillStyle=co[i%2];g.beginPath();const x=i*w/6;g.moveTo(x,0);g.bezierCurveTo(x+60,h*.3,x-40,h*.6,x+30,h);g.lineTo(x+72,h);g.bezierCurveTo(x+4,h*.6,x+100,h*.3,x+42,0);g.fill()}g.strokeStyle='#12203f66';g.lineWidth=3;for(let i=0;i<6;i++)for(const d of[0,42]){const x=i*w/6+d;g.beginPath();g.moveTo(x,0);g.bezierCurveTo(x+(d?58:60),h*.3,x-(d?38:40),h*.6,x+30,h);g.stroke()}});
    pel=new T.Mesh(new T.SphereGeometry(.17,28,20),tela(K.est,E,{map:tx}));pel.castShadow=true;esc.add(pel);pel.add(pel.userData.li=new T.Mesh(pel.geometry,new T.MeshBasicMaterial({color:'#17111a',side:T.BackSide,toneMapped:false})));pel.userData.q=new T.Quaternion();
    // net, postes y varillas
    const Z=Zr=fo?1:S.n<6?1.3:1.2,NET=2.43*Z,NB=1.43*Z,ar=S.arena,PO=W+.75,M=W+.25,mt=K.tela(128,64,(g,w,h)=>{g.clearRect(0,0,w,h);g.strokeStyle='#1a1420';g.lineWidth=5;g.strokeRect(0,0,w/2,h);g.strokeRect(w/2,0,w/2,h)},[M*5,10]);
    const ng=new T.PlaneGeometry(2*M,NET-NB,28,7);ng.rotateX(Math.PI/2);ng.rotateZ(Math.PI/2);net=new T.Mesh(ng,new T.MeshBasicMaterial({map:mt,transparent:true,opacity:.75,side:T.DoubleSide,depthWrite:false}));net.position.z=(NET+NB)/2;net.frustumCulled=false;esc.add(net);net.userData.b=ng.attributes.position.array.slice();
    const ci=ar?'#ffd23c':'#ffffff',bg=new T.BoxGeometry(.03,2*M,.075,1,28,1);net.userData.c=[NET-.035,NB+.03].map(z=>{const m=new T.Mesh(bg.clone(),K.mat(ci,{}));m.position.z=z;m.castShadow=true;m.frustumCulled=false;esc.add(m);m.userData.b=m.geometry.attributes.position.array.slice();return m});
    // el contorno negro de la cinta, los postes y las varillas
    const ne=new T.MeshBasicMaterial({color:'#17111a',side:T.BackSide,toneMapped:false}),bn=new T.BoxGeometry(.075,2*M+.05,.12,1,28,1);for(const z of[NET-.035,NB+.03]){const m=new T.Mesh(bn.clone(),ne);m.position.z=z;m.frustumCulled=false;esc.add(m);m.userData.b=m.geometry.attributes.position.array.slice();net.userData.c.push(m)}
    for(const y of[-PO,PO])for(const[a,b,h]of[[.078,.073,2.55*Z+.025],[.153,.153,1.75*Z+.023],[.345,.305,.112]])K.cil(a,b,h,ne,0,y,-.001,{recibe:false});
    for(const y of[-PO,PO]){K.cil(.055,.05,2.55*Z,'#e8efe9',0,y,0,{sombra:true});K.cil(.13,.13,1.75*Z,ar?'#1f9bb0':'#ff6a1f',0,y,0,{sombra:true});K.cil(.32,.28,.09,'#2a2430',0,y,0);for(const z of[NB+.04,NET-.04])K.caja(.02,.52,.02,'#e8efe9',0,y-Math.sign(y)*.26,z)}
    for(const y of[-W,W])for(let i=0;i<9;i++)K.cil(.017,.017,.2*Z,i%2?'#ffffff':'#e2263c',0,y,NB+i*.2*Z,{n:6});
    // huellas en la arena
    if(ar){const n=[60,120,220][cfg.cal],g=new T.CircleGeometry(.13,10);g.scale(1.5,.75,1);hue=new T.InstancedMesh(g,new T.MeshBasicMaterial({color:'#8a5c2a',transparent:true,opacity:.2,depthWrite:false}),n);hue.userData={i:0,n};hue.frustumCulled=false;for(let i=0;i<n;i++)hue.setMatrixAt(i,new T.Matrix4().makeTranslation(0,0,-9));hue.renderOrder=1;esc.add(hue)}else hue=null}
  const M1=new T.Matrix4(),Q=new T.Quaternion(),V=new T.Vector3();
  /* Viñeta de cerca de un jugador: se dibuja una sola vez, sola con su fondo, y se copia a un canvas normal. */
  let foto=null;const m0=new T.Matrix4(),p0=new T.Matrix4();
  function retrata({p,fondo,lado,J,k,ge,listo}){
    const q=js.get(p);if(!q)return;q.linea(true);m0.copy(cam.matrixWorld);p0.copy(cam.projectionMatrix);
    const A=fondo.width/fondo.height,H=Math.min(h,Math.round(w/A)),X=p.x,Y=p.y,z=J.c[2]*k+.27*k,C=[X+2.1,Y+lado*.62,z-.16],l=Math.hypot(2.1,.62,.1),f=[-2.1/l,-lado*.62/l,.1/l],rl=Math.hypot(f[1],f[0]),d=[f[1]/rl,-f[0]/rl,0],u=[d[1]*f[2],-d[0]*f[2],d[0]*f[1]-d[1]*f[0]];
    const F=.56*H*l/(.4*k),cx=w*(lado>0?.7:.3),cy=H*.47,n=.3,g=40;
    const vis=esc.children.map(o=>[o,o.visible]),fo=esc.background,ni=esc.fog,luz=[];for(const o of esc.children){if(!o.isLight&&o!==q.g)o.visible=false;if(o.isDirectionalLight){luz.push([o,o.position.clone(),o.target.position.clone()]);if(luz.length===1){o.position.set(X+3,Y-lado*2.4,z+2.6);o.target.position.set(X,Y,z);o.target.updateMatrixWorld()}}}
    const deja=q.posa(J,X,Y,lado*.12,k,C[0],C[1],C[2],ge),tx=new T.CanvasTexture(fondo);tx.colorSpace=T.SRGBColorSpace;esc.background=tx;esc.fog=null;
    const m=cam.matrixWorld;m.set(d[0],u[0],-f[0],C[0],d[1],u[1],-f[1],C[1],d[2],u[2],-f[2],C[2],0,0,0,1);cam.matrix.copy(m);cam.matrixWorldInverse.copy(m).invert();cam.projectionMatrix.set(2*F/w,0,1-2*cx/w,0,0,2*F/H,2*cy/H-1,0,0,0,-(g+n)/(g-n),-2*g*n/(g-n),0,0,-1,0);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    const au=r.shadowMap.autoUpdate;r.shadowMap.autoUpdate=false;r.setViewport(0,0,w,H);r.setScissor(0,0,w,H);r.setScissorTest(true);
    try{r.render(esc,cam);const o=document.createElement('canvas'),e=Math.min(1,900/(w*dpr));o.width=w*dpr*e;o.height=H*dpr*e;o.getContext('2d').drawImage(cv,0,cv.height-H*dpr,w*dpr,H*dpr,0,0,o.width,o.height);listo(o)}
    finally{r.setScissorTest(false);r.setViewport(0,0,w,h);r.shadowMap.autoUpdate=au;deja();tx.dispose();esc.background=fo;esc.fog=ni;vis.forEach(([o,v])=>o.visible=v);luz.forEach(([o,a,b])=>{o.position.copy(a);o.target.position.copy(b);o.target.updateMatrixWorld()})}}
  const R={cfg,retrato(o){foto=o},
    get vivo(){return!roto&&!cfg.off},
    get info(){return{fps:Math.round(fps),llamadas:r.info.render.calls,triangulos:r.info.render.triangles,dpr}},
    pon(k,v){cfg.off=k==='off';cv.style.display=cfg.off||roto?'none':'block';marca(!cfg.off);if(k!=='off')cfg[k]=v;if(k==='cal')cfg.auto=false;guarda();clave=''},
    camaraLibre(c){libre=c},
    cuerpos:js,
    empieza(S,L,W){const k=[S.gim?'gim':S.fmt,cfg.est,cfg.cal,cfg.noche?1:0,S.fmt].join();if(k!==clave){clave=k;monta(S,L,W)}nA=0},
    jugador(p,e,J,x,y,z,k,b,dt,vel){let q=js.get(p);if(q&&q.apv!==(p.apv||'')){q.quita();q=null}if(!q){q=new Jugador3D(K,p,e,ESC[clave.split(',')[0]]===playa);q.apv=p.apv||'';js.set(p,q)}q.visto=true;q.gesto(p.ge!==undefined?p.ge:p.pose==='pega'?1:p.pose==='plancha'||p.pose==='carga'||p.pose==='bloquea'?6:p.pose==='festeja'||p.pose==='choca'||p.pose==='grupo'?4:p.pose==='triste'?5:0);q.pon(J,x,y,z,p.cara,k,b.x,b.y,b.z,dt);
      if(hue&&z<.02&&vel>1.4&&Math.abs(x)<11){const f=q.paso=(q.paso||0)+vel*dt;if(f>.55){q.paso=0;q.lado=!q.lado;const o=q.lado?.12:-.12,a=p.cara,u=hue.userData;M1.makeRotationZ(a).setPosition(x-Math.sin(a)*o,y+Math.cos(a)*o,.02);hue.setMatrixAt(u.i,M1);u.i=(u.i+1)%u.n;hue.instanceMatrix.needsUpdate=true}}},
    // una persona recortada, sin fondo, con la cancha que ya está montada (menú)
    figura(o){if(!clave||roto||cfg.off)return null;js.forEach((q,p)=>{if(p.menu){q.quita();js.delete(p)}});return revela({T,r,cv,esc,K,js,mundo,pel,net,Jugador3D,pon:(a,b,c)=>{w=a;h=b;dpr=c}},{...o,solo:1,red:0,fino:cfg.cal>0})},
    // una foto de la historia: gente posada, cámara propia y revelado de dibujo. Devuelve un canvas
    foto(S,L,W,o){const k='foto,'+S.fmt;if(k!==clave){clave=k;monta({...S,gim:true},L,W,true);mundo.tick(0,0,{nom:S.eq.map(e=>e.nom),pts:[0,0]})}return revela({T,r,cv,esc,K,js,mundo,pel,net,Jugador3D,pon:(a,b,c)=>{w=a;h=b;dpr=c}},{...o,fino:cfg.cal>0})},
    pelota(b,dt,ap,es=1){pel.position.set(b.x,b.y,Math.max(b.z,.17*es));pel.scale.setScalar(es);const v=Math.hypot(b.vx,b.vy,b.vz);if(!b.en&&v>.3&&dt>0){V.set(-b.vy,b.vx,b.vz*.3).normalize();Q.setFromAxisAngle(V,Math.min(.9,dt*(3+v*1.1)));pel.quaternion.premultiply(Q)}
      // recién golpeada se aplasta contra la mano, en la dirección del golpe
      pel.matrixAutoUpdate=!ap;if(ap){const u=ap.u,s=-.3*ap.f,e=.13*ap.f;pel.updateMatrix();const q=pel.position;M1.set(1+e+(s-e)*u[0]*u[0],(s-e)*u[0]*u[1],(s-e)*u[0]*u[2],0,(s-e)*u[0]*u[1],1+e+(s-e)*u[1]*u[1],(s-e)*u[1]*u[2],0,(s-e)*u[0]*u[2],(s-e)*u[1]*u[2],1+e+(s-e)*u[2]*u[2],0,0,0,0,1);pel.matrix.setPosition(0,0,0).premultiply(M1).setPosition(q);pel.matrixWorldNeedsUpdate=true}},
    aro(x,y,rad,col,w=3,alfa=1){let a=aros[nA];if(!a){a=aros[nA]=new T.Mesh(new T.RingGeometry(.86,1,40),new T.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));a.renderOrder=2;esc.add(a)}nA++;a.visible=true;a.position.set(x,y,.03);const g=1-Math.min(.6,w*.024/rad);if(Math.abs((a.userData.g||0)-g)>.03){a.geometry.dispose();a.geometry=new T.RingGeometry(g,1,40);a.userData.g=g}a.scale.set(rad,rad,1);a.material.color.set(col);a.material.opacity=alfa},
    termina(S,c,onda,ra,VW,VH,DPR,dt,sx,sy){
      js.forEach((q,p)=>{if(!q.visto){q.quita();js.delete(p)}q.visto=false});for(let i=nA;i<aros.length;i++)aros[i].visible=false;
      const to=S.t-onda.t,a=to>=0&&to<4?onda.a*Math.exp(-to*4)*Math.cos(to*13):0,bx=(y,z)=>a*Math.exp(-((y-onda.y)**2)/1.6)*Math.sin(Math.max(0,Math.min(1,(z/Zr-NB)/(NET-NB)))*2.4+.35)+Math.sin(S.t*1.3+y*1.4)*.008;
      if(Math.abs(a)>.002||net.userData.mov!==0)for(const m of[net,...net.userData.c]){const q=m.geometry.attributes.position,o=m.userData.b;for(let i=0;i<q.count;i++)q.array[i*3]=o[i*3]+bx(o[i*3+1],o[i*3+2]+m.position.z);q.needsUpdate=true}net.userData.mov=Math.abs(a)>.002?1:0;
      fiesta=ra&&ra.fase==='muerta'?1:0;mundo.tick(S.t,dt,{fiesta,nom:S.eq.map(e=>e.nom),col:S.eq.map(e=>e.cam),tit:S.tor?S.tor.lig?'LIGA':S.tor.te?'TERCER LUGAR':['OCTAVOS','CUARTOS','SEMIFINAL','FINAL'][S.tor.r]:'',pts:S.eq.map(e=>e.pts),sets:S.eq.map(e=>e.sets),set:S.eq[0].sets+S.eq[1].sets+(S.fin?0:1)});
      const d=Math.min(DPR,[1,1.5,2][cfg.cal]);if(VW!==w||VH!==h||d!==dpr){w=VW;h=VH;dpr=d;r.setPixelRatio(d);r.setSize(VW,VH,false)}
      // la misma cámara que usa el juego para apuntar y dibujar guías
      if(libre)c=libre(VW,VH);const n=c.n||1.5,f=c.lejos||420,F=c.F,m=cam.matrixWorld;m.set(c.r[0],c.u[0],-c.f[0],c.C[0],c.r[1],c.u[1],-c.f[1],c.C[1],c.r[2],c.u[2],-c.f[2],c.C[2],0,0,0,1);cam.matrix.copy(m);cam.matrixWorldInverse.copy(m).invert();
      cam.projectionMatrix.set(2*F/VW,0,1-2*(c.cx+sx)/VW,0,0,2*F/VH,2*(c.cy+sy)/VH-1,0,0,0,-(f+n)/(f-n),-2*f*n/(f-n),0,0,-1,0);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();if(mundo.techo)mundo.techo.visible=c.C[2]<6.8;
      js.forEach(q=>{const e=q.g.children.length&&q.p,o=c.C;const d=Math.max(1,Math.hypot(e.x-o[0],e.y-o[1],e.z+1.6-o[2]));q.linea(F*.25/d>42,TINTA*d/F)});const dp=Math.hypot(pel.position.x-c.C[0],pel.position.y-c.C[1],pel.position.z-c.C[2]);pel.userData.li.scale.setScalar(1+Math.max(.0035,TINTA*dp/F)/.17);
      if(foto){const f_=foto;foto=null;retrata(f_);cam.matrixWorld.copy(m0);cam.matrix.copy(m0);cam.matrixWorldInverse.copy(m0).invert();cam.projectionMatrix.copy(p0);cam.projectionMatrixInverse.copy(p0).invert()}
      r.render(esc,cam);
      // cuadros por segundo de verdad, solo jugando (el menú va a media velocidad a propósito). Busca 60: si no llega a 48 baja un escalón, y si bajar no sirvió de nada (teléfono en ahorro de energía, pantalla lenta) lo devuelve y no insiste
      const a_=performance.now(),d_=a_-tU;tU=a_;if(S.modo!=='juego'||d_>900||document.hidden){nC=tC=0;return}
      nC++;tC+=d_;if(tC<1000)return;fps=nC*1000/tC;nC=tC=0;if(!cfg.auto)return;
      if(ant&&++ant.n>=4){const a=ant;ant=null;if(fps<a.f*1.12&&a.f>=27){cfg.cal=a.c;tope=true;clave='';guarda();return}}
      lento=fps<(tope?27:48)?lento+(fps<18?2:1):0;if(ant||lento<4)return;lento=0;if(cfg.cal>0){ant={f:fps,c:cfg.cal,n:0};cfg.cal--;clave=''}else if(fps<14){cfg.off=true;cv.style.display='none';marca(false)}guarda()},
    get malla(){const a=net.geometry.attributes.position.array;let m=0,n=0;for(let i=0;i<a.length;i+=3){if(!isFinite(a[i]))n++;else m=Math.max(m,Math.abs(a[i]))}return[m,n]},   // para las pruebas
    T};
  return R}
