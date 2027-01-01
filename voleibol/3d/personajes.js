// Jugadores: un cuerpo compartido con 13 huesos; la ropa se pinta en la tarjeta gráfica según el punto del cuerpo.
import*as T from'three';
import{cuerpo,CORTE}from'./cuerpo.js';import{cabeza,pelo,cinta,cara}from'./cabeza.js';import{huesos,manos,agarre,alcanza,REPOSO,HUESO}from'./huesos.js';import{GRAD,GRADS}from'./comun.js';import*as MO from'./modelo.js';
const CU={},IN={},inv=g=>IN[g]??=(()=>{const h=huesos(REPOSO);return h.concat(manos(h,[[0,0,0],[0,0,0]],g)).map(h=>pasa(new T.Matrix4(),h).invert())})();
function pasa(m,[X,Y,Z,O]){return m.set(X[0],Y[0],Z[0],O[0],X[1],Y[1],Z[1],O[1],X[2],Y[2],Z[2],O[2],0,0,0,1)}
function numero(n,col){const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');g.font="400 84px 'Dela Gothic One','M PLUS Rounded 1c',sans-serif";g.textAlign='center';g.textBaseline='middle';g.lineWidth=9;g.lineJoin='round';g.strokeStyle='#0000003a';g.strokeText(n,64,70);g.fillStyle=col;g.fillText(n,64,70);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t}
// Acabado de los personajes: sombras con color (frías en la tela, tibias en la piel) y un filo de luz por arriba y por los lados.
// luz de dibujo: solo luz o sombra, con el borde de la sombra limpio; la sombra es del mismo color, más oscura y con tinte
const CEL=`float so_=dot(outgoingLight,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)));float ce_=smoothstep(UMB,UMB+.05,so_);outgoingLight=diffuseColor.rgb*mix(TINTE,vec3(1.),ce_);
  vec3 vd_=normalize(vViewPosition);float bo_=smoothstep(.62,.7,1.-clamp(dot(vd_,normal),0.,1.))*smoothstep(.1,.5,normal.y);outgoingLight+=diffuseColor.rgb*bo_*.12;outgoingLight*=1.2;\n#include <opaque_fragment>`;
// línea fina en el filo de cada mechón
const LINPELO='{float d_=vH.y-abs(vH.x);outgoingLight=mix(vec3(.012,.008,.016),outgoingLight,vH.y<=0.||uLin<.5?1.:.12+.88*smoothstep(.0007,.0016,d_));}\n';
const BORDE=`float so_=dot(outgoingLight,vec3(.33))/max(.02,dot(diffuseColor.rgb,vec3(.33)));outgoingLight*=mix(TINTE,vec3(1.),smoothstep(.12,.55,so_));
  vec3 vd_=normalize(vViewPosition);float bo_=pow(1.-clamp(dot(vd_,normal),0.,1.),2.6),ar_=.35+.65*smoothstep(-.35,.6,normal.y);outgoingLight+=diffuseColor.rgb*uMin+uBorde*bo_*ar_*vec3(.75,.82,1.)*(.45+diffuseColor.rgb*1.1);\n#include <opaque_fragment>`;
export function tela(est,E,o={},x={}){       // x: {tinte, vert, frag} para lo propio de cada parte
  const m=est==='hibrido'?new T.MeshToonMaterial({gradientMap:GRADS,...o}):est==='arcade'?new T.MeshStandardMaterial({roughness:.42,...o}):new T.MeshToonMaterial({gradientMap:GRAD,...o});
  const u=m.userData.u={uBorde:{value:E.borde},uMin:{value:E.min}};m.customProgramCacheKey=()=>est+(x.k||'')+(x.cel?'cel':'')+(x.lin?'lin':'');if(x.cel)m.toneMapped=false;
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,u);if(x.vert)s.vertexShader='varying vec3 vL;\n'+(x.lin?'varying vec2 vH;\n':'')+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvL=position;'+(x.lin?'vH=uv;':'')+(x.k==='pelo'?'transformed+=uMov*max(0.,length(position)-.125);':'')).replace('void main','uniform vec3 uMov;\nvoid main');
    s.fragmentShader='uniform float uBorde,uMin;\n'+(x.vert?'varying vec3 vL;\n':'')+(x.lin?'uniform float uLin;varying vec2 vH;\n':'')+s.fragmentShader.replace('#include <opaque_fragment>',(x.cel?CEL:(x.frag||'')+BORDE).replaceAll('UMB',(x.um||1.05).toFixed(3)).replace('#include <opaque_fragment>',(x.lin?LINPELO:'')+'#include <opaque_fragment>').replace('TINTE',(x.cel&&x.som)||x.tinte||'vec3(1.)'))};return m}
