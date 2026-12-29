// Cancha urbana 3v3: piso deportivo pintado, reja, mural REMATE, gradas, camión de tacos y edificios. Todo sale de código.
import*as T from'three';
const PI=Math.PI,cl=(v,a,b)=>v<a?a:v>b?b:v;
/* LOTE: junta muchas piezas en una sola malla con colores por vértice (una llamada de dibujo). */
class Lote{
  constructor(sat,osc=1){this.p=[];this.n=[];this.c=[];this.u=[];this.sat=sat;this.osc=osc;this.memo=new Map()}
  col(h){let c=this.memo.get(h);if(!c){c=new T.Color(h);const q={};c.getHSL(q);c.setHSL(q.h,Math.min(1,q.s*this.sat),q.l);c.multiplyScalar(this.osc);this.memo.set(h,c)}return c}
  // o: rx,ry,rz giros; esc escala [x,y,z]; deg: cuánto se oscurece abajo (sombra de contacto fingida); fn(x,y,z)=>color por vértice; uv: conserva las coordenadas de textura
  pon(geo,color,x=0,y=0,z=0,o={}){
    const g=geo.index?geo.toNonIndexed():geo;if(o.esc)g.scale(...o.esc);if(o.rx)g.rotateX(o.rx);if(o.ry)g.rotateY(o.ry);if(o.rz)g.rotateZ(o.rz);
    const P=g.attributes.position,N=g.attributes.normal,U=g.attributes.uv,d=o.deg??.22;let a=1e9,b=-1e9;for(let i=0;i<P.count;i++){const q=P.getZ(i);if(q<a)a=q;if(q>b)b=q}
    for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),Z=P.getZ(i),k=b-a>.05?1-d+d*(Z-a)/(b-a):1,c=this.col(o.fn?o.fn(X,Y,Z):color);
      this.p.push(X+x,Y+y,Z+z);this.n.push(N.getX(i),N.getY(i),N.getZ(i));this.c.push(c.r*k,c.g*k,c.b*k);this.u.push(o.uv?U.getX(i):0,o.uv?U.getY(i):0)}
    return this}
  caja(w,d,h,c,x,y,z,o){const g=new T.BoxGeometry(w,d,h);g.translate(0,0,h/2);return this.pon(g,c,x,y,z,o)}
  cil(r1,r2,h,c,x,y,z,o={}){const g=new T.CylinderGeometry(r2,r1,h,o.n||10,1);g.rotateX(PI/2);g.translate(0,0,h/2);return this.pon(g,c,x,y,z,o)}
  bola(r,c,x,y,z,o={}){return this.pon(new T.SphereGeometry(r,o.n||10,o.m||7),c,x,y,z,o)}
  // tubo entre dos puntos
  tubo(a,b,r,c,n=5){const A=new T.Vector3(...a),B=new T.Vector3(...b),D=B.clone().sub(A),g=new T.CylinderGeometry(r,r,D.length(),n,1,true);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),D.normalize()));A.add(B).multiplyScalar(.5);return this.pon(g,c,A.x,A.y,A.z,{deg:0})}
  // cuadro parado: mira hacia el ángulo a (0=+x, PI=-x); rec=[u0,v0,u1,v1]; inc: se recuesta hacia atrás
  cuadro(w,h,c,x,y,z,a,rec,inc=0){const g=new T.PlaneGeometry(w,h),U=g.attributes.uv;if(rec)for(let i=0;i<4;i++)U.setXY(i,rec[0]+(rec[2]-rec[0])*U.getX(i),rec[1]+(rec[3]-rec[1])*U.getY(i));g.rotateX(PI/2-inc);g.rotateZ(a+PI/2);return this.pon(g,c,x,y,z,{uv:!!rec,deg:0})}
  tri(pts,c,uv){const q=this.col(c);for(const p of pts){this.p.push(...p);this.n.push(0,0,1);this.c.push(q.r,q.g,q.b);this.u.push(...(uv?uv(p):[0,0]))}}
  geo(){const g=new T.BufferGeometry();for(const[k,a,n]of[['position',this.p,3],['normal',this.n,3],['color',this.c,3],['uv',this.u,2]])g.setAttribute(k,new T.Float32BufferAttribute(a,n));return g}
  malla(m,padre,o={}){const q=new T.Mesh(this.geo(),m);q.castShadow=!!o.sombra;q.receiveShadow=o.recibe??true;if(o.orden)q.renderOrder=o.orden;padre.add(q);return q}
}
// mapa de relieve a partir de una función de altura h(x,y) que se repite cada n píxeles
function relieve(n,h,k,rep=[1,1]){const d=new Uint8Array(n*n*4),v=(x,y)=>h((x+n)%n,(y+n)%n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const a=(v(x-1,y)-v(x+1,y))*k,b=(v(x,y-1)-v(x,y+1))*k,l=1/Math.hypot(a,b,1),i=(y*n+x)*4;d[i]=(a*l*.5+.5)*255;d[i+1]=(b*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.repeat.set(...rep);t.needsUpdate=true;return t}
// recorta un polígono convexo contra un rectángulo (para que el diseño no se salga de la cancha)
function recorta(p,x0,x1,y0,y1){for(const[e,s,v]of[[0,1,x0],[0,-1,-x1],[1,1,y0],[1,-1,-y1]]){const q=[];for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],A=a[e]*s-v,B=b[e]*s-v;if(A>=0)q.push(a);if(A*B<0){const t=A/(A-B);q.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t])}}p=q;if(p.length<3)return[]}return p}
// letras gordas de graffiti: trazos en una caja de 1 x 1.3
const LETRA={R:[[[.17,1.14],[.17,.16],[.66,.16],[.84,.3],[.84,.52],[.66,.68],[.2,.68]],[[.5,.7],[.86,1.14]]],E:[[[.84,.16],[.18,.16],[.18,1.14],[.84,1.14]],[[.2,.65],[.7,.65]]],M:[[[.13,1.14],[.16,.16],[.5,.68],[.84,.16],[.87,1.14]]],A:[[[.12,1.14],[.5,.14],[.88,1.14]],[[.3,.82],[.7,.82]]],T:[[[.1,.16],[.9,.16]],[[.5,.18],[.5,1.14]]]};
const SEG=[[1,1,1,0,1,1,1],[0,0,1,0,0,1,0],[1,0,1,1,1,0,1],[1,0,1,1,0,1,1],[0,1,1,1,0,1,0],[1,1,0,1,0,1,1],[1,1,0,1,1,1,1],[1,0,1,0,0,1,0],[1,1,1,1,1,1,1],[1,1,1,1,0,1,1]];

