// El jugador de verdad: malla chica con texturas, hecha en fabrica/ a partir del modelo grande. La ropa, la piel y el número se pintan en la tarjeta gráfica.
import*as T from'three';import{linea}from'./cabeza.js';
import BIN from'./modelo/cuerpo.bin';import LEJ from'./modelo/lejos.bin';import PIES from'./modelo/pies.bin';import COL from'./modelo/color.webp';import REL from'./modelo/relieve.webp';import ZON from'./modelo/zonas.webp';
// cabezas con cara propia (fabrica/cabeza.py): malla, color, relieve y zonas de cada una
import CUE from'./modelo/cuello.bin';import VIC from'./modelo/cab-victor.bin';import VIC1 from'./modelo/cab-victor-c.webp';import VIC2 from'./modelo/cab-victor-r.webp';import VIC3 from'./modelo/cab-victor-z.webp';
import NIC from'./modelo/cab-nico.bin';import NIC1 from'./modelo/cab-nico-c.webp';import NIC2 from'./modelo/cab-nico-r.webp';import NIC3 from'./modelo/cab-nico-z.webp';import BRU from'./modelo/cab-bruno.bin';import BRU1 from'./modelo/cab-bruno-c.webp';import BRU2 from'./modelo/cab-bruno-r.webp';import BRU3 from'./modelo/cab-bruno-z.webp';
import DAM from'./modelo/cab-damian.bin';import DAM1 from'./modelo/cab-damian-c.webp';import DAM2 from'./modelo/cab-damian-r.webp';import DAM3 from'./modelo/cab-damian-z.webp';
const BOCA={victor:[.001,0],nico:[.0052,8],bruno:[-.001,0]};      // dónde tiene cada uno la línea de la boca, y cuánto sonríe
const CENO={nico:-.25};      // cuánto frunce el ceño cada cara estando tranquila
const CABS={victor:[VIC,VIC1,VIC2,VIC3],damian:[DAM,DAM1,DAM2,DAM3],nico:[NIC,NIC1,NIC2,NIC3],bruno:[BRU,BRU1,BRU2,BRU3]};
const L=new DataView(BIN.buffer,BIN.byteOffset),nj=L.getUint32(0,true),INF=JSON.parse(new TextDecoder().decode(BIN.subarray(4,4+nj))),{n,t:nt,tenis,gi:GI}=INF,cop=(C,a,l)=>new C(BIN.slice(a,a+l*C.BYTES_PER_ELEMENT).buffer);
const cop2=(B,a,l)=>new Uint16Array(B.slice(a,a+l*2).buffer);let q=4+nj;const inv=cop(Float32Array,q,25*12);q+=25*48;const pos=Float32Array.from(cop(Int16Array,q,n*3),v=>v/16000);q+=n*6;q+=(4-q%4)%4;
const uv=cop(Uint16Array,q,n*2);q+=n*4;const idx=cop(Uint16Array,q,nt*3);q+=nt*6;const nor=cop(Int8Array,q,n*4);q+=n*4;const si=cop(Uint8Array,q,n*4);q+=n*4;const sw=cop(Uint8Array,q,n*4);
// cada dedo con su hueso: la malla trae el del medio, el anular y el meñique juntos; aquí se separan (huesos 25 a 32)
{const V=new T.Vector3(),MA=i=>new T.Matrix4().set(...inv.subarray(i*12,i*12+12),0,0,0,1);
  for(let l=0;l<2;l++){const b=13+l*5,M=MA(b),su=[],H=new Map(),pa=new Map(),ll=i=>pos[i*3]+','+pos[i*3+1]+','+pos[i*3+2],ra=k=>{while(pa.get(k)!==k)k=pa.get(k);return k};
    for(let i=0;i<n;i++){let w=0;for(let j=0;j<4;j++)if(si[i*4+j]===b+1||si[i*4+j]===b+2)w+=sw[i*4+j];if(w){V.set(pos[i*3],pos[i*3+1],pos[i*3+2]).applyMatrix4(M);su.push(i);H.set(i,[V.x,V.y,V.z]);if(V.y>.132)pa.set(ll(i),ll(i))}}
    for(let t=0;t<nt;t++){const v=[0,1,2].map(j=>idx[t*3+j]);if(v.every(i=>H.has(i)&&H.get(i)[1]>.132))for(const j of[1,2])pa.set(ra(ll(v[j])),ra(ll(v[0])))}
    const G_=new Map();for(const i of su)if(H.get(i)[1]>.132){const k=ra(ll(i));G_.has(k)||G_.set(k,[]);G_.get(k).push(i)}
    const g=[...G_.values()].filter(v=>v.length>8).map(v=>[v.reduce((a,i)=>a+H.get(i)[2],0)/v.length*(l?-1:1),v]).sort((a,c)=>a[0]-c[0]);if(g.length!==3)continue;
    for(const i of su){const h=H.get(i);let d=9,f=0;g.forEach(([,v],k)=>{for(const q of v){const o=H.get(q),e=Math.hypot(o[0]-h[0],o[1]-h[1],o[2]-h[2]);if(e<d){d=e;f=k}}});if(f)for(let j=0;j<4;j++){const a=si[i*4+j]-b-1;if(a===0||a===1)si[i*4+j]=25+l*4+(f-1)*2+a}}}}
