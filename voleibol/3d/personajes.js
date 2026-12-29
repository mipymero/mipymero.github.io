// Jugadores: un cuerpo compartido con 13 huesos; la ropa se pinta en la tarjeta gráfica según el punto del cuerpo.
import*as T from'three';
import{cuerpo}from'./cuerpo.js';import{cabeza,pelo,cinta,cara}from'./cabeza.js';import{huesos,REPOSO,HUESO}from'./huesos.js';import{GRAD,GRADS}from'./comun.js';
const CU={},inv=huesos(REPOSO).map(h=>pasa(new T.Matrix4(),h).invert());
function pasa(m,[X,Y,Z,O]){return m.set(X[0],Y[0],Z[0],O[0],X[1],Y[1],Z[1],O[1],X[2],Y[2],Z[2],O[2],0,0,0,1)}
function numero(n,col){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.font="400 84px 'Dela Gothic One','M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#0000003a';g.strokeText(n,64,70);g.fillStyle=col;g.fillText(n,64,70);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
const BORDE=`float bo_=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),3.);outgoingLight+=diffuseColor.rgb*uMin+uBorde*bo_*vec3(.55,.68,.9)*(.35+diffuseColor.rgb);\n#include <opaque_fragment>`;
export function tela(est,E,o={}){
  const m=est==='hibrido'?new T.MeshToonMaterial({gradientMap:GRADS,...o}):est==='arcade'?new T.MeshStandardMaterial({roughness:.42,...o}):new T.MeshToonMaterial({gradientMap:GRAD,...o});
  const u=m.userData.u={uBorde:{value:E.borde},uMin:{value:E.min}};m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);s.fragmentShader='uniform float uBorde,uMin;\n'+s.fragmentShader.replace('#include <opaque_fragment>',BORDE)};return m}