export function crea(K,{L,W}){
  const est=K.est,noche=K.noche,real=est==='hibrido'&&!noche,anime=est==='anime'&&!noche,cal=K.cal,E=K.escena,r=K.r,S=K.E.sat;
  const v=(a,b,c)=>anime?a:noche?b:c,al=(a,b)=>a+r()*(b-a);
  const capa=(o)=>new T.MeshBasicMaterial({transparent:true,depthWrite:false,...o});
  /* LUZ */
  if(anime){K.cielo('#2f8fe8','#cdeeff',(g,w,h)=>{g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,h*.5,w,h*.05)});K.ambiente('#eaf4ff','#c8a890',1)}
  if(noche){K.cielo('#070a24','#4a1f6e');K.ambiente('#8f8cff','#5a2a72',1.15)}
  if(real){K.cielo('#6f9ccc','#ffd9a6');K.ambiente('#ccd8ee','#b08a68',1.9)}
  const sol=anime?K.sol(-8,-9,17,'#fff6e2',1):noche?K.sol(-9,-6,19,'#eef0ff',1.45):K.sol(-13,-11,12.5,'#ffd3a0',1.12);
  sol.target.position.set(2.5,0,0);sol.position.x+=2.5;{const c=sol.shadow.camera;c.left=c.bottom=-15;c.right=c.top=15;c.updateProjectionMatrix()}
  if(noche&&cal>0){for(const[c,y]of[['#ff3fa8',6.5],['#26d8ff',-6.5]]){const p=new T.PointLight(c,70,15,1.6);p.position.set(11,y,3.4);E.add(p)}}

  /* TEXTURAS */
  const desg=K.tela(512,512,(g,w,h)=>{       // desgaste gris claro que se multiplica con la pintura
    g.fillStyle='#f4f4f4';g.fillRect(0,0,w,h);const f=v(.5,.7,1);
    for(let i=0;i<46;i++){const x=al(0,w),y=al(0,h),R=al(30,95),k=r()<.6?0:255;for(const a of[0,-w,w])for(const b of[0,-h,h]){const d=g.createRadialGradient(x+a,y+b,0,x+a,y+b,R);d.addColorStop(0,`rgba(${k},${k},${k},${.085*f})`);d.addColorStop(1,`rgba(${k},${k},${k},0)`);g.fillStyle=d;g.fillRect(x+a-R,y+b-R,2*R,2*R)}}
    for(let i=0;i<9000*f;i++){const k=r()<.55?20:255;g.fillStyle=`rgba(${k},${k},${k},${al(.05,.22)*f})`;const q=al(.6,2);g.fillRect(al(0,w),al(0,h),q,q)}
    g.lineCap='round';for(let i=0;i<34*f;i++){g.strokeStyle=`rgba(${r()<.6?'40,34,48':'255,255,255'},${al(.05,.15)})`;g.lineWidth=al(.8,3);const x=al(40,w-40),y=al(40,h-40),a=al(0,6);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+Math.cos(a)*20,y+Math.sin(a)*20,x+Math.cos(a+.4)*44,y+Math.sin(a+.4)*44);g.stroke()}
    if(real)for(let i=0;i<3;i++){let x=al(90,w-190),y=al(110,h-110),a=al(-.5,.5);g.strokeStyle='rgba(20,16,26,.2)';for(let j=0;j<16;j++){g.lineWidth=1.3*(1-j/18);g.beginPath();g.moveTo(x,y);a=cl(a+al(-.5,.5),-1,1);x+=Math.cos(a)*6.5;y+=Math.sin(a)*6.5;g.lineTo(x,y);g.stroke()}}
  },[1,1]);
  const mural=K.tela(1024,280,(g,w,h)=>{
    const d=g.createLinearGradient(0,0,w,h);[['#ff7a3d',0],['#ff4f7b',.3],['#7a3fd0',.62],['#1fa6c9',1]].forEach(q=>d.addColorStop(q[1],q[0]));g.fillStyle=d;g.fillRect(0,0,w,h);
    const pol=(c,...p)=>{g.fillStyle=c;g.beginPath();p.forEach(q=>g.lineTo(q[0]*w,q[1]*h));g.fill()},aro=(c,x,y,R,l)=>{g.strokeStyle=c;g.lineWidth=l;g.beginPath();g.arc(x*w,y*h,R,0,7);g.stroke()},dis=(c,x,y,R)=>{g.fillStyle=c;g.beginPath();g.arc(x*w,y*h,R,0,7);g.fill()};
    pol('#ffc93c',[0,.0],[.13,0],[0,.75]);pol('#46307f',[0,1],[.2,1],[.06,.45]);pol('#ffd84f',[.27,0],[.36,0],[.22,1],[.13,1]);pol('#ff9a3d',[.36,0],[.4,0],[.26,1],[.22,1]);pol('#23c4b8',[.62,1],[.74,0],[.83,0],[.71,1]);pol('#f7f0dc',[.71,1],[.83,0],[.845,0],[.725,1]);pol('#2b2a6b',[.9,1],[1,.35],[1,1]);pol('#ff5f8a',[.88,0],[1,0],[1,.4]);
    for(const[c,l]of[['#ffe9b8',118],['#ff8a3a',98],['#ffd23c',74],['#f2476a',48]])dis(c,.5,.62,l);aro('#2ad0c4',.06,.2,52,13);aro('#fff3d2',.06,.2,30,8);dis('#ffcf3f',.945,.72,46);aro('#fff',.945,.72,46,6);
    g.strokeStyle='#fff';g.lineWidth=4;for(const a of[0,1,2]){g.beginPath();g.arc(.945*w+Math.cos(a*2.1)*46,.72*h+Math.sin(a*2.1)*46,44,a*2.1+2.2,a*2.1+4.05);g.stroke()}
    g.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<5;i++)for(let j=0;j<4;j++){g.beginPath();g.arc(w*.79+i*15,h*.12+j*15,3.6,0,7);g.fill()}
    for(let i=0;i<46;i++)dis(['#ffd23c','#fff','#23c4b8','#ff5f8a'][r()*4|0],r(),r(),al(1.5,6));
    // letras
    const X0=82,B=147,H=B*1.3,pinta=(i,dx,dy,l,s)=>{const t=i%2?6:-4;g.lineWidth=l;g.strokeStyle=s;{for(const tr of LETRA['REMATE'[i]]){g.beginPath();tr.forEach(p=>g.lineTo(X0+i*B+p[0]*B*.93+dx+(1.3-p[1])*9,36+t+p[1]/1.3*H*.93+dy));g.stroke()}}};
    g.lineCap='round';g.lineJoin='round';const q=g.createLinearGradient(0,30,0,h-20);q.addColorStop(0,'#fff27a');q.addColorStop(.45,'#ffb52e');q.addColorStop(.52,'#ff7a1f');q.addColorStop(1,'#f0344f');for(let n=0;n<6;n++){for(let i=16;i>=0;i-=2)pinta(n,-i*.8,i*.75,52,'#231a4d');pinta(n,0,0,41,'#ffffff');pinta(n,0,0,32,q);pinta(n,-5,-7,3,'rgba(255,255,255,.55)')}
    g.strokeStyle='rgba(255,122,40,.9)';g.lineWidth=5;for(const[x,l]of[[190,34],[352,26],[640,40],[860,22]]){g.beginPath();g.moveTo(x,226);g.lineTo(x,226+l);g.stroke();dis('rgba(255,122,40,.9)',x/w,(226+l)/h,4)}
    // ladrillo encima, muy suave
    g.strokeStyle=`rgba(30,14,40,${v(.13,.22,.3)})`;g.lineWidth=1;const f=8.2;for(let j=0;j*f<h;j++){g.beginPath();g.moveTo(0,j*f);g.lineTo(w,j*f);for(let x=j%2*10;x<w;x+=20){g.moveTo(x,j*f);g.lineTo(x,j*f+f)}g.stroke()}
    if(real)for(let i=0;i<1500;i++){g.fillStyle=`rgba(${r()<.5?'70,40,34':'235,220,200'},${al(.05,.25)})`;g.fillRect(al(0,w),al(0,h),al(1,7),al(1,4))}
  });
  // fachada: 4x4 ventanas; la misma rejilla sirve para el brillo de noche
  const pren=Array.from({length:16},()=>r()),VC=['#ffd98a','#ffb45a','#ff8fd0','#8fe6ff'];
  const fach=n=>(g,w,h)=>{const m=w/4;g.fillStyle=n?'#000':'#f2ece4';g.fillRect(0,0,w,h);
    if(!n){g.fillStyle='rgba(70,40,40,.13)';for(let j=0;j<h;j+=8){g.fillRect(0,j,w,1.4);for(let x=j/8%2*8;x<w;x+=16)g.fillRect(x,j,1.4,8)}}
    for(let i=0;i<4;i++)for(let j=0;j<4;j++){const x=i*m+m*.24,y=j*m+m*.2,a=m*.52,b=m*.6,q=pren[i*4+j];if(n){if(q>.5)continue;g.fillStyle=VC[q*8|0];g.fillRect(x,y,a,b);g.fillStyle='rgba(0,0,0,.55)';g.fillRect(x+a/2-2,y,4,b);g.fillRect(x,y+b*.46,a,4);if(q<.2)g.fillRect(x,y,a,b*.3);continue}
      g.fillStyle='rgba(40,20,40,.25)';g.fillRect(x-5,y+b,a+14,9);g.fillStyle='#fffaf0';g.fillRect(x-6,y-6,a+12,b+12);const d=g.createLinearGradient(x,y,x+a,y+b);d.addColorStop(0,v('#8fd4f2','#27305e','#7d97ab'));d.addColorStop(.5,v('#5fb0dc','#1c2148','#50687c'));d.addColorStop(1,v('#3f86bd','#141735','#2f4152'));g.fillStyle=d;g.fillRect(x,y,a,b);
      g.fillStyle='rgba(255,255,255,.3)';g.beginPath();g.moveTo(x+a*.1,y+b);g.lineTo(x+a*.55,y);g.lineTo(x+a*.8,y);g.lineTo(x+a*.35,y+b);g.fill();if(q>.55){g.fillStyle=q>.8?'#f3d9b0':'#e9e4f2';g.fillRect(x,y,a*.26,b);g.fillRect(x+a*.74,y,a*.26,b);g.fillRect(x,y,a,b*.16)}
      g.fillStyle='#fffaf0';g.fillRect(x+a/2-2.5,y,5,b);g.fillRect(x,y+b*.46,a,5);g.fillStyle='#d9cfc4';g.fillRect(x-10,y+b+4,a+20,7)}};
  const fac=K.tela(512,512,fach(0),[1,1]);
  const F=(p)=>`900 ${p}px "Arial Black","Roboto Black",Impact,Arial,sans-serif`;
  const letr=K.tela(1024,1024,(g,w)=>{
    g.textAlign='center';g.textBaseline='middle';const caja=(x,y,a,b,c)=>{g.fillStyle=c;g.fillRect(x,y,a,b)},txt=(s,x,y,p,c,mx,bo,gr=8)=>{g.font=F(p);g.lineJoin='round';if(bo){g.strokeStyle=bo;g.lineWidth=gr;g.strokeText(s,x,y,mx)}g.fillStyle=c;g.fillText(s,x,y,mx)};
    // A: anuncio de refresco inventado (0,0,1024,400)
    let d=g.createLinearGradient(0,0,1024,400);d.addColorStop(0,'#0fb5a6');d.addColorStop(1,'#0a5f9e');caja(0,0,1024,400,d);g.save();g.beginPath();g.rect(0,0,1024,400);g.clip();g.translate(790,200);for(let i=0;i<16;i++){g.rotate(PI/8);g.fillStyle='rgba(255,255,255,.13)';g.beginPath();g.moveTo(0,0);g.lineTo(700,-60);g.lineTo(700,60);g.fill()}g.restore();
    g.fillStyle='#ffd23c';g.beginPath();g.arc(790,200,165,0,7);g.fill();g.save();g.translate(790,205);g.rotate(.18);g.fillStyle='#fff';g.beginPath();g.roundRect(-70,-150,140,300,22);g.fill();g.fillStyle='#ff5a2a';g.beginPath();g.roundRect(-62,-125,124,250,14);g.fill();g.fillStyle='#ffe9a8';g.beginPath();g.arc(0,-10,46,0,7);g.fill();g.fillStyle='#1b2a5a';g.beginPath();g.ellipse(-8,-18,26,24,0,0,7);g.fill();g.fillStyle='#ff8a1f';g.beginPath();g.ellipse(26,-6,30,15,.35,0,7);g.fill();g.fillStyle='#fff';g.beginPath();g.arc(-2,-24,8,0,7);g.fill();g.restore();
    txt('TUKÁN',320,140,170,'#fff',560,'#12275c',22);txt('SODA TROPICAL',320,262,66,'#ffe14a',540,'#12275c',12);txt('¡Refresca tu saque!',320,340,44,'#fff',520);
    // B: letrero del camión (0,400,700,110)
    caja(0,400,700,110,'#d9264a');caja(0,400,700,9,'#ffd23c');caja(0,501,700,9,'#ffd23c');txt('TACOS DON CHUY',350,458,68,'#fff6dc',650,'#7a0f2c',10);
    // C: menú (700,400,324,220)
    caja(700,400,324,220,'#1f2a2c');g.strokeStyle='#e0a85a';g.lineWidth=12;g.strokeRect(706,406,312,208);txt('MENÚ',862,440,40,'#ffd23c');[['Pastor','25'],['Asada','30'],['Agua','15']].forEach((q,i)=>{txt(q[0],810,488+i*42,32,'#fff',150);txt('$'+q[1],960,488+i*42,32,'#7ff0c0',80)});
    // D: letrero de boliche y ramen (neón) (0,510,350,110) y (350,510,350,110)
    for(const[x,s,c,b]of[[0,'BOLOS',noche?'#ff9ad8':'#fff','#e0287f'],[350,'RAMEN',noche?'#a8fbff':'#fff','#0f7f9c']]){caja(x,510,350,110,noche?'#120a26':b);g.strokeStyle=noche?b:'#ffffffaa';g.lineWidth=7;g.strokeRect(x+9,519,332,92);if(noche){g.shadowColor=b;g.shadowBlur=22}txt(s,x+175,568,68,c,300,noche?b:0,10);g.shadowBlur=0}
    // E: lonas de la reja (0,620,1024,100): dos de 512
    d=g.createLinearGradient(0,0,512,0);d.addColorStop(0,'#5a37b5');d.addColorStop(1,'#d8347c');caja(0,620,512,100,d);txt('COPA DEL BARRIO',256,672,50,'#fff',470);caja(512,620,512,100,'#ffb52e');for(let i=0;i<5;i++){g.fillStyle='#ff7a1f';g.beginPath();g.moveTo(512+i*110,720);g.lineTo(560+i*110,620);g.lineTo(600+i*110,620);g.lineTo(552+i*110,720);g.fill()}txt('3 vs 3 · RETA',768,672,54,'#2b1c5c',470,'#fff3d0',9);
    // F: flecha y abierto (0,720,340,150)
    caja(0,720,340,150,noche?'#0c1622':'#1d6b4c');if(noche){g.shadowColor='#3dff9a';g.shadowBlur=24}txt('ABIERTO',170,770,58,noche?'#c8ffe0':'#fff',300,noche?'#1fc877':0,7);g.shadowBlur=0;for(let i=0;i<5;i++){g.fillStyle=['#ffd23c','#ff7a3d'][i%2];g.beginPath();g.moveTo(60+i*46,815);g.lineTo(94+i*46,833);g.lineTo(60+i*46,851);g.fill()}
    // G: bandera (340,720,340,150)
    caja(340,720,340,150,'#ff5a2a');g.fillStyle='#ffd23c';g.beginPath();g.moveTo(340,720);g.lineTo(560,720);g.lineTo(340,870);g.fill();txt('REMATE',520,798,66,'#fff',300,'#46307f',12);
    // H: cartel de pared (680,720,344,304)
    caja(680,720,344,304,'#f4e6c8');g.fillStyle='#46407f';g.beginPath();g.arc(852,850,100,0,7);g.fill();g.fillStyle='#ff7a3d';g.beginPath();g.arc(852,850,66,0,7);g.fill();txt('TORNEO',852,850,60,'#fff',300,'#2b1c5c',12);txt('SÁBADO 7 PM',852,985,40,'#d9264a',310);
  });
  const reg=(x,y,a,b)=>[(x+2)/1024,1-(y+b-2)/1024,(x+a-2)/1024,1-(y+2)/1024];
  const rejaT=K.tela(64,64,(g,w)=>{g.clearRect(0,0,w,w);g.lineCap='square';g.lineWidth=5;g.strokeStyle=v('rgba(238,246,252,.6)','rgba(150,170,235,.6)','rgba(205,208,206,.72)');g.beginPath();g.moveTo(0,32);g.lineTo(32,0);g.lineTo(64,32);g.lineTo(32,64);g.closePath();g.stroke()},[1,1]);
  const halo=K.tela(64,64,(g,w)=>{const d=g.createRadialGradient(32,32,0,32,32,32);d.addColorStop(0,'rgba(255,255,255,1)');d.addColorStop(.35,'rgba(255,255,255,.45)');d.addColorStop(.7,'rgba(255,255,255,.12)');d.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=d;g.fillRect(0,0,w,w)});
  let nAsf=null,nLad=null;
  if(real){const q=semillaRuido(128,r);nAsf=relieve(128,q,1.1,[4,4]);nLad=relieve(128,(x,y)=>{const f=y/16|0,u=(x+(f%2)*16)%32,w=y%16;return(u<2||w<2?0:1)+q(x,y)*.25},1.1,[25.5,8.5])}

  /* MATERIALES Y LOTES */
  const mP=K.mat('#ffffff',{vc:true,rough:v(.9,.5,.78)}),mPiso=K.mat('#ffffff',{vc:true,map:desg,normalMap:nAsf,rough:v(.9,.42,.82)}),mFac=K.mat('#ffffff',{vc:true,map:fac,rough:.9});
  if(noche){mFac.emissive=new T.Color('#fff');mFac.emissiveMap=K.tela(256,256,fach(1),[1,1]);mFac.emissiveIntensity=.95}
  if(real)mPiso.normalScale.set(.27,.27);
  const mL=noche?new T.MeshBasicMaterial({map:letr,vertexColors:true}):K.mat('#ffffff',{vc:true,map:letr,rough:.7});
  const nuevo=(k=1)=>new Lote(S,k),pi=nuevo(),ob=nuevo(),de=nuevo(v(1,.5,1)),pos=nuevo(v(1,.8,1)),fa=nuevo(v(1,.36,.92)),le=nuevo(),re=nuevo(),br=new Lote(1),so=new Lote(1),gl=new Lote(1);
  // ob: objetos con sombra · de: detalles lejanos sin sombra · br: cosas que brillan · so: manchas de sombra · gl: halos de luz
  const som=(x,y,a,b,k=.4,z=.016)=>{const g=new T.PlaneGeometry(a,b);so.pon(g,new T.Color(k,k,k).getStyle(),x,y,z,{uv:true,deg:0})};
  const luz=(x,y,a,b,c,z=.02,o)=>gl.pon(new T.PlaneGeometry(a,b),c,x,y,z,{uv:true,deg:0,...o});

  /* PISO: base de la calle + cancha pintada con formas nítidas (sin textura borrosa) */
  const uvP=p=>[p[0]/7,p[1]/7],pol=(pts,c,z,R)=>{const q=recorta(pts,...R);for(let i=1;i+1<q.length;i++)pi.tri([[...q[0],z],[...q[i],z],[...q[i+1],z]],c,uvP)};
  const rec=(x0,x1,y0,y1,c,z)=>pol([[x0,y0],[x1,y0],[x1,y1],[x0,y1]],c,z,[-99,99,-99,99]);
  const disco=(x,y,R,c,z,B,r0=0,a0=0,a1=2*PI)=>{const n=cal?40:26,P=(q,a)=>[x+q*Math.cos(a),y+q*Math.sin(a)];for(let i=0;i<n;i++){const a=a0+(a1-a0)*i/n,b=a0+(a1-a0)*(i+1)/n;pol(r0?[P(r0,a),P(R,a),P(R,b),P(r0,b)]:[[x,y],P(R,a),P(R,b)],c,z,B)}};
  const XF=12.1,YF=7.55,SR=[-13.2,XF,-YF,YF],CR=[-L,L,-W,W];
  const asf=v('#8b8f9c','#24243c','#6b6863'),ban=v('#cfc8bd','#3a3658','#a39a8c');
  for(let i=-3;i<3;i++)for(let j=-3;j<3;j++)rec(i*14,i*14+14,j*14,j*14+14,asf,-.03);
  rec(-14.6,XF+3.6,-9.9,10.4,ban,-.012);
  for(let y=-9.9;y<10;y+=1.7)rec(XF,XF+3.6,y,y+.05,v('#b3aa9f','#2c2946','#857c70'),-.006);
  const mor=v('#4a4190','#3b2f86','#474070'),mo2=v('#5a4eaa','#4a35a6','#534a80'),mo3=v('#3b3378','#2a2068','#3a345c'),nar=v('#f0803a','#f26a2a','#cf6f3d'),ama=v('#ffd257','#ffc93a','#e6bb5c'),bas=v('#f0ac48','#f09a34','#dd9d4c'),ros=v('#ee5f6e','#f03f7c','#b9524f');
  rec(...SR,mor,0);
  // diseño del borde: franjas y arcos morados
  for(const[x,w,c]of[[-12.5,1.3,mo2],[-9.5,.5,mo2],[4,1.6,mo2],[6.3,.5,mo3],[-3,1.1,mo3]])pol([[x,-YF],[x+w,-YF],[x+w+6,YF],[x+6,YF]],c,.0015,SR);
  disco(XF,-YF,3.7,mo2,.003,SR);disco(XF,-YF,2.7,nar,.0045,SR);disco(XF,-YF,1.7,mo3,.006,SR);disco(XF,YF,3.7,mo3,.003,SR);disco(XF,YF,2.7,ama,.0045,SR);disco(XF,YF,1.7,mo2,.006,SR);
  disco(-13.2,0,2.6,nar,.0045,SR);disco(-13.2,0,1.7,ama,.006,SR);disco(-13.2,0,.9,mo3,.0075,SR);
  // cancha
  rec(-L,L,-W,W,bas,.003);
  pol([[-9.5,-4.5],[-5.2,-4.5],[1.2,4.5],[-3.1,4.5]],ama,.0045,CR);pol([[-5.2,-4.5],[-3.9,-4.5],[2.5,4.5],[1.2,4.5]],nar,.0045,CR);
  pol([[2.2,-4.5],[4.4,-4.5],[10.8,4.5],[8.6,4.5]],ama,.0045,CR);pol([[1.3,-4.5],[2.2,-4.5],[8.6,4.5],[7.7,4.5]],nar,.0045,CR);
  disco(0,0,2.75,mor,.006,CR,2.25);disco(0,0,1.75,ros,.006,CR);disco(0,0,1.25,ama,.0075,CR);
  disco(L,-W,3.3,nar,.006,CR);disco(L,-W,2.5,ros,.0075,CR);disco(L,-W,1.6,mor,.009,CR);disco(-L,W,3.3,nar,.006,CR);disco(-L,W,2.5,ros,.0075,CR);disco(-L,W,1.6,mor,.009,CR);
  disco(L,W,1.9,mor,.006,CR,1.35);disco(L,W,.9,mor,.006,CR);disco(-L,-W,1.9,mor,.006,CR,1.35);disco(-L,-W,.9,mor,.006,CR);
  // parches de asfalto y manchas donde la pintura se gastó
  if(!anime)for(let i=0;i<(noche?0:16);i++){const x=al(-12,11.5),y=al(-7,7),q=al(.03,.08),n=7,p=[];for(let j=0;j<n;j++){const a=j/n*2*PI;p.push([x+Math.cos(a)*q*al(.6,2.2),y+Math.sin(a)*q*al(.6,1.3)])}pol(p,asf,.0098,SR)}
  // líneas blancas (todas juntas)
  const li=noche?new Lote(1):pi,cL=noche?'#eafcff':'#ffffff',e=.032,lin=(x0,x1,y0,y1)=>{const q=[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];for(const t of[[0,1,2],[0,2,3]])li.tri(t.map(i=>[...q[i],.012]),cL,uvP)};
  for(const y of[-W,W])lin(-L-e,L+e,y-e,y+e);for(const x of[-L,-3,3,L])lin(x-e,x+e,-W+e,W-e);
  if(noche){li.malla(new T.MeshBasicMaterial({vertexColors:true}),E,{recibe:false});
    const tira=(x,y,a,b,c)=>{const g=new T.PlaneGeometry(a,b),U=g.attributes.uv;for(let i=0;i<4;i++)a>b?U.setX(i,.5):U.setY(i,.5);gl.pon(g,c,x,y,.018,{uv:true,deg:0})};
    for(const y of[-W,W])tira(0,y,2*L+.3,.75,'#1f9dc8');for(const x of[-L,L])tira(x,0,.75,2*W+.3,'#1f9dc8');for(const x of[-3,3])tira(x,0,.55,2*W,'#b0309a')}
  pi.malla(mPiso,E);

  /* REJAS: postes, tubos y malla */
  const cP=v('#5b6a86','#4b4f86','#4c5450'),paño=(x0,y0,x1,y1,z0,z1)=>{const g=new T.PlaneGeometry(1,1),l=Math.hypot(x1-x0,y1-y0),P=g.attributes.position,U=g.attributes.uv,k=.26;[[0,1],[1,1],[0,0],[1,0]].forEach(([a,b],i)=>{P.setXYZ(i,x0+(x1-x0)*a,y0+(y1-y0)*a,b?z1:z0);U.setXY(i,a*l/k,b*(z1-z0)/k)});re.pon(g,'#ffffff',0,0,0,{uv:true,deg:0});
    const n=Math.max(1,Math.round(l/3));for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n,y=y0+(y1-y0)*i/n;ob.cil(.05,.05,z1+.06,cP,x,y,0,{n:6});ob.bola(.075,cP,x,y,z1+.06,{n:6,m:4})}for(const z of[z0+.03,z1])ob.tubo([x0,y0,z],[x1,y1,z],.035,cP)};
  const YR=7.7,HR=4;
  paño(-14.5,YR,XF,YR,.05,HR);paño(-14.5,-YR,XF,-YR,.05,HR);paño(-14.5,-YR,-14.5,YR,.05,3);
  paño(XF,-YR,XF,-5.7,.05,HR);paño(XF,-5.7,XF,-1.75,.05,1.05);paño(XF,1.75,XF,3.7,.05,1.05);

  /* MARCADOR electrónico al centro de la reja de atrás */
  const bM=.55,hM=1.3;ob.caja(.26,3.5,hM+.12,v('#2a2f52','#1a1840','#2b2d33'),XF+.12,0,bM-.06,{deg:.1});for(const y of[-1.45,1.45])ob.cil(.07,.07,bM+.1,cP,XF+.12,y,0,{n:6});
  ob.caja(.34,3.7,.1,v('#ff7a3d','#ff3fa8','#b9603a'),XF+.12,0,bM+hM+.06,{deg:0});
  const cM=document.createElement('canvas');cM.width=640;cM.height=232;const gM=cM.getContext('2d'),tM=new T.CanvasTexture(cM);tM.colorSpace=T.SRGBColorSpace;tM.anisotropy=8;
  const dig=(n,x,y,a,b,c)=>{const q=SEG[n],l=13,s=(on,X,Y,A,B)=>{gM.fillStyle=on?c:'rgba(255,255,255,.055)';gM.beginPath();gM.roundRect(X,Y,A,B,5);gM.fill()},m=b/2;s(q[0],x+l*.6,y,a-l*1.2,l);s(q[3],x+l*.6,y+m-l/2,a-l*1.2,l);s(q[6],x+l*.6,y+b-l,a-l*1.2,l);s(q[1],x,y+l*.6,l,m-l*1.1);s(q[2],x+a-l,y+l*.6,l,m-l*1.1);s(q[4],x,y+m+l*.4,l,m-l*1.1);s(q[5],x+a-l,y+m+l*.4,l,m-l*1.1)};
  const pintaM=(p,s,num=1)=>{const g=gM;g.fillStyle='#090b16';g.fillRect(0,0,640,232);g.fillStyle='#161a30';g.fillRect(8,8,624,216);g.textAlign='center';g.textBaseline='middle';g.font=F(27);
    for(const[i,c,n,x]of[[0,'#ffb52e','LOCAL',160],[1,'#4ff0c8','VISITA',480]]){g.fillStyle=c;g.fillText(n,x,31);const q=cl(p[i]|0,0,99);dig(q/10|0,x-86,54,76,126,c);dig(q%10,x+10,54,76,126,c);for(let j=0;j<3;j++){g.fillStyle=j<(s[i]|0)?'#ff4f7b':'rgba(255,255,255,.1)';g.beginPath();g.arc(x-26+j*26,204,8,0,7);g.fill()}}
    g.fillStyle='#fff';g.font=F(20);g.fillText('SET',320,64);g.font=F(46);g.fillText(String(num||1),320,104);g.fillStyle='#ff4f7b';g.fillRect(312,146,16,16);g.fillRect(312,178,16,16);tM.needsUpdate=true};
  const pan=new Lote(1);pan.cuadro(3.36,hM,'#ffffff',XF-.02,0,bM+hM/2,PI,[0,0,1,1]);pan.malla(new T.MeshBasicMaterial({map:tM,toneMapped:false}),E,{recibe:false});let clave='';

  /* MURO con mural */
  const XM=15.5,HM=4.25,lad=v('#c96a4e','#4b2a63','#9a5a44');
  const mu=K.pon(new T.PlaneGeometry(17,HM),noche?K.mat('#cfc6ee',{map:mural,rough:.8,emi:'#ffffff',emiMapa:1,fza:.4}):K.mat('#ffffff',{map:mural,normalMap:nLad,rough:.9}),XM,0,HM/2);mu.rotation.set(PI/2,-PI/2,0,'XYZ');mu.receiveShadow=cal>0;
  de.osc=1;de.caja(.4,17.3,HM,lad,XM+.23,0,0);de.caja(.62,17.5,.16,v('#fff3dc','#7a4fd0','#cdbfae'),XM+.18,0,HM,{deg:0});for(const y of[-8.6,8.6])de.caja(.66,.5,HM+.3,v('#b4573f','#3f2358','#84493a'),XM+.2,y,0);
  de.osc=v(1,.5,1);de.memo.clear();
  som(XM-.35,0,1.6,17.5,.5);

  /* GRADAS de metal con gente */
  const gente=[],tubos=v('#8fa0bd','#6a70b8','#8b9092'),tab=v(['#ff8a3a','#ffc23c','#ff8a3a'],['#ff5a2a','#ffb52e','#ff5a2a'],['#b8753f','#c79a55','#b8753f']);
  const grada=(x,y,larg,nf,a)=>{const c=Math.cos(a),s=Math.sin(a),P=(u,w)=>[x+u*c-w*s,y+u*s+w*c],gi=a;// u: hacia atrás, w: a lo largo
    for(let f=0;f<nf;f++){const z=.32+f*.34,u=f*.72;let q=P(u,0);ob.caja(.4,larg,.07,tab[f%3],q[0],q[1],z,{rz:gi,deg:0});q=P(u-.36,0);ob.caja(.3,larg,.05,tubos,q[0],q[1],z-.2,{rz:gi,deg:0});
      for(let i=0;i<=3;i++){q=P(u,-larg/2+.15+i*(larg-.3)/3);ob.caja(.07,.07,z,tubos,q[0],q[1],0,{rz:gi})}
      const n=Math.floor(larg/.68);for(let i=0;i<n;i++)if(r()<[.4,.62,.84][cal]){q=P(u,-larg/2+(i+.5)*larg/n+al(-.07,.07));gente.push([q[0],q[1],z+.07,gi+PI+al(-.3,.3)])}}
    for(const w of[-larg/2,larg/2]){const A=P(-.2,w),B=P((nf-1)*.72+.2,w);ob.tubo([...A,1.0],[...B,1.0+nf*.3],.03,tubos);ob.tubo([...A,0],[...A,1.0],.03,tubos);ob.tubo([...B,0],[...B,1.0+nf*.3],.03,tubos)}
    const m=P((nf-1)*.36,0);som(m[0],m[1],Math.abs(c)>.5?nf*.95:larg*1.15,Math.abs(c)>.5?larg*1.15:nf*.95,.6)};
  grada(12.95,-1.5,7.3,3,0);grada(1.5,8.55,10,cal?3:2,PI/2);

  /* CAMIÓN DE TACOS (mira a la cancha) */
  {const x=13.35,y=5.3,c1=v('#23b7aa','#12a5b8','#3f8f86'),c2=v('#fff3dc','#ffe6c8','#e6dac4'),X=x-1;
   som(x,y,3.4,6,.75);ob.caja(1.95,4.1,1.05,c1,x,y,.42);ob.caja(1.95,4.1,.72,c2,x,y,1.47,{deg:.08});ob.caja(2.05,4.2,.1,c1,x,y,2.19,{deg:0});
   for(let i=0;i<9;i++)ob.caja(1.85,.225,.02,i%2?c2:v('#ff8a5a','#ff5f8a','#c9805a'),x,y-1.8+i*.45,2.29,{deg:0});
   ob.caja(.75,.9,.32,v('#dfe6ee','#8f96d8','#b9bcbc'),x+.35,y-.95,2.3);ob.cil(.27,.27,.05,'#39405a',x+.35,y-.95,2.62,{n:14,deg:0});ob.cil(.13,.13,.55,'#aeb6c6',x+.4,y+1.1,2.3);ob.cil(.21,.21,.08,'#7f879c',x+.4,y+1.1,2.88);
   ob.caja(1.8,.95,.95,c1,x,y-2.5,.42);ob.caja(1.7,.75,.6,v('#9fdcf5','#3a5aa8','#7f98a4'),x,y-2.4,1.37,{deg:.4});ob.caja(1.8,.8,.08,c1,x,y-2.38,1.97);
   for(const[a,b]of[[-.98,-1.95],[-.98,1.25],[.98,-1.95],[.98,1.25]]){const g=new T.CylinderGeometry(.4,.4,.24,14);g.rotateZ(PI/2);ob.pon(g,'#24242e',x+a,y+b,.4);const h=new T.CylinderGeometry(.2,.2,.27,10);h.rotateZ(PI/2);ob.pon(h,'#e8e8ee',x+a,y+b,.4)}
   ob.caja(.1,2.5,.95,'#2c2340',X-.0,y+.35,1.1,{deg:0});(noche?br:ob).caja(.04,2.3,.75,v('#ffdf9a','#ffd27a','#e8bf80'),X-.05,y+.35,1.2,{deg:0});
   for(const q of[-.35,.75]){ob.bola(.15,v('#f2b88a','#e8a878','#cf9a72'),X-.12,y+q,1.72);ob.cil(.15,.16,.16,'#ffffff',X-.12,y+q,1.8,{deg:0});ob.caja(.12,.36,.4,'#ffffff',X-.08,y+q,1.2)}
   ob.caja(.4,2.7,.07,'#d6dbe4',X-.2,y+.35,1.06,{deg:0});for(let i=0;i<4;i++)ob.cil(.045,.03,.2,['#e2263c','#ffd23c','#2fa85a','#e2263c'][i],X-.25,y-.6+i*.28,1.13,{n:6});
   for(let i=0;i<10;i++){const g=new T.BoxGeometry(1.05,.28,.05);ob.pon(g,i%2?'#fff8ea':'#e8324f',X-.46,y-.91+i*.28,2.1,{ry:-.3,deg:0});ob.caja(.03,.28,.14,i%2?'#fff8ea':'#e8324f',X-.96,y-.91+i*.28,1.83,{deg:0})}
   le.cuadro(3.6,.5,'#ffffff',X-.015,y+.15,.75,PI,reg(0,400,700,110));le.cuadro(.62,.44,'#ffffff',X-.02,y-1.45,1.72,PI,reg(700,400,324,220));
   for(const q of[-2.75,-2.2])br.caja(.04,.22,.16,'#fff2b8',X+.08,y+q,.75,{deg:0});
   // gente comprando
   for(const[a,b,g]of[[11.62,6.75,.1],[11.6,6.1,-.2]]){ob.caja(.2,.3,.72,b>6.5?'#2d4a86':'#5a4a3a',a,b,0);gente.push([a,b,.66,g]);som(a,b,1,1,.6)}
   if(noche){luz(10.6,y,5.5,4.6,'#6b3c12');luz(X-.6,y,1,4,'#50300c',1.6,{ry:-PI/2})}}

  /* COSAS A LOS LADOS */
  const verde=v(['#3fae4a','#67cc4f','#2f8f4d'],['#1f7a72','#2fa87e','#24527e'],['#5d7a3a','#7d9446','#46622f']);
  const arbol=(x,y,k=1)=>{ob.caja(1.05,1.05,.5,v('#e06a3e','#5a3fb0','#8a5a44'),x,y,0);ob.caja(1.17,1.17,.09,v('#fff0d8','#8a6cf0','#b7a894'),x,y,.46,{deg:0});ob.caja(.9,.9,.03,'#4d3426',x,y,.54,{deg:0});ob.cil(.11,.07,1.7*k,v('#8a5a3a','#5a3a5a','#6b4c36'),x,y,.5,{n:7});som(x,y,2.1,2.1,.65);
    for(const[a,b,c,R]of[[0,0,2.7,.72],[.42,.28,2.4,.5],[-.4,-.3,2.45,.52],[.2,-.45,2.65,.46],[-.3,.42,2.6,.46]]){const g=new T.IcosahedronGeometry(R*k,cal?2:1),P=g.attributes.position;for(let i=0;i<P.count;i++){const X=P.getX(i),Y=P.getY(i),Z=P.getZ(i),d=1+.09*Math.sin(X*13+a*9)*Math.cos(Y*12+Z*11);P.setXYZ(i,X*d,Y*d,Z*d*.88)}ob.pon(g,0,x+a*k,y+b*k,c*k,{deg:.35,fn:(X,Y,Z)=>verde[Z>R*k*.3?1:Z<-R*k*.35?2:0]})}
    for(let i=0;i<5;i++)ob.bola(.1,['#ffd23c','#ff5f8a','#fff'][i%3],x+al(-.4,.4),y+al(-.4,.4),.62,{n:6,m:4})};
  arbol(10.4,-6.95,.95);arbol(9.7,6.95,.95);arbol(-9,9.3,1.25);if(cal){arbol(-9.5,-9,1.15);arbol(8.6,9.2,1.3)}
  const banca=(x,y,c)=>{for(let i=0;i<3;i++)ob.caja(1.9,.13,.06,c,x,y-.17+i*.17,.42,{deg:0});for(const a of[-.75,.75])ob.caja(.1,.46,.42,'#3a3f58',x+a,y,0);som(x,y,2.5,1,.6)};
  banca(5.6,6.65,v('#ff9a3d','#ff7a3d','#a8703f'));banca(-5,-6.95,v('#ff9a3d','#ff7a3d','#a8703f'));banca(-5,6.95,v('#ff9a3d','#ff7a3d','#a8703f'));
  ob.caja(.5,.3,.3,'#e2263c',6.2,6.65,.48);ob.caja(.4,.34,.09,'#ffffff',5.2,6.65,.48);for(let i=0;i<3;i++){ob.cil(.045,.045,.2,['#38b6ff','#ffd23c','#38b6ff'][i],4.3+i*.14,6.45,0,{n:7});ob.cil(.02,.02,.05,'#ffffff',4.3+i*.14,6.45,.2,{n:6})}
  // bocinas
  const bocina=(x,y,z,k,a)=>{const cu=(R,c,u,h,l)=>{const g=new T.CylinderGeometry(R*k,R*k,l,14);g.rotateZ(PI/2);g.rotateZ(a);ob.pon(g,c,x-Math.cos(a)*u*k,y-Math.sin(a)*u*k,z+h*k,{deg:0})};ob.caja(.6*k,.7*k,1.1*k,v('#33365a','#241f4c','#2c2c30'),x,y,z,{rz:a});cu(.27,v('#ffb52e','#ff3fa8','#6e6a64'),.305,.36,.03);cu(.22,'#15151f',.315,.36,.04);cu(.09,v('#ff7a3d','#ffd23c','#918a80'),.33,.36,.05);cu(.15,v('#ffb52e','#26d8ff','#6e6a64'),.305,.83,.03);cu(.11,'#15151f',.315,.83,.04)};
  bocina(7.7,6.75,0,1,.5);bocina(7.7,6.75,1.1,.72,.5);som(7.7,6.75,1.5,1.5,.65);bocina(-11.4,-6.9,0,1,-2.6);
  // cajas de madera, conos, carrito de balones, hielera
  const mad=(x,y,z,k,a,c)=>{ob.caja(k,k,k,c,x,y,z,{rz:a});for(const q of[.02,k-.1])ob.caja(k+.05,k+.05,.09,v('#c98a4a','#8a5ab0','#8d6a44'),x,y,z+q,{rz:a,deg:0})};
  const cM1=v('#eab06a','#b07ad0','#b08a5c');mad(4.1,-6.7,0,.62,.15,cM1);mad(4.82,-6.7,0,.56,-.2,cM1);mad(4.4,-6.75,.62,.52,.4,v('#f4c27e','#c890e0','#bd986a'));som(4.45,-6.7,2.2,1.5,.65);
  const cono=(x,y)=>{ob.caja(.36,.36,.04,'#ff6a1f',x,y,0,{deg:0});ob.cil(.135,.1,.15,'#ff6a1f',x,y,.04,{deg:0,n:10});ob.cil(.1,.075,.11,'#ffffff',x,y,.19,{deg:0,n:10});ob.cil(.075,.03,.18,'#ff6a1f',x,y,.3,{deg:0,n:10});som(x,y,.7,.7,.7)};
  for(const p of[[2.6,-6.75],[2.95,6.6],[11.75,-4.9],[11.75,3.5],[-11.8,5.6]])cono(...p);
  {const x=6.3,y=-6.7,c=v('#5b6a86','#6a70b8','#5a605e');for(const a of[-.55,.55])for(const b of[-.28,.28]){ob.cil(.025,.025,.95,c,x+a,y+b,.08,{n:5});ob.bola(.07,'#24242e',x+a,y+b,.07,{n:6,m:4})}for(const z of[.4,.95])for(const b of[-.28,.28])ob.tubo([x-.55,y+b,z],[x+.55,y+b,z],.025,c);for(const z of[.4,.95])for(const a of[-.55,.55])ob.tubo([x+a,y-.28,z],[x+a,y+.28,z],.025,c);ob.caja(1.1,.56,.03,c,x,y,.38,{deg:0});
   for(let i=0;i<8;i++)ob.bola(.15,['#ffd23c','#fffdf6','#ff6a1f','#38b6ff'][i%4],x-.39+(i%4)*.26,y+(i<4?-.13:.13),.58+(i%3)*.1,{n:10,m:7,deg:.15});som(x,y,1.9,1.3,.55)}
  ob.caja(.75,.45,.42,v('#2f8fe0','#2a6af0','#46708c'),11.2,-6.55,.02);ob.caja(.8,.5,.1,'#ffffff',11.2,-6.55,.44,{deg:0});som(11.2,-6.55,1.3,1.1,.6);
  // bicicletas recargadas en la reja
  const bici=(x,y,c)=>{const R=.33,z=R+.02;for(const a of[-.52,.52]){ob.pon(new T.TorusGeometry(R,.028,5,18).rotateX(PI/2),'#22222c',x+a,y,z,{deg:0});ob.cil(.05,.05,.05,'#cfd4de',x+a,y,z-.02,{n:6,deg:0});for(let i=0;i<4;i++){const q=i*PI/4;ob.tubo([x+a+Math.cos(q)*R,y,z+Math.sin(q)*R],[x+a-Math.cos(q)*R,y,z-Math.sin(q)*R],.006,'#cfd4de',3)}}
    const A=[x-.52,y,z],B=[x+.52,y,z],C=[x-.08,y,z-.03],D=[x-.2,y,z+.45],H=[x+.38,y,z+.48];for(const[p,q]of[[A,C],[A,D],[C,D],[C,H],[D,H],[H,B]])ob.tubo(p,q,.024,c);ob.tubo(D,[x-.23,y,z+.58],.015,'#cfd4de');ob.caja(.26,.12,.05,'#24242e',x-.23,y,z+.58);ob.tubo(H,[x+.35,y,z+.65],.015,'#cfd4de');ob.tubo([x+.35,y-.24,z+.65],[x+.35,y+.24,z+.65],.018,'#24242e');som(x,y,2,.7,.6)};
  bici(8.4,-7.0,v('#e2263c','#ff3fa8','#a83a3a'));bici(-7.6,7.35,v('#38b6ff','#26d8ff','#4a7ea0'));
  // tablero de basquetbol en la esquina
  {const x=12.75,y=-6.9;ob.caja(1,.8,.3,v('#e2453c','#ff3f7a','#a8453c'),x+.55,y,0);ob.tubo([x+.6,y,.2],[x+.6,y,2.7],.085,v('#39405a','#3a3a78','#3c4042'),8);ob.tubo([x+.6,y,2.6],[x-.02,y,3.35],.07,v('#39405a','#3a3a78','#3c4042'),6);
   ob.caja(.06,1.7,1.05,'#ffffff',x-.1,y,2.95,{deg:0});const m=v('#ff5a2a','#ff3fa8','#b5482c');for(const[a,b,w,h]of[[0,2.95,1.7,.06],[0,3.94,1.7,.06],[-.82,2.95,.06,1.05],[.82,2.95,.06,1.05],[0,3.15,.6,.05],[0,3.55,.6,.05],[-.28,3.15,.05,.45],[.28,3.15,.05,.45]])ob.caja(.03,w,h,m,x-.14,y+a,b,{deg:0});
   ob.pon(new T.TorusGeometry(.24,.025,6,18),'#ff5a1f',x-.4,y,3.05,{deg:0});for(let i=0;i<10;i++){const a=i*PI/5,b=a+PI/5;for(const q of[a+PI/5,a-PI/5])ob.tubo([x-.4+.24*Math.cos(a),y+.24*Math.sin(a),3.04],[x-.4+.14*Math.cos(q),y+.14*Math.sin(q),2.62],.008,'#ffffff',3)}som(x+.5,y,2,1.8,.55)}
  // silla del árbitro
  {const y=-6.45,c=v('#ff8a2a','#ff5a9a','#b3683a');for(const a of[-.36,.36])for(const b of[-.4,.4])ob.tubo([a*1.25,y+b*1.15,0],[a*.8,y+b*.8,1.65],.035,c,6);for(const z of[.35,.7,1.05,1.4])for(const b of[-1])ob.tubo([-.42+z*.09,y+b*(.46-z*.085),z],[.42-z*.09,y+b*(.46-z*.085),z],.028,'#f2f2f6',6);ob.caja(.72,.74,.07,c,0,y,1.65,{deg:0});ob.caja(.6,.5,.08,v('#46407f','#3b2f86','#474070'),0,y,1.72,{deg:0});ob.caja(.6,.07,.6,v('#46407f','#3b2f86','#474070'),0,y-.3,1.78,{deg:0});for(const a of[-.35,.35])ob.tubo([a,y-.3,2.05],[a,y+.3,2.05],.03,c,6);som(0,y,1.7,1.7,.55)}
  // lonas sobre la reja
  for(const[a,b,k]of[[2.72,1.75,1],[-2.75,1.8,0],[-4.6,1.75,1]])le.cuadro(b,.55,'#ffffff',XF-.06,a,.55,PI,reg(k*512,620,512,100));
  for(const[x,k]of[[-7,0],[-1.5,1],[4,0]]){le.cuadro(3.4,.68,'#ffffff',x,YR-.07,1.4,-PI/2,reg(k*512,620,512,100));le.cuadro(3.4,.68,'#ffffff',x,-YR-.07,1.4,-PI/2,reg(k*512,620,512,100))}

  /* POSTES DE LUZ y focos */
  const far=[[11.7,7.95,-2.5],[11.7,-7.95,2.5],[-12.5,7.95,-.8],[-12.5,-7.95,.8]],hF=6.4;
  for(const[x,y,a]of far){const sx=Math.sign(-x),sy=Math.sign(-y);pos.cil(.17,.13,.5,cP,x,y,0,{n:8});pos.cil(.085,.055,hF,cP,x,y,0,{n:7});pos.tubo([x,y,hF-.05],[x+sx*.7,y+sy*.8,hF+.25],.045,cP);const X=x+sx*.85,Y=y+sy*.97,q=Math.atan2(sy,sx);pos.caja(.75,.34,.12,cP,X,Y,hF+.2,{rz:q,deg:0});br.caja(.62,.26,.04,v('#fff8dc','#fffbe0','#ffe9b8'),X,Y,hF+.15,{rz:q,deg:0});
    if(noche){luz(X,Y,2.6,2.6,'#8a86b8',hF+.1,{ry:-.7});luz(x*.72,y*.62,8,7,'#2a2f66')}}

  /* EDIFICIOS: cuerpo con ventanas, cornisa, azotea, escaleras de incendio, tinacos */
  const edif=(x0,x1,y0,y1,h,c,o={})=>{const z0=o.z??3,ou=(r()*4|0)/4,q=v('#fff1dc','#c0a8ff','#d8cbbb');
    for(const[X,Y,l,a]of[[x0,(y0+y1)/2,y1-y0,PI],[x1,(y0+y1)/2,y1-y0,0],[(x0+x1)/2,y0,x1-x0,-PI/2],[(x0+x1)/2,y1,x1-x0,PI/2]])fa.cuadro(l,h-z0,c,X,Y,(h+z0)/2,a,[ou,0,ou+l/12,(h-z0)/12]);
    const w=x1-x0,d=y1-y0,X=(x0+x1)/2,Y=(y0+y1)/2;de.caja(w+.1,d+.1,z0,o.b||v('#6b5a7a','#4a3a80','#5d5148'),X,Y,0);de.caja(w+.5,d+.5,.22,q,X,Y,z0-.1,{deg:0});de.caja(w+.6,d+.6,.4,q,X,Y,h,{deg:.2});de.caja(w-.3,d-.3,.05,v('#a99c98','#3c3560','#7d746a'),X,Y,h+.4,{deg:0});
    if(o.t){const[tx,ty]=o.t,m=v('#b06a42','#6a4a90','#7a553c');for(const a of[-.6,.6])for(const b of[-.6,.6])de.caja(.12,.12,1.5,'#4a4458',tx+a,ty+b,h+.4);de.cil(1,1,1.7,m,tx,ty,h+1.9,{n:14});de.cil(1.12,.05,.7,v('#8a4c30','#4a3478','#5c4030'),tx,ty,h+3.6,{n:14});for(const z of[.35,1.2])de.cil(1.03,1.03,.07,'#3d3848',tx,ty,h+1.9+z,{n:14,deg:0})}
    de.caja(1,1.3,.8,v('#cfd6de','#6a68a8','#a2a29c'),X+al(-1,1),Y+al(-1,1),h+.4)};
  // escalera de incendios pegada a una pared que mira a -x (a=PI) o a -y (a=-PI/2)
  const escal=(x,y,z0,n,a)=>{const c=v('#4a5270','#6a5ac0','#3c3a38'),D=[Math.cos(a),Math.sin(a)],P=(u,w,z)=>[x+D[0]*u-D[1]*w,y+D[1]*u+D[0]*w,z];for(let f=0;f<n;f++){const z=z0+f*3,q=P(.55,0,z);de.caja(1.1,3,.07,c,...q,{rz:a,deg:0});for(const h of[.5,.95]){de.tubo(P(1.08,-1.5,z+h),P(1.08,1.5,z+h),.025,c,4);for(const s of[-1.5,1.5])de.tubo(P(0,s,z+h),P(1.08,s,z+h),.025,c,4)}for(let i=0;i<=6;i++)de.tubo(P(1.08,-1.5+i*.5,z),P(1.08,-1.5+i*.5,z+.95),.016,c,3);
      if(f<n-1){const s=f%2?1:-1;for(const u of[.3,.8])de.tubo(P(u,s*1.2,z),P(u,-s*1,z+3),.035,c,4);for(let i=1;i<9;i++)de.tubo(P(.3,s*(1.2-2.2*i/9),z+i/3),P(.8,s*(1.2-2.2*i/9),z+i/3),.022,c,3)}}};
  const C=v(['#f2a07a','#f6cf8a','#9cc7d8','#e88a8a','#c9b2e0','#b8d8a8'],['#8a5ad8','#5a6ae8','#c0509a','#4a9ac8','#7a4ac0','#5a50b8'],['#b98468','#cbb592','#93a0a4','#a86c5e','#a99c94','#9aa088']);
  edif(17.5,27,3,15,15,C[0],{t:[21,11]});edif(18,28,-6,3,12,C[1],{t:[24,-2]});edif(17.5,27,-18,-6,18,C[2],{t:[20,-9]});edif(30,40,-3,12,24,C[4]);
  edif(8,17,14,23,15,C[3],{t:[11,17]});edif(-4,8,13.5,22.5,12,C[5],{t:[-1,17]});edif(-16,-4,14,23,18,C[1]);edif(-30,-16,15,25,12,C[0]);
  edif(10,22,-32,-20,12,C[4],{t:[13,-24]});edif(-5,10,-33,-21,15,C[0]);edif(-20,-5,-32,-20,12,C[2]);
  edif(-38,-28,3,15,15,C[3],{t:[-31,7]});edif(-38,-28,-9,3,12,C[4],{t:[-31,-5]});edif(-38,-28,-21,-9,18,C[1]);
  escal(17.5,9,6,3,PI);escal(17.5,-12,6,4,PI);if(cal){escal(2,13.5,3,3,-PI/2);escal(-10,14,6,4,-PI/2);escal(-28,9,6,3,0)}
  // anuncio espectacular en la azotea
  for(const y of[-4.6,-1.5,1.6])de.caja(.18,.18,1.4,'#3a3f58',18.8,y,12.4);de.caja(.25,8.4,3.5,'#3a3f58',18.8,-1.5,13.4,{deg:0});le.cuadro(8.1,3.2,'#ffffff',18.65,-1.5,15.15,PI,reg(0,0,1024,400));
  // toldos y vitrinas de los locales
  for(const[x,y,w,c]of[[5,13.4,4,'#e8324f'],[-1,13.4,4,'#ff9a3d'],[-8,13.9,4,'#23b7aa'],[12,13.9,5,'#7a4fd0']]){de.pon(new T.BoxGeometry(w,1.2,.07),c,x,y-.55,2.7,{rx:.4,deg:0});de.caja(w-.3,.1,1.9,v('#7fc4e0','#ffd27a','#5f7480'),x,y,.4)}
  le.cuadro(3,.94,'#ffffff',5,12.9,3.5,-PI/2,reg(0,510,350,110));le.cuadro(3,.94,'#ffffff',-1,12.9,3.5,-PI/2,reg(350,510,350,110));for(const[x,y]of[[8.3,13.45],[-3.4,13.45]])le.cuadro(1.3,1.15,'#ffffff',x>8?7.3:x,y-.02,1.7,-PI/2,reg(680,720,344,304));
  // coche estacionado en la calle de atrás
  {const x=-17.5,y=5;de.caja(1.8,4.2,.65,'#e2453c',x,y,.3);de.caja(1.55,2.2,.6,v('#9fdcf5','#3a5aa8','#6f8590'),x,y+.2,.95);de.caja(1.4,2,.06,'#e2453c',x,y+.2,1.55);for(const a of[-.9,.9])for(const b of[-1.3,1.3]){const g=new T.CylinderGeometry(.34,.34,.2,12);g.rotateZ(PI/2);de.pon(g,'#22222c',x+a,y+b,.34)}}

  /* MALLAS FINALES */
  ob.malla(mP,E,{sombra:true});for(const k of['p','n','c','u'])for(const q of pos[k])de[k].push(q);de.malla(mP,E,{recibe:false});fa.malla(mFac,E,{recibe:false});le.malla(mL,E,{recibe:!noche});
  re.malla(capa({map:rejaT,side:T.DoubleSide,vertexColors:true}),E,{recibe:false,orden:2});
  // manchas de sombra: multiplican el piso
  {const m=capa({map:halo,vertexColors:true,opacity:v(.5,.7,.62)});m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','diffuseColor.a*=vColor.r;outgoingLight=vec3(.05,.02,.09);\n#include <opaque_fragment>')};so.malla(m,E,{recibe:false,orden:1})}

  /* COSAS QUE SE MUEVEN */
  // letrero de abierto que parpadea sobre el camión + flecha
  const ne=new Lote(1);ne.cuadro(1.5,.66,'#ffffff',12.34,6.45,2.72,PI,reg(0,720,340,150));const mN=new T.MeshBasicMaterial({map:letr,vertexColors:true,side:T.DoubleSide});ne.malla(mN,E,{recibe:false});
  // guirnaldas de focos: cada una cuelga de dos puntos y se mece sobre ese eje
  const guir=[],mB=new T.MeshBasicMaterial({vertexColors:true,toneMapped:false}),FC=v(['#ffe27a','#ff8a5a','#fff6d8','#6fe0ff'],['#ffd23c','#ff4fb0','#3fe8ff','#b06aff'],['#ffdf9a','#ffd48a','#ffe9bf','#ffd48a']);
  const cuelga=(A,B,n,fl)=>{const a=new T.Vector3(...A),d=new T.Vector3(...B).sub(a),l=d.length(),g=new Lote(1),h=new Lote(1),y=x=>-fl*4*x/l*(1-x/l);for(let i=0;i<n;i++){const p=l*i/n,q=l*(i+1)/n,m=(p+q)/2;g.tubo([p,0,y(p)],[q,0,y(q)],.018,v('#4a4458','#2a2350','#33302e'),3);const c=FC[i%4];g.cil(.03,.03,.1,'#33303f',m,0,y(m)-.1,{n:5,deg:0});g.bola(noche?.1:.085,c,m,0,y(m)-.17,{n:7,m:5,deg:0});if(noche)for(const b of[0,PI/2])h.pon(new T.PlaneGeometry(.95,.95),c,m,0,y(m)-.17,{rx:-.8+b,uv:true,deg:0})}
    const G=new T.Group();G.position.copy(a);G.rotation.z=Math.atan2(d.y,d.x);G.rotation.order='ZYX';g.malla(mB,G,{recibe:false});if(noche)h.malla(mH,G,{recibe:false,orden:4});E.add(G);guir.push(G)};
  const mH=noche?new T.MeshBasicMaterial({map:halo,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.55,side:T.DoubleSide}):null;
  cuelga([14.95,8.4,4.75],[14.95,-8.4,4.75],22,.55);cuelga([11.7,7.9,5.7],[-12.5,7.9,5.7],24,1);if(cal){cuelga([11.7,-7.9,5.7],[-12.5,-7.9,5.7],24,1);cuelga([-14.5,7.7,4.3],[-14.5,-7.7,4.3],16,.7)}
  // banderas en la reja: una sola malla que ondea
  const bg=new Lote(1);for(const[x,y]of[[11.9,-4.55],[11.9,3.1]]){const g=new T.PlaneGeometry(1.25,.6,8,1),U=g.attributes.uv,q=reg(340,720,340,150);for(let i=0;i<U.count;i++)U.setXY(i,q[0]+(q[2]-q[0])*U.getX(i),q[1]+(q[3]-q[1])*U.getY(i));g.rotateX(PI/2);g.rotateZ(-PI/2);g.translate(0,-.625,0);bg.pon(g,'#ffffff',x,y,2.5,{uv:true,deg:0})}
  const mBa=bg.malla(noche?new T.MeshBasicMaterial({map:letr,side:T.DoubleSide,color:'#d8d0ff'}):K.mat('#ffffff',{map:letr,lados:true,rough:.8}),E,{recibe:false}),bP=mBa.geometry.attributes.position,bx=Float32Array.from({length:bP.count},(_,i)=>bP.getX(i)),bd=Float32Array.from({length:bP.count},(_,i)=>(bP.getY(i)>0?3.1:-4.55)-bP.getY(i));bP.setUsage(T.DynamicDrawUsage);
  // vapor de la cocina
  const nV=cal?14:7,vg=new T.BufferGeometry(),vp=new Float32Array(nV*3),vc=new Float32Array(nV*4),vo=Array.from({length:nV},(_,i)=>[13.75,6.4,2.95,i/nV]);vg.setAttribute('position',new T.BufferAttribute(vp,3));vg.setAttribute('color',new T.BufferAttribute(vc,4));
  const va=new T.Points(vg,new T.PointsMaterial({map:halo,size:1,transparent:true,depthWrite:false,vertexColors:true,color:v('#ffffff','#c8a8ff','#fff0e0')}));va.frustumCulled=false;va.renderOrder=3;E.add(va);
  // luces falsas y reflejos en el piso brilloso
  let mG=null;if(noche){
    luz(9.6,0,6.5,3.2,'#6a4a1a');luz(9.4,-.95,4.6,1,'#7a5210');luz(9.4,.95,4.6,1,'#0f7a68');   // el marcador se refleja
    luz(9.2,-5.6,6,2,'#7a1460');luz(8.6,7,6,1.2,'#127a4a');luz(0,0,20,11,'#1c1a40');for(let i=0;i<7;i++)luz(8.6+al(-.4,.4),-6+i*2,4.2,.45,['#6a3a10','#6a1450','#0c5a72'][i%3]);
    luz(XM-.08,0,3.6,18,'#1c0a30',2.2,{ry:-PI/2});for(const[y,c]of[[5,'#5c1a48'],[-5,'#0f4a66']])luz(13,y,6,8,c);
    luz(18.5,-1.5,6,11,'#14505c',15,{ry:-PI/2});for(const[x,c]of[[5,'#7a1450'],[-1,'#0f6a80']])gl.pon(new T.PlaneGeometry(6,3),c,x,12.8,3.5,{rx:PI/2,uv:true,deg:0});luz(5,10.6,5,4.5,'#5a1040');luz(-1,10.6,5,4.5,'#0c4a5c');
    mG=new T.MeshBasicMaterial({map:halo,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide});gl.malla(mG,E,{recibe:false,orden:1})}
  br.malla(mB,E,{recibe:false});
  // gente suelta en las bancas y la acera
  gente.push([5.6,6.65,.48,-PI/2],[-5.3,-6.95,.48,PI/2],[-4.6,-6.95,.48,PI/2]);const pu=K.publico(gente);

  const cN=new T.Color();let fie=0;
  return{tick(t,dt,info){
    const f=info.fiesta||0;fie+=(f-fie)*.1;pu.tick(t,f);
    const k=info.pts[0]+'-'+info.pts[1]+'-'+info.sets[0]+'-'+info.sets[1]+'-'+info.set;if(k!==clave){clave=k;pintaM(info.pts,info.sets,info.set)}
    for(let i=0;i<guir.length;i++)guir[i].rotation.x=Math.sin(t*1.1+i*1.7)*.13+Math.sin(t*2.3+i)*.03;
    const b=(Math.sin(t*3)>-.55||Math.sin(t*23)>.5?1:.35)+fie*.25*Math.sin(t*18);mN.color.copy(cN.setScalar(b));
    if(mG)mG.color.setScalar(1+fie*.45*Math.sin(t*14)+.05*Math.sin(t*2.1));if(mH)mH.opacity=.55+fie*.3*Math.sin(t*16);
    for(let i=0;i<bx.length;i++)bP.setX(i,bx[i]+Math.sin(bd[i]*5-t*6)*.13*bd[i]);bP.needsUpdate=true;
    for(let i=0;i<nV;i++){const o=vo[i],q=(t*.22+o[3])%1;vp[i*3]=o[0]+Math.sin(t+i*2)*.12*q-q*.3;vp[i*3+1]=o[1]+Math.cos(t*.8+i)*.15*q;vp[i*3+2]=o[2]+q*1.7;vc[i*4]=vc[i*4+1]=vc[i*4+2]=1;vc[i*4+3]=Math.sin(q*PI)*.32}
    vg.attributes.position.needsUpdate=vg.attributes.color.needsUpdate=true}}}
// ruido suave que se repite, para el relieve del asfalto
function semillaRuido(n,r){const a=Float32Array.from({length:n*n},()=>r()),b=Float32Array.from({length:256},()=>r());return(x,y)=>{const u=x/8,w=y/8,i=u|0,j=w|0,f=u-i,g=w-j,q=(p,s)=>b[(p%16)*16+s%16];return a[y*n+x]*.6+(q(i,j)*(1-f)+q(i+1,j)*f)*(1-g)+(q(i,j+1)*(1-f)+q(i+1,j+1)*f)*g}}