/* El hombro: entre el pecho y el brazo va un hueso que gira la mitad (33 y 34), y el arranque del brazo sube con él pero sin torcerse (35 y 36).
   Así, con los brazos arriba, el hombro queda redondo y la manga no se retuerce. */
{const V=new T.Vector3(),MA=i=>new T.Matrix4().set(...inv.subarray(i*12,i*12+12),0,0,0,1);
  for(let l=0;l<2;l++){const A=3+l,M=MA(A),J=new T.Vector3().setFromMatrixPosition(M.clone().invert());for(let i=0;i<n;i++){const P={};for(let j=0;j<4;j++)if(sw[i*4+j])P[si[i*4+j]]=(P[si[i*4+j]]||0)+sw[i*4+j];const a=P[A]||0,c=P[1]||0;if(!a)continue;
    V.set(pos[i*3],pos[i*3+1],pos[i*3+2]).applyMatrix4(M);const s=a+c,t=a/s,y=Math.max(0,Math.min(1,(V.y-.05)/.17)),u=y*y*(3-2*y),b=s*Math.max(0,2*t-1);const o=((pos[i*3+1]-J.y)*(l?-1:1)+pos[i*3+2]-J.z)*.7071,h=Math.max(0,Math.min(1,(o+.05)/.07)),br=b*h+a*(1-h);P[1]=s*Math.max(0,1-2*t)*h+c*(1-h);P[33+l]=s*(1-Math.abs(2*t-1))*h;P[35+l]=br*(1-u);P[A]=br*u;
    const q=Object.entries(P).filter(e=>e[1]>.5).sort((x,y)=>y[1]-x[1]).slice(0,4),k=255/q.reduce((m,e)=>m+e[1],0);for(let j=0;j<4;j++){si[i*4+j]=q[j]?+q[j][0]:0;sw[i*4+j]=q[j]?Math.round(q[j][1]*k):0}}}}