function ropa(est,E,p,e,arena,num){
  const m=tela(est,E),b=m.onBeforeCompile,C=c=>({value:new T.Color(c)}),lib=p.rol==='LIB',u={uCam:C(lib?e.lib:e.cam),uSho:C(e.sho),uPiel:C(p.piel),uZap:C(e.id?'#ffd23c':'#e2263c'),uRaya:C(lib?e.cam:e.id?'#ffd23c':'#ffffff'),uNum:{value:num},uArena:{value:arena?1:0}};
  m.onBeforeCompile=s=>{b(s);Object.assign(s.uniforms,u);
    s.vertexShader='attribute vec2 zona;varying vec3 vR;varying vec2 vZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vZ=zona;');
    s.fragmentShader='uniform vec3 uCam,uSho,uPiel,uZap,uRaya;uniform sampler2D uNum;uniform float uArena;varying vec3 vR;varying vec2 vZ;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec3 c=uPiel;float z=vR.z,t=vZ.y,ay=abs(vR.y);
    if(abs(vZ.x)<.5){
      c=uCam;float ra=length(vec2(vR.y,vR.x*.95-.012));     // cuello redondo
      if(uArena>.5&&ay>.155+.06*smoothstep(1.3,1.18,z)&&z>1.2)c=uPiel;            // sin mangas en la playa
      float cu=ra-(z-1.43)*.75;if(z>1.36){if(cu<.066)c=uPiel;else if(cu<.082)c=uRaya;}
      if(z<1.27&&z>.955&&abs(atan(vR.x,ay))<.2&&uArena<.5)c=uRaya;                   // franja del costado
      vec2 q=vR.x<0.?vec2(.5-vR.y/.27,(z-1.13)/.27):vec2(.5+vR.y/.17,(z-1.2)/.17);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){vec4 n=texture2D(uNum,q);c=mix(c,n.rgb/max(n.a,.001),n.a);}
      if(z<.955)c=uRaya*.94;if(z<.94)c=uSho*(z<.88?mix(.75,1.,smoothstep(.0,.02,ay)):1.);
    }else if(vZ.x>0.){
      if(uArena<.5){if(t<.27)c=uCam;if(t>.235&&t<.27)c=uRaya;}else if(t<.02)c=uCam;
      if(t>.93&&t<.97&&uArena<.5)c=uRaya;
    }else{
      if(t<(uArena>.5?.215:.245))c=uSho*mix(.62,1.,smoothstep(.0,.028,ay));if(t>(uArena>.5?.2:.228)&&t<(uArena>.5?.215:.245))c=uCam;
      if(uArena<.5){if(t>.44&&t<.565)c=vec3(.045,.04,.06);if(t>.77)c=vec3(.95);if(t>.79&&t<.81)c=uCam;if(z<.108)c=uZap;if(z<.108&&z>.062&&vR.x>-.02&&abs(fract(vR.x*17.)-.5)<.17)c=vec3(.97);if(z<.028)c=vec3(.95);}
    }
    diffuseColor.rgb=c;`)};return m}
export class Jugador3D{
  constructor(K,p,e,arena){
    const est=this.est=K.est,E=K.E,k=arena?'a':'s';this.g=new T.Group();this.p=p;this.usados=[];
    const geo=CU[k+(est==='arcade')+K.cal+(p.fem?'f':'')]??=cuerpo(arena,(est==='arcade'?1.22:1.08)*(p.fem?.92:1),K.cal,p.fem),num=numero(p.num,p.rol==='LIB'&&e.id?'#1a1420':'#ffffff'),mr=ropa(est,E,p,e,arena,num);
    this.h=HUESO.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;this.g.add(b);return b});
    const m=new T.SkinnedMesh(geo,mr);m.bind(new T.Skeleton(this.h,inv),new T.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.g.add(m);this.m=m;
    const cm=cara(p,est),mc=tela(est,E,{map:cm}),mp=tela(est,E,{color:p.pc,side:T.DoubleSide});this.cab=new T.Group();this.cab.quaternion.setFromRotationMatrix(new T.Matrix4().set(0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1));this.cab.scale.setScalar(E.cab);
    for(const[g,x]of[[cabeza(),mc],[pelo(p.est),mp],...(p.est===5?[[cinta(),tela(est,E,{color:'#1f5fd0',side:T.DoubleSide})]]:[])]){const q=new T.Mesh(g,x);q.castShadow=true;q.receiveShadow=x===mc;q.frustumCulled=false;this.cab.add(q);this.usados.push(x)}
    this.h[2].add(this.cab);this.usados.push(mr,num,cm);this.ojo=[0,0];this.g.matrixAutoUpdate=false;K.escena.add(this.g)}
  pon(J,x,y,z,cara_,k,bx,by,bz,dt){
    // la cabeza sigue a la pelota
    const d=Math.hypot(bx-x,by-y),a=((Math.atan2(by-y,bx-x)-cara_+Math.PI*3)%(Math.PI*2))-Math.PI,g=Math.max(-1.05,Math.min(1.05,a)),v=Math.max(-.35,Math.min(.95,(bz-z-1.7*k)/Math.max(d,.5))),f=Math.min(1,dt*9);this.ojo[0]+=(g-this.ojo[0])*f;this.ojo[1]+=(v-this.ojo[1])*f;
    const H=huesos(J,this.ojo,J.pi[2]>.12&&J.pd[2]>.12?.8:0);H.forEach((h,i)=>{pasa(this.h[i].matrix,h);this.h[i].matrixWorldNeedsUpdate=true});
    const c=Math.cos(cara_)*k,s=Math.sin(cara_)*k;this.g.matrix.set(c,-s,0,x, s,c,0,y, 0,0,k,z, 0,0,0,1);this.g.matrixWorldNeedsUpdate=true}
  // retrato para la viñeta: de frente, con otro gesto y sin sombras; devuelve cómo deshacerlo
  posa(J,x,y,ang,k,cx,cy,cz,ge){
    const o=[...this.ojo],m=this.g.matrix.clone(),hs=this.h.map(h=>h.matrix.clone()),c=this.cab.children[0].material,ma=c.map,nu=cara(this.p,this.est,ge),som=[];this.g.traverse(q=>{if(q.isMesh){som.push([q,q.receiveShadow]);q.receiveShadow=false}});
    this.pon(J,x,y,0,ang,k,cx,cy,cz,1);c.map=nu;
    return()=>{c.map=ma;nu.dispose();som.forEach(([q,v])=>q.receiveShadow=v);this.ojo=o;this.g.matrix.copy(m);this.g.matrixWorldNeedsUpdate=true;this.h.forEach((h,i)=>{h.matrix.copy(hs[i]);h.matrixWorldNeedsUpdate=true})}}
  quita(){this.g.removeFromParent();this.usados.forEach(q=>q.dispose());this.m.skeleton.dispose()}
}
