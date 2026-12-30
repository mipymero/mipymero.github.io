// Piezas comunes a los tres escenarios. Unidades: metros. x = largo de la cancha (la net en x=0, los rivales en x>0), y = ancho, z = arriba.
import*as T from'three';
/* ESTILOS: el mismo juego con tres acabados. K.est dice cuál. */
export const ESTILOS={
 anime:{nom:'Anime',luz:2.5,amb:1.75,sat:1.06,borde:.3,cab:1,tono:T.NoToneMapping,exp:1},
 arcade:{nom:'Arcade',luz:2.5,amb:1.25,sat:1.25,borde:.9,cab:1.3,tono:T.NoToneMapping,exp:1},          // brillante, contrastado, de noche con focos y neón
 hibrido:{nom:'Realista',luz:3.4,amb:1.1,sat:.95,borde:.22,cab:.93,tono:T.ACESFilmicToneMapping,exp:1.05},
 cine:{nom:'Cine',base:'hibrido',luz:4.3,amb:.8,sat:1,borde:.45,cab:.93,tono:T.ACESFilmicToneMapping,exp:1.02}}; // personajes anime, escenario más real
const rampa=v=>{const t=new T.DataTexture(new Uint8Array(v.flatMap(q=>[q,q,q,255])),v.length,1);t.minFilter=t.magFilter=T.NearestFilter;t.needsUpdate=true;return t};
export const GRAD=rampa([120,120,195,255,255]),GRADS=rampa(Array.from({length:32},(_,i)=>95+160*Math.pow(i/31,.8)|0));
export function semilla(s){return()=>(s=(s*16807)%2147483647)/2147483647}
export class Kit{
  constructor(escena,est,calidad,noche){this.escena=escena;const q=ESTILOS[est];this.est=q.base||est;this.cine=est==='cine';this.noche=est==='arcade'||!!noche;this.E={...q,min:this.noche?.34:.04};if(this.noche&&est!=='arcade')Object.assign(this.E,{luz:2.1,amb:.9,exp:q.tono===T.NoToneMapping?.9:.72});this.cal=calidad;this.mats=new Map();this.r=semilla(7)}   // calidad: 0 baja, 1 media, 2 alta
  // Material según el estilo. o: {map, normalMap, rough(0-1), metal, emi (color que brilla), alfa (transparente), lados (doble cara), vc (colores por vértice), plano (facetas)}
  mat(color='#ffffff',o={}){
    const k=color+JSON.stringify({...o,map:o.map?.uuid,normalMap:o.normalMap?.uuid});if(this.mats.has(k))return this.mats.get(k);
    const c=new T.Color(color),h={};c.getHSL(h);c.setHSL(h.h,Math.min(1,h.s*this.E.sat),h.l);
    const q={color:c,map:o.map||null,transparent:!!o.alfa,side:o.lados?T.DoubleSide:T.FrontSide,vertexColors:!!o.vc};let m;
    if(this.est==='anime')m=new T.MeshToonMaterial({...q,gradientMap:GRAD});
    else m=new T.MeshStandardMaterial({...q,roughness:o.rough??(this.est==='arcade'?.45:.85),metalness:o.metal??0,normalMap:o.normalMap||null,flatShading:!!o.plano});
    if(o.emi){m.emissive=new T.Color(o.emi);if(o.map&&o.emiMapa)m.emissiveMap=o.map;m.emissiveIntensity=o.fza??1}
    this.mats.set(k,m);return m}
  pon(geo,mat,x=0,y=0,z=0,o={}){const m=new T.Mesh(geo,typeof mat==='string'?this.mat(mat):mat);m.position.set(x,y,z);if(o.rx)m.rotation.x=o.rx;if(o.ry)m.rotation.y=o.ry;if(o.rz)m.rotation.z=o.rz;m.castShadow=!!o.sombra;m.receiveShadow=o.recibe??true;(o.en||this.escena).add(m);return m}
  caja(w,d,h,mat,x,y,z,o){return this.pon(new T.BoxGeometry(w,d,h),mat,x,y,z+h/2,o)}      // w en x, d en y, h en z; z = base
  cil(r1,r2,h,mat,x,y,z,o={}){const g=new T.CylinderGeometry(r2,r1,h,o.n||12);g.rotateX(Math.PI/2);return this.pon(g,mat,x,y,z+h/2,o)}   // parado; r1 abajo, r2 arriba
  piso(x0,x1,y0,y1,mat,z=0,o){return this.pon(new T.PlaneGeometry(x1-x0,y1-y0),mat,(x0+x1)/2,(y0+y1)/2,z,o)}
  // textura pintada en un canvas: fn(g,w,h). rep=[u,v] para repetir
  tela(w,h,fn,rep){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'),w,h);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=8;if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(...rep)}return t}
  // líneas de la cancha (medio largo L, medio ancho W); ataque: también las de 3 m
  lineas(L,W,color,ataque){const m=this.mat(color),e=.05,z=.012;for(const y of[-W,W])this.piso(-L-e/2,L+e/2,y-e/2,y+e/2,m,z);for(const x of ataque?[-L,-3,3,L]:[-L,L])this.piso(x-e/2,x+e/2,-W,W,m,z)}
  /* Público: puntos=[[x,y,z,giro]]. Muchas personas en una sola llamada de dibujo; se mueven solas y brincan cuando info.fiesta sube a 1. */
  publico(puntos,colores=['#ff6a1f','#ffd23c','#1f5fd0','#e2263c','#fffdf6','#0f8a55','#1f9bb0']){
    const pz=[],col=[],tr=(g,c)=>{const n=g.toNonIndexed(),P=n.attributes.position,N=n.attributes.normal;for(let i=0;i<P.count;i++){pz.push([P.getX(i),P.getY(i),P.getZ(i),N.getX(i),N.getY(i),N.getZ(i)]);col.push(...c)}};
    const cu=new T.CapsuleGeometry(.2,.34,3,8);cu.rotateX(Math.PI/2);cu.scale(.8,1.1,1);cu.translate(0,0,.36);tr(cu,[1,0,0]);
    const ca=new T.SphereGeometry(.135,10,8);ca.translate(.02,0,.86);tr(ca,[0,1,0]);const pe=new T.SphereGeometry(.15,10,6,0,6.283,0,1.7);pe.rotateX(Math.PI/2);pe.translate(-.02,0,.88);tr(pe,[0,0,1]);
    for(const s of[-1,1]){const b=new T.CapsuleGeometry(.05,.3,2,5);b.rotateX(Math.PI/2);b.translate(.08,s*.25,.42);tr(b,[1,0,0])}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pz.flatMap(v=>v.slice(0,3)),3));g.setAttribute('normal',new T.Float32BufferAttribute(pz.flatMap(v=>v.slice(3)),3));g.setAttribute('parte',new T.Float32BufferAttribute(col,3));
    const n=puntos.length,PI_=['#f2c39b','#d99a6c','#a86b42','#7a4a2c'],PE=['#1c1418','#3a2417','#6b3d1e','#17131a','#c79a4a'],ap=new Float32Array(n*3),ah=new Float32Array(n*3),fa=new Float32Array(n),q=new T.Color();
    const base=this.est==='anime'?new T.MeshToonMaterial({gradientMap:GRAD}):new T.MeshStandardMaterial({roughness:.8}),u={uT:{value:0},uF:{value:0}};
    base.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.vertexShader='attribute vec3 parte;attribute vec3 piel_;attribute vec3 pelo_;attribute float fase_;uniform float uT,uF;varying vec3 vC;\n'+s.vertexShader.replace('#include <begin_vertex>','vec3 transformed=position;transformed.z+=abs(sin(uT*7.+fase_*6.28))*.3*uF+sin(uT*1.6+fase_*6.28)*.015;transformed.y+=sin(uT*1.1+fase_*9.)*.02;vC=instanceColor*parte.x+piel_*parte.y+pelo_*parte.z;');
      s.fragmentShader='varying vec3 vC;\n'+s.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb=vC;')};
    const m=new T.InstancedMesh(g,base,n),M=new T.Matrix4(),R=new T.Matrix4();
    puntos.forEach((p,i)=>{const k=.92+this.r()*.16;M.makeTranslation(p[0],p[1],p[2]).multiply(R.makeRotationZ(p[3]||0)).multiply(new T.Matrix4().makeScale(k,k,k));m.setMatrixAt(i,M);m.setColorAt(i,q.set(colores[this.r()*colores.length|0]));q.set(PI_[this.r()*4|0]).toArray(ap,i*3);q.set(PE[this.r()*5|0]).toArray(ah,i*3);fa[i]=this.r()});
    g.setAttribute('piel_',new T.InstancedBufferAttribute(ap,3));g.setAttribute('pelo_',new T.InstancedBufferAttribute(ah,3));g.setAttribute('fase_',new T.InstancedBufferAttribute(fa,1));m.frustumCulled=false;this.escena.add(m);
    return{tick(t,f){u.uT.value=t;u.uF.value+=(f-u.uF.value)*.08}}}
  // cielo: degradado de arriba a horizonte
  cielo(arriba,abajo,mas){this.escena.background=this.tela(16,512,(g,w,h)=>{const d=g.createLinearGradient(0,0,0,h);d.addColorStop(0,arriba);d.addColorStop(1,abajo);g.fillStyle=d;g.fillRect(0,0,w,h);mas&&mas(g,w,h)})}
  // sol o foco principal, con sombra que cubre la cancha
  sol(x,y,z,color='#ffffff',k=1){if(this.cine&&!this.noche){x*=1.3;y*=1.25;z*=.62;color='#'+new T.Color(color).lerp(new T.Color('#ff9a4a'),.45).getHexString()}   // luz baja y cálida, sombras largas
    const l=new T.DirectionalLight(color,this.E.luz*k);l.position.set(x,y,z);l.castShadow=true;const s=l.shadow,c=s.camera;c.left=c.bottom=-13;c.right=c.top=13;c.near=1;c.far=60;s.mapSize.set(...[[1024,1024],[1536,1536],[2048,2048]][this.cal]);s.bias=-.0006;s.normalBias=.045;s.radius=this.est==='anime'?1.5:4;this.escena.add(l,l.target);return l}
  ambiente(cielo,suelo,k=1){const l=new T.HemisphereLight(cielo,suelo,this.E.amb*k);l.position.set(0,0,1);this.escena.add(l);return l}
}