export const GIRO0=GI,G=1.1;
const TX={};const carga=(k,u,s)=>new Promise(ok=>{const i=new Image();i.onload=()=>{const x=new T.Texture(i);x.flipY=false;if(s)x.colorSpace=T.SRGBColorSpace;x.anisotropy=4;x.needsUpdate=true;TX[k]=x;ok()};i.onerror=()=>ok();i.src=u});
export const listo=Promise.all([carga('c',COL,1),carga('r',REL),carga('z',ZON),...Object.entries(CABS).flatMap(([k,v])=>[carga(k+'c',v[1],1),carga(k+'r',v[2]),carga(k+'z',v[3])])]);
export const tieneCab=k=>!!(k&&Object.hasOwn(CABS,k)&&TX[k+'c']&&TX[k+'z']);
// la sombra que la cabeza se echa a sí misma y al cuello sale sucia (a puntos): en la piel de la cara y el cuello casi no cuenta
const LUCES=T.ShaderChunk.lights_fragment_begin.replace(/(directionalLightShadow[\s\S]*?\? )(getShadow\([^;]*?\)) : 1\.0;/,'$1mix($2,1.,ss_) : 1.0;');
export const hay=()=>!!(TX.c&&TX.z);
const su=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)},GE={};
/* La malla; arena: sin tenis y con los pies descalzos; fem: hombros, cintura y mandíbula más finos */
const LV=new DataView(LEJ.buffer,LEJ.byteOffset),L1=LV.getUint16(0,true),L2=LV.getUint16(2,true),idl=cop2(LEJ,4,(L1+L2)*3);
// el cráneo se mete un poco bajo el pelo
function craneo(p,n){for(let i=0;i<n;i++){const x=p[i*3]+.005,y=p[i*3+1],z=p[i*3+2]-1.73,a=Math.atan2(y/.79,x/.875),d=Math.hypot(x/.875,y/.79),k=z<-.09?0:su(.02,.12,Math.atan2(z/.875,d)-linea(Math.cos(a)))*(Math.abs(y)>.086&&z<.02?0:1);if(k){p[i*3]-=x*.07*k;p[i*3+1]-=y*.09*k;p[i*3+2]-=z*.05*k}}}
// una cabeza suelta: mismo sitio, mismos huesos y mismos gestos que la del cuerpo
export function mallaCab(k,calva){
  const c=k+(calva?'0':'1');if(GE[c])return GE[c];const B=CABS[k][0],v=new DataView(B.buffer,B.byteOffset),m=v.getUint16(0,true),t=v.getUint16(2,true),g=new T.BufferGeometry();let q=4;const u=(C,l)=>{const a=new C(B.slice(q,q+l*C.BYTES_PER_ELEMENT).buffer);q+=l*C.BYTES_PER_ELEMENT;return a};
  const P=Float32Array.from(u(Int16Array,m*3),v=>v/16000),U=Float32Array.from(u(Uint16Array,m*2),v=>v/65535),I=u(Uint16Array,t*3),N=Float32Array.from(u(Int8Array,m*3),v=>v/127),S=Uint16Array.from(u(Uint8Array,m*4)),W=Float32Array.from(u(Uint8Array,m*4),v=>v/255);if(!calva)craneo(P,m);
  const f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(a,s));f('position',P,3);f('normal',N,3);f('uv',U,2);f('skinIndex',S,4);f('skinWeight',W,4);g.setIndex(new T.BufferAttribute(I,1));return GE[c]=g}