const TIPIEL='vec3(1.12,.9,.88)',TIPELO='vec3(.86,.88,1.15)';
// brillo del pelo en aro, quebrado como en los dibujos
const HALO=`{float an_=atan(vL.y,vL.x),zz_=.092+.012*sin(an_*13.)+.006*sin(an_*31.);float h_=smoothstep(.017,.004,abs(vL.z-zz_))*smoothstep(.0,.45,normal.y+.35);outgoingLight+=(diffuseColor.rgb*1.5+vec3(.075,.08,.11))*h_*.05;}\n`;
const C_=c=>({value:new T.Color(c)});
function ropa(est,E,p,e,arena,num,fem){
  const m=tela(est,E,{},{tinte:'mix(vec3(.82,.86,1.16),vec3(1.12,.9,.88),pi_)',k:'ropa'}),b=m.onBeforeCompile,lib=p.rol==='LIB',ac=lib?e.cam:e.id?e.lib||'#ffd23c':e.cam===e.sho&&e.lib||'#ffffff',u={uCam:C_(lib?e.lib:e.cam),uSho:C_(e.sho),uPiel:C_(p.piel),uZap:C_(e.id?'#f2f2f5':'#f6f6fa'),uZa2:C_(lib?e.lib:e.cam),uRaya:C_(ac),uNum:{value:num},uArena:{value:arena?1:0}};
  m.onBeforeCompile=s=>{b(s);Object.assign(s.uniforms,u);
    s.vertexShader='attribute vec3 zona;varying vec3 vR,vZ;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;vZ=zona;');
    s.fragmentShader='uniform vec3 uCam,uSho,uPiel,uZap,uZa2,uRaya;uniform sampler2D uNum;uniform float uArena;varying vec3 vR,vZ;float pi_=0.;\n'+s.fragmentShader.replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
    if(pi_<.5){float w_=0.;if(abs(vZ.x)<.5)w_=vR.z>.9?.5*smoothstep(1.3,1.,vR.z)+.12:.3;else if(vZ.x>0.)w_=.22;else w_=.35;       // pliegues de la tela
      float q_=vR.z*46.+abs(vR.y)*34.+vR.x*22.+sin(vR.z*21.+vR.y*17.)*1.6;normal=normalize(normal+w_*.3*vec3(cos(q_)*.5,cos(q_),0.));}`).replace('#include <color_fragment>',`
    vec3 c=uPiel;pi_=1.;vec2 dx_=dFdx(vR.yz),dy_=dFdy(vR.yz);float z=vR.z,t=vZ.y,ay=abs(vR.y),tm=${CORTE.manga.toFixed(3)};
    #define TELA(k) {c=k;pi_=0.;}
    if(abs(vZ.x)<.5){
      float ra=length(vec2(vR.y,vR.x*1.02+.012)),zc=1.497-vR.x*.42;
      if(z>.884){
        TELA(uCam)
        float la=abs(atan(vR.x+.01,ay));if(la<.17-.2*(z-.9)&&z<1.27)c=uRaya;       // panel del costado
        if(z<.905)c=uRaya;
        if(uArena>.5){if((ay>.125+.05*smoothstep(1.3,1.18,z)&&z>1.2)||ra<.1&&z>1.42-vR.x*.7){c=uPiel;pi_=1.;}}
        else{if(ra<.1&&z>zc+.008){c=uPiel;pi_=1.;}else if(ra<.112&&z>zc-.021)c=uRaya;}
        vec2 q=vR.x<0.?vec2(.5-vR.y/.3,(z-1.09)/.3):vec2(.5+vR.y/.17,(z-1.2)/.17);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&pi_<.5){vec4 n=textureGrad(uNum,q,dx_*(vR.x<0.?vec2(-3.33,3.33):vec2(5.88)),dy_*(vR.x<0.?vec2(-3.33,3.33):vec2(5.88)));c=mix(c,n.rgb/max(n.a,.001),n.a);}
      }else TELA(uSho)
    }else if(vZ.x>0.){
      if(uArena<.5){if(t<tm+.006){TELA(uCam)if(t>.13+.09*sin(atan(vR.x,z-1.3)*1.)+0.&&t<tm-.05)c=mix(uCam,uCam*.72,.0);if(t>tm-.042)c=uRaya;if(t>tm-.018)c=uCam*.8;}}else if(t<.0){TELA(uCam)}
      if(t>.925&&t<.99&&uArena<.5)TELA(uRaya)
    }else{
      float ts=uArena>.5?.225:.268;
      if(t<ts){TELA(uSho)float la=abs(atan(vR.x-.0,(ay-.09)));if(la<.2)c=uRaya;if(t>ts-.012)c=uCam;}
      if(uArena<.5){if(t>.433&&t<.572)TELA(vec3(.045,.04,.06))if(t>.8){TELA(vec3(.95))if(t<.815)c=uCam;}
        if(z<.13&&t>.8){c=uZap;if(vR.x<-.03||(vR.x>.12&&z<.075))c=uZa2;if(vR.x>.02&&vR.x<.1&&z>.075&&abs(fract(vR.x*42.)-.5)<.2)c=vec3(.25);if(abs(z-.06-vR.x*.35)<.009&&vR.x>-.03&&vR.x<.1)c=uZa2;if(z<.042)c=vec3(.97);}}
    }
    c=max(c,vec3(.02,.021,.03));c*=mix(pi_>.5?vec3(.6,.42,.4):vec3(.42,.44,.6),vec3(1.),smoothstep(0.,.85,vZ.z));
    diffuseColor.rgb=c;`)};return m}
// la mitad del giro de la mano la hace el antebrazo, como en una persona
function muneca([X,Y,Z,O],m,g0){const d=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],g=Math.atan2(-d(m[0],Z),d(m[0],X)),e=((g-g0+Math.PI*3)%(Math.PI*2))-Math.PI,a=g0+e/2,c=Math.cos(a),s=Math.sin(a);return[X.map((v,i)=>v*c-Z[i]*s),Y,X.map((v,i)=>v*s+Z[i]*c),O]}
// huesos auxiliares del hombro: medio giro, y brazo entero sin torsión
const hA=new T.Matrix4(),hB=new T.Matrix4(),q0=new T.Quaternion(),q1=new T.Quaternion(),q2=new T.Quaternion(),vA=new T.Vector3(),vB=new T.Vector3();
function hombros(H){
  const r=[[],[]];for(let l=0;l<2;l++){pasa(hA,H[1]);hB.copy(hA).multiply(MO.COLG[l]);q0.setFromRotationMatrix(hB);const b=H[3+l],e=Math.hypot(...b[1]),su=Math.max(0,Math.min(1,.5+b[1][2]/e*.7)),an=1-.2*su;      // su: cuánto lo levantó; la manga se ciñe al brazo
    vA.set(0,1,0).applyQuaternion(q0);vB.set(...b[1]).divideScalar(e);
    q1.setFromUnitVectors(vA,vB).multiply(q0);q2.copy(q0).slerp(q1,.5);[[q2,(1+e)/2,1],[q1,e,an]].forEach(([q,k,w],j)=>{hA.makeRotationFromQuaternion(q);const m=hA.elements;r[j].push([[m[0]*w,m[1]*w,m[2]*w],[m[4]*k,m[5]*k,m[6]*k],[m[8]*w,m[9]*w,m[10]*w],b[3]])})}
  return[...r[0],...r[1]]}
export class Jugador3D{
  constructor(K,p,e,arena){
    const est=this.est=K.est,E=K.E,k=arena?'a':'s';this.g=new T.Group();this.p=p;this.usados=[];if(MO.hay()){this.deModelo(K,p,e,arena);return}
    const mg=this.mg=(est==='arcade'?1.25:1.1)*(p.fem?.9:1),geo=CU[k+(est==='arcade')+K.cal+(p.fem?'f':'')]??=cuerpo(arena,mg,K.cal,p.fem),num=numero(p.num,p.rol==='LIB'&&e.id?'#1a1420':'#ffffff'),mr=ropa(est,E,p,e,arena,num);
    this.h=HUESO.map(()=>{const b=new T.Bone();b.matrixAutoUpdate=false;this.g.add(b);return b});
    const m=new T.SkinnedMesh(geo,mr);m.bind(new T.Skeleton(this.h,inv(mg)),new T.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.g.add(m);this.m=m;
    const cm=cara(p,est),mc=tela(est,E,{map:cm},{tinte:TIPIEL,k:'cara'}),mp=tela(est,E,{color:p.pc,side:T.DoubleSide,vertexColors:true},{tinte:TIPELO,k:'pelo',vert:1,frag:HALO});mp.userData.u.uMov=this.mov={value:new T.Vector3()};this.cab=new T.Group();this.cab.quaternion.setFromRotationMatrix(new T.Matrix4().set(0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1));this.cab.scale.setScalar(E.cab*(p.fem?1.0:1.03));
    for(const[g,x]of[[cabeza(p.fem?0:1),mc],[pelo(p.est),mp],...(p.est===5?[[cinta(),tela(est,E,{color:p.rol==='LIB'?e.lib:e.cam,side:T.DoubleSide})]]:[])]){const q=new T.Mesh(g,x);q.castShadow=true;q.receiveShadow=x===mc;q.frustumCulled=false;this.cab.add(q);this.usados.push(x)}
    this.h[2].add(this.cab);this.usados.push(mr,num,cm);this.caras={0:cm};this.fin(K,p)}
  fin(K,p){this.ge=0;this.v=[0,0,0];this.an=1+Math.max(-.04,Math.min(p.rol==='CEN'?.05:0,((p.h||1.86)-1.86)*.4));this.ojo=[0,0];this.g.matrixAutoUpdate=false;K.escena.add(this.g)}
  // el jugador hecho del modelo de verdad 
  deModelo(K,p,e,arena){
    const est=this.est,E=K.E,num=numero(p.num,p.rol==='LIB'&&e.id?'#1a1420':'#ffffff');this.mo=true;this.mg=1.1;this.uGe={value:new T.Vector4()};this.caras={};this.bordes=[];this.uAn={value:0};const cb=MO.tieneCab(p.cab),gr=p.gr??(p.rol==='CEN'?.4:0);
    this.h=Array.from({length:37},()=>{const b=new T.Bone();b.matrixAutoUpdate=false;this.g.add(b);return b});const mr=MO.piel(tela,est,E,p,e,arena,num,this.uGe,K.cal>0);const borde=(g,s,w,q_='1.')=>{if(!p.cel&&!p.lin)return;const q=new T.MeshBasicMaterial({color:'#17111a',side:T.BackSide,toneMapped:false});q.onBeforeCompile=h=>{h.uniforms.uAn=this.uAn;h.vertexShader='uniform float uAn;varying float vQ;\n'+h.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed+=normal*max('+w+',uAn'+(s?'*(skinIndex.x>10.5&&skinIndex.x<32.5?(skinIndex.x>12.5?.3:.6):1.)':'*1.3')+');vQ='+q_+';').replace('#include <project_vertex>','#include <project_vertex>\nvec4 lj_=projectionMatrix*vec4(mvPosition.xyz*(1.+.014/max(.1,-mvPosition.z)),1.);gl_Position.z=lj_.z/lj_.w*gl_Position.w;');h.fragmentShader='varying float vQ;\n'+h.fragmentShader.replace('#include <color_fragment>','if(vQ<.5)discard;')};q.customProgramCacheKey=()=>'borde'+w+q_;const b=s?new T.SkinnedMesh(g,q):new T.Mesh(g,q);if(s)b.bind(s.skeleton,s.bindMatrix);b.frustumCulled=false;(s?this.g:this.cab).add(b);this.bordes.push(b);this.usados.push(q)};
    const m=new T.SkinnedMesh(MO.malla(arena,p.fem,K.cal<2,cb),mr);m.bind(new T.Skeleton(this.h,MO.reposo(p.fem,gr,p.tipo)),new T.Matrix4());m.frustumCulled=false;m.castShadow=m.receiveShadow=true;this.g.add(m);this.m=m;borde(m.geometry,m,'.0026','1.-max(step(1.49,position.z)*step(abs(position.y),.13),step(.955,position.z)*step(position.z,1.05))');
    if(cb){const mc=MO.piel(tela,est,E,p,e,arena,num,this.uGe,K.cal>0,p.cab),q=new T.SkinnedMesh(MO.mallaCab(p.cab),mc);q.bind(m.skeleton,m.bindMatrix);q.frustumCulled=false;q.castShadow=q.receiveShadow=true;this.g.add(q);borde(q.geometry,m,'.0022','step(1.606,position.z)');this.usados.push(mc)}
    const mp=tela(est,E,{color:p.pc,side:T.DoubleSide,vertexColors:true},{tinte:TIPELO,k:'pelo',vert:1,frag:HALO,lin:p.cel||p.lin,cel:p.cel,som:'vec3(.5,.5,.6)'});mp.userData.u.uLin=this.uLin={value:1};mp.userData.u.uMov=this.mov={value:new T.Vector3()};this.cab=new T.Group();this.cab.quaternion.setFromRotationMatrix(new T.Matrix4().set(0,1,0,0, 0,0,1,0, 1,0,0,0, 0,0,0,1));const c=MO.TIPOS[p.tipo]?.ca||(p.fem?.965:MO.CABE);this.cab.scale.set(.875*c,.79*c,.875*c);
    for(const[g,x]of[[pelo(p.est),mp],...(p.est===5||p.cin?[[cinta(),tela(est,E,{color:p.cin||(p.rol==='LIB'?e.lib:e.cam),side:T.DoubleSide})]]:[])]){const q=new T.Mesh(g,x);q.castShadow=K.cal>0;q.frustumCulled=false;this.cab.add(q);if(x===mp)borde(g,null,'.0034');this.usados.push(x)}
    this.h[2].add(this.cab);this.usados.push(mr,num);this.fin(K,p)}
  // el contorno negro va siempre, con el mismo grueso en pantalla (an: metros que mide a esa distancia); las líneas de dentro del pelo, solo de cerca: de lejos se ensucian
  linea(v,an=0){if(!this.bordes)return;this.uAn.value=Math.min(.034,an);this.uLin.value=v?1:0}
  gesto(n,T_=256){if(n===this.ge)return;this.ge=n;if(this.mo){this.uGe.value.set(...MO.GES[n]);return}this.cab.children[0].material.map=this.caras[n]??=cara(this.p,this.est,n,T_)}
  pon(J,x,y,z,cara_,k,bx,by,bz,dt){if(this.mo&&this.p.tipo)J={...J,hom:MO.TIPOS[this.p.tipo].ho,bz:.86};
    // las puntas del pelo se quedan atrás cuando el cuerpo arranca, frena, salta o gira
    if(dt>0){const c=Math.cos(cara_),s=Math.sin(cara_),l=this.ul||[x,y,z,cara_],a=(((cara_-l[3]+Math.PI*3)%(Math.PI*2))-Math.PI)/dt,vx=(x-l[0])/dt,vy=(y-l[1])/dt,m=(v,q)=>Math.max(-q,Math.min(q,v)),t=[m(-(vx*c+vy*s)*.13,.75),m((vx*s-vy*c)*.13-a*.05,.6),m(-(z-l[2])/dt*.2,.8)],M=this.mov.value;this.ul=[x,y,z,cara_];
      t.forEach((q,i)=>{const h=Math.min(dt,.03);this.v[i]+=((q-M.getComponent(i))*170-this.v[i]*15)*h;M.setComponent(i,M.getComponent(i)+this.v[i]*h)})}
    // la cabeza sigue a la pelota
    const d=Math.hypot(bx-x,by-y),a=((Math.atan2(by-y,bx-x)-cara_+Math.PI*3)%(Math.PI*2))-Math.PI,g=Math.max(-1.05,Math.min(1.05,a)),v=Math.max(-.35,Math.min(.95,(bz-z-1.7*k)/Math.max(d,.5))),f=Math.min(1,dt*9);this.ojo[0]+=(g-this.ojo[0])*f;this.ojo[1]+=(v-this.ojo[1])*f;
    if(J.pa)J=alcanza(J,this.ojo,this.mg);
    const H=huesos(J,this.ojo,J.pi[2]>.12&&J.pd[2]>.12&&!(J.pu&&(J.pu[0]||J.pu[1]))?.8:0);const su_=this.mo?[]:null;H.push(...manos(H,agarre(J),this.mg,su_));if(this.mo){for(let l=0;l<2;l++)H.push(muneca(H[5+l],H[13+l*5],MO.GIRO0[l]));H.push(...su_);H.push(...hombros(H))}H.forEach((h,i)=>{pasa(this.h[i].matrix,h);this.h[i].matrixWorldNeedsUpdate=true});
    const c=Math.cos(cara_)*k,s=Math.sin(cara_)*k;this.g.matrix.set(c,-s*this.an,0,x, s,c*this.an,0,y, 0,0,k,z, 0,0,0,1);this.g.matrixWorldNeedsUpdate=true}
  // retrato para la viñeta: de frente, con otro gesto y sin sombras; devuelve cómo deshacerlo
  posa(J,x,y,ang,k,cx,cy,cz,ge){
    const o=[...this.ojo],m=this.g.matrix.clone(),hs=this.h.map(h=>h.matrix.clone()),c=this.cab.children[0].material,ma=c.map,nu=this.mo?null:cara(this.p,this.est,ge),g0=this.ge,som=[];this.g.traverse(q=>{if(q.isMesh){som.push([q,q.receiveShadow]);q.receiveShadow=false}});
    this.pon(J,x,y,0,ang,k,cx,cy,cz,1);if(nu)c.map=nu;else this.gesto(ge);
    return()=>{if(nu){c.map=ma;nu.dispose()}else this.gesto(g0);som.forEach(([q,v])=>q.receiveShadow=v);this.ojo=o;this.g.matrix.copy(m);this.g.matrixWorldNeedsUpdate=true;this.h.forEach((h,i)=>{h.matrix.copy(hs[i]);h.matrixWorldNeedsUpdate=true})}}
  quita(){for(const n in this.caras)this.caras[n].dispose();this.g.removeFromParent();this.usados.forEach(q=>q.dispose());this.m.skeleton.dispose()}
}