export function malla(arena,fem,poca,sinCab){      // poca: la mitad de polígonos, para gráficos medio y bajo
  const k=(arena?1:0)+(fem?2:0)+(poca?4:0)+(sinCab?8:0);if(GE[k])return GE[k];let IX=poca?idl:idx,C1=poca?L1:nt-tenis;
  if(sinCab){const piq=new Uint8Array(n).fill(1);if(poca){const us=new Uint8Array(n);for(let t=0;t<nt;t++){const si_=CUE[t>>3]>>(7-t%8)&1;for(let j=0;j<3;j++){const i=idx[t*3+j];us[i]=1;if(!si_)piq[i]=pos[i*3+2]>1.6?1:0}}}const o=[];let c=0;for(let t=0;t<IX.length/3;t++){const v=[0,1,2].map(j=>IX[t*3+j]*3);if(poca?v.filter(i=>piq[i/3]).length>2:CUE[t>>3]>>(7-t%8)&1)continue;o.push(IX[t*3],IX[t*3+1],IX[t*3+2]);if(t<C1)c++}IX=Uint16Array.from(o);C1=c}      // sin la cabeza de fábrica: el cuello de la otra entra en el suyo
  const g=new T.BufferGeometry(),p=pos.slice();craneo(p,n);
  if(fem)for(let i=0;i<n;i++){const y=p[i*3+1],z=p[i*3+2],ay=Math.abs(y);if(z>1.6){p[i*3+1]*=1-.1*su(1.69,1.62,z);p[i*3]-=.006*su(1.65,1.61,z)*su(0,.06,p[i*3])}else if(z>.6&&ay<.24&&z<1.6)p[i*3+1]*=1-.13*su(1.02,1.18,z)*su(1.42,1.25,z)}
  else for(let i=0;i<n;i++){const z=p[i*3+2];if(z>.95&&z<1.45&&Math.abs(p[i*3+1])<.24)p[i*3+1]*=1-.09*su(.98,1.12,z)*su(1.4,1.2,z)}      // cintura
  let P=p,N=Float32Array.from(nor,v=>v/127),U=Float32Array.from(uv,v=>v/65535),S=si,W=Float32Array.from(sw,v=>v/255),I=IX;const N3=new Float32Array(n*3);for(let i=0;i<n;i++)for(let j=0;j<3;j++)N3[i*3+j]=N[i*4+j];N=N3;
  if(arena){const v=new DataView(PIES.buffer,PIES.byteOffset),m=v.getUint16(0,true),mi=v.getUint16(2,true),c=(C,a,b)=>{const r=new C(a.length+b.length);r.set(a);r.set(b,a.length);return r},P2=[],N2=[],S2=[],W2=[],U2=[],I2=[],M=[0,1].map(l=>mat(11+l).invert()),V=new T.Vector3();
    for(let i=0;i<m;i++){const a=j=>v.getInt16(4+(i*7+j)*2,true)/16000,l=v.getInt16(4+(i*7+6)*2,true);V.set(a(0),a(1),a(2)).applyMatrix4(M[l]);P2.push(V.x,V.y,V.z);V.set(a(3),a(4),a(5)).transformDirection(M[l]);N2.push(V.x,V.y,V.z);S2.push(11+l,0,0,0);W2.push(1,0,0,0);U2.push(-1,-1)}
    for(let i=0;i<mi;i++)I2.push(n+v.getUint16(4+m*14+i*2,true));P=c(Float32Array,P,P2);N=c(Float32Array,N,N2);S=c(Uint8Array,S,S2);W=c(Float32Array,W,W2);U=c(Float32Array,U,U2);I=c(Uint16Array,I.subarray(0,C1*3),I2)}
  const f=(k,a,s)=>g.setAttribute(k,new T.BufferAttribute(a,s));f('position',P,3);f('normal',N,3);f('uv',U,2);f('skinIndex',new Uint16Array(S),4);f('skinWeight',W,4);g.setIndex(new T.BufferAttribute(I,1));return GE[k]=g}
const mat=i=>{const a=inv.subarray(i*12,i*12+12);return new T.Matrix4().set(...a,0,0,0,1)};
// el lugar de cada hueso en el modelo, y de paso el cuerpo de atleta: brazos, piernas y tronco finos, cabeza más chica. gr: 0 delgado … 1 fornido
// brazo colgado del pecho tal como está en el modelo: de ahí se mide cuánto lo levantaron
export const COLG=[3,4].map(i=>mat(1).multiply(mat(i).invert()));
export const CABE=.925;
// tipos de cuerpo: ca cabeza, ci cadera y cintura, to pecho, br brazos, ma manos, pi piernas, ho dónde quedan los hombros
export const TIPOS={fino:{ca:.89,ci:.82,to:.92,br:.8,ma:.85,pi:.8,ho:.184},atleta:{ca:.89,ci:.84,to:.95,br:.85,ma:.87,pi:.85,ho:.189},robusto:{ca:.88,ci:.86,to:.99,br:.9,ma:.9,pi:.88,ho:.194},enorme:{ca:.86,ci:.93,to:1.08,br:1.04,ma:.98,pi:.96,ho:.21},menudo:{ca:.95,ci:.85,to:.9,br:.8,ma:.85,pi:.83,ho:.178}};
export const reposo=(fem,gr=0,tipo)=>Array.from({length:37},(_,i)=>{const h_=i===33||i===34;if(i>32)i=i&1?3:4;if(i>24)i=i-25&1?15+(i>28)*5:14+(i>28)*5;const m=mat(i),t=TIPOS[tipo];if(t){const k=i===0?t.ci:i===1?t.to:i===2?t.ca:i<7?(h_?(t.br*.55+.45*t.to):t.br):i<11?t.pi:i<13?(t.pi+1)/2:t.ma;m.premultiply(new T.Matrix4().makeScale(k,i===2?k:i>12?k*1.02:1,i===1?1+(k-1)*.6:k));return m}if(fem){const k=i===0||i===1||i===2||i>22||i>10&&i<13?(i>22?.86:i===2?.965:i<2?.93:.93):i<7?.86:i<11?.93:.9;m.premultiply(new T.Matrix4().makeScale(k,i<13||i>22?(i===2?.965:1):.95,i<2?1:k))}
  else{const f=v=>v+(1.03-v)*gr;if(i===2)m.premultiply(new T.Matrix4().makeScale(CABE,CABE,CABE));else m.premultiply(new T.Matrix4().makeScale(f(i<2?.93:i<5?.83:i<7||i>22?.84:i<9?.85:i<11?.84:i<13?.93:.93),1,f(i<2?.92:i<5?.83:i<7||i>22?.84:i<9?.87:i<11?.86:i<13?1:.93)))}return m});
const C_=c=>({value:new T.Color(c)});
/* tela(est,E,o,x) es el acabado común de los personajes */
// cejas: el color del pelo, más oscuro, y siempre más oscuras que la piel
const ceja=p=>{const l=c=>c.r*.3+c.g*.59+c.b*.11,c=new T.Color(p.pc).multiplyScalar(.32),m=l(new T.Color(p.piel))*.22;return l(c)>m?c.multiplyScalar(m/l(c)):c};
export function piel(tela,est,E,p,e,arena,num,ge,fino,cab=''){ge.value.set(...GES[0]);
  const lib=p.rol==='LIB',ac=lib?e.cam:e.id?e.lib||'#ffd23c':e.cam===e.sho&&e.lib||'#ffffff',m=tela(est,E,{map:TX[cab+'c'],...(fino&&TX[cab+'r']&&!(p.cel&&cab)?{normalMap:TX[cab+'r'],normalScale:new T.Vector2(.9,.9)}:{})},{tinte:'mix(vec3(.86,.89,1.1),vec3(1.1,.92,.89),pi_)',k:'modelo'+(fino?1:0)+(cab?'c':''),cel:p.cel,um:cab?.86:1.05,som:'mix(vec3(.62,.6,.8),vec3(.8,.62,.55),pi_)'}),b=m.onBeforeCompile,
    u={uCam:C_(lib?e.lib:e.cam),uSho:C_(e.sho),uPiel:C_(p.piel),uRaya:C_(ac),uNum:{value:num},uZon:{value:TX[cab+'z']},uArena:{value:arena?1:0},uDib:{value:p.dib&&!arena?1:0},uTen:{value:new T.Vector4(...new T.Color(p.ten||e.sho).toArray(),p.ten?1:0)},uGe:ge,uCej:{value:ceja(p)},uCe:{value:CENO[cab]||0},uBo:{value:new T.Vector2(...(BOCA[cab]||[0,0]))}};
  if('roughness'in m)m.roughness=.72;
  m.onBeforeCompile=s=>{b(s);Object.assign(s.uniforms,u);
    s.vertexShader='uniform vec4 uGe;uniform vec2 uBo;uniform float uCe;varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
vR=position;if(position.z>1.6&&position.x>.03){float ay=abs(position.y),z=position.z,sy=sign(position.y);      // gestos: cejas, comisuras y mandíbula
  transformed.z-=(uGe.x+uCe)*.017*max(0.,1.-ay/.042)*smoothstep(.0,.012,ay)*exp(-pow((z-1.752)/.014,2.));
  float bo=exp(-pow((ay-.027)/.013,2.)-pow((z-1.655)/.014,2.));transformed.z+=uGe.y*.0075*bo;transformed.y+=sy*abs(uGe.y)*.004*bo;
  transformed.z+=max(uGe.y,0.)*.004*exp(-pow((ay-.042)/.016,2.)-pow((z-1.69)/.016,2.));
  transformed.z-=uGe.z*.0125*smoothstep(1.657,1.641,z-uBo.x);transformed.z+=uGe.w*.004*exp(-pow((z-1.724)/.006,2.)-pow((ay-.031)/.02,2.));}`);
    s.fragmentShader='uniform vec3 uCam,uSho,uPiel,uRaya;uniform sampler2D uNum,uZon;uniform float uArena,uDib;uniform vec4 uTen;uniform vec3 uCej;uniform vec4 uGe;uniform vec2 uBo;varying vec3 vR;float pi_=0.,ss_=0.;\n'+s.fragmentShader.replace('#include <color_fragment>',`
    vec3 tx=diffuseColor.rgb,c=tx,zz_=texture2D(uZon,vMapUv).rgb,zo=smoothstep(.36,.64,zz_),pl=uPiel*.8/vec3(.577,.356,.258);float z=vR.z,d_=tx.g/.2158,pb_=tx.g/mix(.2158,.356,zo.b);vec2 dx_=dFdx(vR.yz),dy_=dFdy(vR.yz),fw_=abs(dx_)+abs(dy_);      // las derivadas van siempre fuera de los if: dentro, el iPhone pinta una raya en la orilla
    if(z>1.606){zo.b=zz_.b;${cab?'zo.r=zo.g=0.;':`zo.b=max(zo.b,smoothstep(.05,.15,tx.r-tx.b)*smoothstep(.06,.2,tx.r)*max(smoothstep(1.7375,1.7415,z),smoothstep(.013,.009,abs(vR.y))));`}}
    ${cab?'if(z<=1.606){zo=vec3(0.,0.,1.);}':''}
    if(vMapUv.x<-.5){c=uPiel*.8;pi_=1.;}else{
      vec3 te=z>1.017||abs(vR.y)>.3?uCam:z>.72?uSho:uCam;
      if(uArena>.5&&z<.72){zo.b+=zo.r+zo.g;zo.r=zo.g=0.;tx=mix(tx,vec3(.577,.356,.258)*mix(1.,d_,.25),smoothstep(.62,.55,z));}
      ${cab?'':`if(uDib>.5){float ay=abs(vR.y);      // uniforme de los dibujos: cuello en V, medias cortas y blancas, sin franja en la cintura
        if(z<.8&&z>.125&&zo.b>.01)tx=mix(vec3(.577,.356,.258)*mix(1.,d_,.4),tx,smoothstep(.6,.8,z));
        if(z<.62){float me=smoothstep(.232,.238,z);if(z>.13){zo.g=0.;zo.r=max(zo.r,1.-zo.b);zo.b=mix(0.,1.,me);zo.r=1.-me;te=vec3(.8)*(1.-.12*smoothstep(.222,.226,z));tx=mix(tx,vec3(.577,.356,.258)*mix(1.,d_,.4),me);}}
        else if(z>.95&&z<1.09&&ay<.25)zo.g=0.,zo.r=max(zo.r,1.-zo.b);
      }
      // cuello en V: una sola línea desde el pecho hasta donde nace el cuello, y de ahí hacia atrás el ribete de siempre
      if(vR.x>-.012&&z>1.44&&z<1.625&&abs(vR.y)<.115){float ay=abs(vR.y),v=(z-1.492-sqrt(ay*ay+.00001)*1.17)*.65,f=(fw_.y+fw_.x*1.17)*.45+.0003,en=smoothstep(-f,f,v+.0125),de=smoothstep(-f,f,v),q=smoothstep(-.012,.004,vR.x);vec3 n=vec3(1.-en,en*(1.-de),de);
        tx=mix(tx,vec3(.577,.356,.258)*mix(1.,pb_,.35)*.96,de*q);zo=mix(zo,n,q);}`}
      if(z>1.03&&abs(vR.y)<.19){vec2 q=vR.x<0.?vec2(.5-vR.y/.31,(z-1.225)/.31):vec2(.5+vR.y/.19,(z-1.27)/.19);if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){float e_=vR.x<0.?1./.31:1./.19;vec2 sg=vec2(vR.x<0.?-e_:e_,e_);vec4 n=textureGrad(uNum,q,dx_*sg,dy_*sg);te=mix(te,n.rgb/max(n.a,.001),n.a);}}
      if(z>1.29&&z<1.42&&abs(vR.y)>.158){float k_=smoothstep(.203,.199,abs(vR.y));zo.r=max(zo.r,k_*(1.-zo.b));zo.g*=1.-k_;}      // el ribete de la manga no entra en la axila: ahí se veía torcido al subir el brazo
      d_=mix(1.,d_,.55);c=mix(c,tx*pl,zo.b);c=mix(c,max(te,vec3(.018,.019,.025))*d_,zo.r);c=mix(c,uRaya*d_,zo.g);pi_=zo.b;${cab?'if(z>1.7&&z<1.75)c*=mix(1.,.72+.28*min(1.,dot(uPiel,vec3(.3,.59,.11))*1.7),1.-zo.b);c=mix(c,uCej*smoothstep(.012,.05,dot(tx,vec3(.33))),smoothstep(1.7335,1.7375,z)*(1.-zo.b)*step(.02,vR.x));':''}
      if(z<.125){float r_=smoothstep(.03,.12,tx.r-max(tx.g,tx.b));c=mix(c,uCam*(.55+tx.r*1.6),r_);if(uTen.a>.5){float l=dot(tx,vec3(.3,.59,.11));r_=smoothstep(.075,.13,tx.r-max(tx.g,tx.b))*smoothstep(.03,.05,z);c=mix(mix(uTen.rgb*(.35+l*1.1),uRaya*(.6+l),r_),vec3(.75)*l*1.2,smoothstep(.026,.022,z));}}
      float zq_=z-uBo.x-uBo.y*vR.y*vR.y;if(uGe.z>.05&&vR.x>.05&&zq_<1.67&&zq_>1.63){float z=zq_;      // boca abierta: nace en la línea de los labios; el labio de abajo baja con la mandíbula
        float u=vR.y/.0225,a=max(0.,1.-u*u),zt=1.6566+.0016*a,zb=1.6560-.0118*min(1.,uGe.z+.15)*sqrt(a),f=.0007+fw_.y,en=smoothstep(-f,f,zt-z)*smoothstep(-f,f,z-zb)*step(abs(u),1.);
        vec3 in_=mix(vec3(.05,.008,.008),vec3(.17,.04,.035),smoothstep(zb+.005,zb+.0008,z)*.8);in_=mix(in_,vec3(.44,.4,.35)*(.45+.55*a),smoothstep(-f*.6,f*.6,z-(zt-.0036*sqrt(a)))*smoothstep(.0,.35,a));c=mix(c,in_,en);}
    }
    ss_=pi_*smoothstep(1.44,1.47,z)*.88;diffuseColor.rgb=c;`).replace('#include <lights_fragment_begin>',LUCES)};return m}
// gestos: [cejas (+ enojo, - pena), sonrisa, boca abierta, ojos entrecerrados]
export const GES=[[-.85,.2,0,0],[.35,.45,1,.4],[.5,.8,0,.4],[-.3,.8,0,.2],[-1.1,1.1,.6,.6],[-1.4,-.8,0,.2],[.7,-.3,.3,.5]];
