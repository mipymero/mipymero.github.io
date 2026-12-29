// Playa tropical para dobles. Todo se dibuja por código: arena y mar con sombreadores propios, el resto en pocas mallas unidas.
import*as T from'three';import{mergeGeometries}from'three/addons/utils/BufferGeometryUtils.js';import{semilla}from'./comun.js';
/* COLORES de cada estilo; la distribución de objetos es la misma en los tres */
const PAL={
 anime:{arena:'#f3cf8c',pisada:'#e9b96e',mojada:'#c99a5e',orilla:'#8ff0e0',medio:'#1fcfd0',hondo:'#0a86d8',espuma:'#ffffff',cenit:'#2f8fee',alto:'#7cc8fb',horiz:'#d8f4ff',brillo:'#ffffff',sol:'#fff3d6',kSol:.98,hCielo:'#cfe6ff',hSuelo:'#ffd9a0',kAmb:.86,relieve:.55,
  hoja:['#4fc244','#2f9e3f','#8fdc4c'],tronco:['#c98d55','#a56b3c'],madera:'#d99a5b',madera2:'#b97640',a:'#f0483e',b:'#fff6e6',c:'#ffc629',d:'#1aa7c9',e:'#ff7fa8',f:'#3fb950',isla:'#5fbf7a'},
 arcade:{arena:'#c9a4b4',pisada:'#9a7298',mojada:'#5a4684',orilla:'#22c4d4',medio:'#2440b4',hondo:'#170f52',espuma:'#8ff6ff',cenit:'#0d0a34',alto:'#4a1f7c',horiz:'#ff6a88',brillo:'#ff8ad0',sol:'#ffd2a8',kSol:1.08,hCielo:'#8a78ff',hSuelo:'#ff5f9a',kAmb:1.15,relieve:1.1,
  hoja:['#1f8f6a','#156a63','#3fc07a'],tronco:['#8a5a55','#5f3b4a'],madera:'#8f5648',madera2:'#623a44',a:'#ff2e6e',b:'#f3e9ff',c:'#ffb020',d:'#13b8d8',e:'#c03cff',f:'#2bdc8c',isla:'#2c1a5c'},
 hibrido:{arena:'#e3be84',pisada:'#c09462',mojada:'#8a6844',orilla:'#74dcc4',medio:'#0f98a4',hondo:'#05587f',espuma:'#fbfdf8',cenit:'#3a76b8',alto:'#86b4da',horiz:'#f3dcc0',brillo:'#fff0cc',sol:'#ffdfae',kSol:1.02,hCielo:'#c4d8f2',hSuelo:'#c9a272',kAmb:1.05,relieve:1.25,
  hoja:['#5b7f2e','#3f6426','#8a9c40'],tronco:['#9a7c5c','#6f5640'],madera:'#a5794f',madera2:'#7c573a',a:'#c4473a',b:'#f1e7d3',c:'#dfa63a',d:'#2f7f97',e:'#d98a86',f:'#5a8a4a',isla:'#6f9488'}};
/* ORILLA: x donde empieza el mar según y. La misma fórmula en JS y en GLSL */
const costa=y=>11.45+.4*Math.sin(y*.45+1)+.16*Math.sin(y*1.3)+Math.min(y*y*.016,3.2);
const COSTA='float costa(float y){return 11.45+.4*sin(y*.45+1.)+.16*sin(y*1.3)+min(y*y*.016,3.2);}\n';
const paso=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x)};
// altura de la arena: plana en la zona de juego, dunas suaves fuera y bajada al mar
const altura=(x,y)=>{const s=Math.max(0,x-(costa(y)-1.5)),f=Math.max(paso(11.5,24,-x),paso(9.5,22,Math.abs(y))*(1-paso(4,11,x)));
  return f*(.55+.35*Math.sin(x*.31+y*.17)+.3*Math.sin(y*.37-x*.12)+.9*paso(26,42,Math.max(-x,Math.abs(y))))-Math.min(s*.07,2.5)};

/* TEXTURAS DE DATOS (se repiten sin costura): RG = inclinación, B y A = sombra, grano o espuma */
function ruido(n,p,r){const v=Float32Array.from({length:p*p},r),o=new Float32Array(n*n);for(let j=0;j<n;j++){const fy=j/n*p,y=fy|0,ty=paso(0,1,fy-y),a=y*p,b=(y+1)%p*p;for(let i=0;i<n;i++){const fx=i/n*p,x=fx|0,tx=paso(0,1,fx-x),q=(x+1)%p;o[j*n+i]=(v[a+x]*(1-tx)+v[a+q]*tx)*(1-ty)+(v[b+x]*(1-tx)+v[b+q]*tx)*ty}}return o}
function textura(n,H,fz,B,A){const d=new Uint8Array(n*n*4),c=v=>Math.max(0,Math.min(255,v*255));for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,q=k*4;d[q]=c(.5+(H[j*n+(i+n-1)%n]-H[j*n+(i+1)%n])*fz);d[q+1]=c(.5+(H[(j+n-1)%n*n+i]-H[(j+1)%n*n+i])*fz);d[q+2]=c(B[k]);d[q+3]=c(A[k])}
  const t=new T.DataTexture(d,n,n);t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t}
function texPisadas(n,r){const S=new Float32Array(n*n).fill(.5),H=new Float32Array(n*n),a=ruido(n,7,r),b=ruido(n,19,r),c=ruido(n,60,r);for(let i=0;i<n*n;i++)H[i]=a[i]*.55+b[i]*.4+c[i]*.12;
  const e=n/512,pie=(X,Y,an)=>{const co=Math.cos(an),si=Math.sin(an),R=Math.ceil(24*e);for(let j=-R;j<=R;j++)for(let i=-R;i<=R;i++){const u=(i*co+j*si)/e,v=(-i*si+j*co)/e,d=Math.min(Math.hypot((u-6)/8.5,v/6.2),Math.hypot((u+8)/6,v/4.8));if(d<1.7){const k=((Y+j+n)%n|0)*n+((X+i+n)%n|0);const q=d<1?-.62*(1-d*d*d):.2*Math.sin((d-1)/.7*Math.PI);H[k]+=q;S[k]+=q}}};
  for(let s=0;s<15;s++){let x=r()*n,y=r()*n,an=r()*6.28;const q=3+r()*4|0;for(let i=0;i<q;i++){const l=i%2?1:-1;pie(x-Math.sin(an)*9*l*e,y+Math.cos(an)*9*l*e,an+l*.1);x=(x+Math.cos(an)*44*e+n)%n;y=(y+Math.sin(an)*44*e+n)%n;an+=(r()-.5)*.5}}
  return textura(n,H,.9*e,H.map(v=>.1+v*.75),S)}
function texOndas(n,r){const w=ruido(n,4,r),g=ruido(n,n/2,r),b=ruido(n,24,r),H=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const k=j*n+i,s=.5+.5*Math.sin(6.2832*(i/n*13+w[k]*2.6));H[k]=s*s*.42*(.4+w[k])+b[k]*.22+g[k]*.05}return textura(n,H,.9*n/512,w,g)}
function texAgua(n,r){const a=ruido(n,5,r),b=ruido(n,11,r),c=ruido(n,26,r),H=a.map((v,i)=>v*.6+b[i]*.35+c[i]*.15),p=8,P=Array.from({length:p*p},()=>[r(),r()]),B=new Float32Array(n*n);
  for(let j=0;j<n;j++)for(let i=0;i<n;i++){const X=i/n*p,Y=j/n*p,cx=X|0,cy=Y|0;let f1=9,f2=9;for(let v=-1;v<2;v++)for(let u=-1;u<2;u++){const q=P[(cy+v+p)%p*p+(cx+u+p)%p],d=Math.hypot(cx+u+q[0]-X,cy+v+q[1]-Y);if(d<f1){f2=f1;f1=d}else if(d<f2)f2=d}B[j*n+i]=1-paso(0,.34,f2-f1)}return textura(n,H,3.2*n/256,B,H)}

export function crea(K,{L,W}){
  const est=K.est,cal=K.cal,noche=K.noche,P=PAL[noche?'arcade':est],anime=est==='anime'&&!noche,real=est==='hibrido'&&!noche,r=semilla(41),E=K.escena,uT={value:0},uF={value:0},V3=T.Vector3,PI=Math.PI;
  const C=c=>{if(c.isColor)return c;const q=new T.Color(c),h={};q.getHSL(h);return q.setHSL(h.h,Math.min(1,h.s*K.E.sat),h.l)},U=c=>({value:new T.Color(c)});
  const DEF=`#define ${anime?'ANIME':noche?'NOCHE':'REAL'}\n`;

  /* LUZ: sol bajo por detrás y a un lado; sombras largas hacia el mar */
  const sol=K.sol(-9,-10.5,12,P.sol,P.kSol);sol.target.position.set(2,0,0);sol.position.x+=2;{const c=sol.shadow.camera;c.left=-15;c.right=15;c.bottom=-13;c.top=13}K.ambiente(P.hCielo,P.hSuelo,P.kAmb);

  /* CIELO: cúpula con degradado y nubes pintadas */
  const nubes=K.tela(1024,512,(g,w,h)=>{const q=semilla(anime?23:9);
    const masa=(x,y,e,n)=>{const bo=[];for(let i=0;i<n;i++){const u=(i/(n-1)-.5)*2,a=1-u*u;bo.push([x+u*e*1.5+(q()-.5)*e*.2,y-a*e*(.25+q()*.5),e*(.22+a*.3*(.6+q()*.6))])}
      for(const[ox,oy,k,c]of anime?[[0,0,1,'#a9cdf2'],[-e*.05,-e*.09,.95,'#dcecfb'],[-e*.1,-e*.19,.84,'#ffffff']]:[[0,0,1,'#5d2a86'],[e*.02,e*.05,.9,'#a63d92'],[e*.05,e*.12,.72,'#ff7f8e']]){g.fillStyle=c;g.beginPath();for(const b of bo){g.moveTo(b[0]+ox+b[2]*k,b[1]+oy);g.arc(b[0]+ox,b[1]+oy,b[2]*k,0,7)}g.fill()}
      g.globalCompositeOperation='destination-out';const d=g.createLinearGradient(0,y-e*.02,0,y+e*.42);d.addColorStop(0,'rgba(0,0,0,0)');d.addColorStop(1,'#000');g.fillStyle=d;g.fillRect(x-e*2.3,y-e*.02,e*4.6,e*1.4);g.globalCompositeOperation='source-over'};
    if(real){for(let i=0;i<26;i++){const x=q()*w,y=h*(.25+q()*.66),e=30+q()*70;for(let j=0;j<26;j++){const px=x+(q()+q()-1)*e*2.2,py=y+(q()-.6)*e*.35,R=e*(.12+q()*.32);for(const o of[-w,0,w]){const d=g.createRadialGradient(px+o,py,0,px+o,py,R);d.addColorStop(0,`rgba(255,${246-q()*16|0},${232-q()*26|0},.2)`);d.addColorStop(1,'rgba(255,240,225,0)');g.fillStyle=d;g.fillRect(px+o-R,py-R,R*2,R*2)}}}}
    else for(const[x,y,e,n]of[[240,455,112,9],[500,474,62,7],[742,440,130,10],[400,250,48,6],[700,190,60,7],[100,170,40,5]])masa(x,y,e*(noche?.8:1),n)});nubes.wrapS=T.RepeatWrapping;nubes.generateMipmaps=false;nubes.minFilter=T.LinearFilter;
  const cielo=K.pon(new T.SphereGeometry(235,32,16),new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{uT,cen:U(P.cenit),alt:U(P.alto),hor:U(P.horiz),bri:U(noche?'#ffd27a':'#fff4d8'),nub:{value:nubes}},vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:DEF+`varying vec3 d;uniform vec3 cen,alt,hor,bri;uniform float uT;uniform sampler2D nub;
void main(){vec3 n=normalize(d);float h=max(n.z,0.);vec3 c=mix(hor,alt,smoothstep(0.,.2,h));c=mix(c,cen,smoothstep(.16,.75,h));float a=atan(n.y,n.x);
#ifdef NOCHE
 float s=acos(clamp(dot(n,normalize(vec3(1.,.07,.06))),-1.,1.));c+=bri*exp(-s*5.)*.55;float raya=step(.25,fract(n.z*55.))+step(.075,n.z);c=mix(c,bri*1.05,smoothstep(.145,.137,s)*clamp(raya,0.,1.));
 vec2 g=vec2(a*40.,n.z*46.);vec2 f=fract(g)-.5;float z=fract(sin(dot(floor(g),vec2(12.9,78.2)))*43758.5);c+=smoothstep(.12,.0,length(f))*step(.9,z)*smoothstep(.2,.45,h)*(.6+.4*sin(uT*2.+z*90.));
#endif
 vec4 q=texture2D(nub,vec2(a*3./6.2832+uT*.0006+.12,clamp((h-.005)/.62,0.,1.)));if(h<.62)c=mix(c,q.rgb,q.a*smoothstep(.0,.03,h)*${real?'.85':'1.'});
 gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`}));cielo.renderOrder=-5;cielo.frustumCulled=false;cielo.receiveShadow=false;

  /* ARENA: revuelta y con pisadas en la cancha, ondas del viento fuera, mojada junto al mar */
  const nT=cal?512:256,tP=texPisadas(nT,r),tO=texOndas(nT,r),tA=texAgua(256,r);
  const charcos=noche?[[10.4,-4.9,3.4,'#ff7a1f'],[10.4,4.9,3.4,'#ff7a1f'],[10.2,0,3.6,'#ff2e9a'],[4.6,6.2,2.6,'#19d8ff'],[4.6,-6.2,2.6,'#c03cff'],[-6,-6.1,3,'#ff7a1f'],[-6,6.1,3,'#ff7a1f'],[11.4,6.5,2.6,'#19d8ff']]:[];
  const mArena=K.mat('#ffffff',{rough:.95}).clone();mArena.onBeforeCompile=s=>{Object.assign(s.uniforms,{uT,uF,tP:{value:tP},tO:{value:tO},cS:U(P.arena),cP:U(P.pisada),cM:U(P.mojada),ch:{value:charcos.map(c=>new V3(c[0],c[1],c[2]))},cc:{value:charcos.map(c=>new T.Color(c[3]))}});
    s.vertexShader='varying vec3 vW;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvW=position;');
    s.fragmentShader=DEF+COSTA+`varying vec3 vW;uniform float uT,uF;uniform sampler2D tP,tO;uniform vec3 cS,cP,cM;${noche?'uniform vec3 ch[8],cc[8];':''}vec2 gN;float gH;\n`+s.fragmentShader.replace('#include <color_fragment>',`
 vec2 p=vW.xy;float d=p.x-costa(p.y);vec4 o=texture2D(tO,p*.21);float m=texture2D(tO,p*.043+.3).b,m2=texture2D(tO,p*.11).b;
 vec4 a=texture2D(tP,p*.2),b=texture2D(tP,mat2(.8,.6,-.6,.8)*p*.155+.37);
 vec2 q=abs(p)-vec2(${L.toFixed(1)}+.5,${W.toFixed(1)}+.35);float ca=1.-smoothstep(-.5,.75,max(q.x,q.y)+(m2-.5)*1.5);
 float al=1.-smoothstep(1.,7.5,max(q.x,q.y)+(m-.5)*5.),hu=max(ca,al*.8*smoothstep(.34,.62,m2*.6+m*.4))*(1.-smoothstep(-2.6,-1.6,d));
 float mo=smoothstep(-1.75,-1.15,d+(m2-.5)*.7+sin(uT*.55)*.12);
 vec2 np=(a.rg+b.rg-1.),no=o.rg-.5;gN=(mix(no*1.3,np*1.25,hu)*(1.-mo*.9))*${P.relieve.toFixed(2)};
 float hh=mix(.5+(o.b-.5)*.3,(a.b+b.b)*.5,hu);gH=mo;
 vec3 c=mix(cS,cP,ca*${anime?'.62':'.6'});
#ifdef ANIME
 float fp=min(a.a,b.a),bo=max(a.a,b.a);c=mix(c,cS*1.1,smoothstep(.585,.615,bo)*.38*hu);c=mix(c,cP*vec3(.93,.84,.74),smoothstep(.36,.3,fp)*.65*hu);c=mix(c,cP*.97,smoothstep(.6,.62,m2*.6+m*.4)*.5*ca);c=mix(c,cS*1.09,smoothstep(.62,.65,m)*.5*(1.-ca));c*=1.+(step(.84,texture2D(tO,p*.33).a)-step(.88,o.a))*.04;
#else
 c*=mix(1.,.62+hh*.82,.75);c*=.93+m*.14;c*=.9+.2*mix(o.a,texture2D(tO,p*.37).a,.5);
#endif
 c=mix(c,cM,mo);diffuseColor.rgb=c;
#ifdef NOCHE
 diffuseColor.rgb*=.56+.52*exp(-dot(p*vec2(.09,.15),p*vec2(.09,.15)));
 for(int i=0;i<8;i++){float e=length(p-ch[i].xy)/ch[i].z;totalEmissiveRadiance+=c*cc[i]*pow(max(0.,1.-e),2.)*(1.5+.25*sin(uT*7.+float(i)*2.)+uF);}
 vec2 l=abs(abs(p)-vec2(${L.toFixed(1)},${W.toFixed(1)}));float e1=abs(p.y)<${W.toFixed(1)}?l.x:length(vec2(l.x,l.y)),e2=abs(p.x)<${L.toFixed(1)}?l.y:e1;if(abs(p.x)>${L.toFixed(1)}&&abs(p.y)<${W.toFixed(1)})e2=l.x;
 totalEmissiveRadiance+=vec3(.05,.3,1.)*exp(-min(e1,e2)*4.5)*(.42+uF*.4);
#endif
`).replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=normalize(normal+(viewMatrix*vec4(gN,0.,0.)).xyz);').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.32,gH);')};
  {const nx=cal?46:34,ny=cal?48:36,g=new T.PlaneGeometry(1,1,nx,ny),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)*2,x=-64+92*u,y=Math.sign(v)*(14*Math.abs(v)+76*Math.abs(v)**3);p.setXYZ(i,x,y,altura(x,y))}g.computeVertexNormals();K.pon(g,mArena)}

  /* MAR: olas en el vértice; color por profundidad, rompientes, encaje de espuma y destellos en el fragmento */
  const OLA=COSTA+'uniform float uT;float fase(float d,float n){return fract((d+uT*.62+n*2.2)/3.7);}\n';
  const mMar=new T.ShaderMaterial({transparent:true,uniforms:{uT,uF,tA:{value:tA},cO:U(P.orilla),cMe:U(P.medio),cH:U(P.hondo),cE:U(P.espuma),cC:U(P.horiz),cZ:U(P.alto),cB:U(P.brillo)},
    vertexShader:OLA+`varying vec3 vW;uniform sampler2D tA;void main(){vec3 p=position;float d=p.x-costa(p.y),n=texture2D(tA,vec2(p.y*.022,uT*.004)).a,f=fase(d,n),e=smoothstep(.3,2.5,d)*(1.-smoothstep(9.,16.,d));
 p.z+=e*.3*(exp(-f*6.)+exp(-(1.-f)*14.))+smoothstep(4.,14.,d)*(sin(p.x*.5+uT*.9+p.y*.2)+sin(p.y*.42-uT*.7+p.x*.13))*.07;vW=p;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader:DEF+OLA+`varying vec3 vW;uniform float uF;uniform sampler2D tA;uniform vec3 cO,cMe,cH,cE,cC,cZ,cB;
void main(){vec2 p=vW.xy;float D=length(cameraPosition-vW),lej=smoothstep(35.,150.,D),n=texture2D(tA,vec2(p.y*.022,uT*.004)).a,d=p.x-costa(p.y);
 vec4 a=texture2D(tA,p*.13+vec2(-uT*.022,uT*.013)),b=texture2D(tA,p.yx*.071+vec2(uT*.011,-uT*.017)),c=texture2D(tA,p*.27+vec2(-uT*.03,0.));
 vec2 g=(a.rg+b.rg-1.)*(1.-lej*.75);vec3 N=normalize(vec3(g*${anime?'1.1':'.55'},1.)),V=normalize(cameraPosition-vW);
 float w=(a.a+b.a-1.);
#ifdef ANIME
 float dp=d+w*2.4;vec3 col=mix(cO,cMe,smoothstep(1.4,1.55,dp)*.55+smoothstep(3.1,3.25,dp)*.45);col=mix(col,mix(cMe,cH,.45),smoothstep(6.3,6.5,dp));col=mix(col,cH,smoothstep(12.,12.4,dp));
 col=mix(col,vec3(1.),smoothstep(.76,.82,c.b)*.2*(1.-smoothstep(1.,7.,d))*smoothstep(.2,1.,d));
#else
 float dp=d+w*1.3;vec3 col=mix(cO,cMe,smoothstep(.2,4.2,dp));col=mix(col,cH,smoothstep(3.6,13.,dp));
 col+=cO*pow(a.b*c.b,1.3)*.55*(1.-smoothstep(1.5,7.,d));col*=1.+w*.5;
#endif
 float fr=.03+.97*pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N);vec3 ref=mix(cC,cZ,smoothstep(0.,.45,abs(R.z)));col=mix(col,ref,fr*${anime?'.45':noche?'.6':'.45'});
 float sp=max(dot(R,normalize(vec3(.85,-.12+${noche?'.4':'0.'},.5))),0.);
#ifdef ANIME
 col=mix(col,cB,smoothstep(.93,.95,sp)*smoothstep(.8,.86,c.b)*smoothstep(.56,.62,b.a)*.7);
#else
 col+=cB*(pow(sp,${noche?'60.':'160.'})*${noche?'.8':'.35'}+pow(sp,9.)*${noche?'.08':'.0'});
#endif
 float sw=sin(uT*.55+n*5.)*.42-.35,k=d-sw+(c.a-.5)*.35;
 float f=fase(d,n),env=smoothstep(.5,1.7,d)*(1.-smoothstep(6.5,12.5,d))*smoothstep(.3,.5,texture2D(tA,vec2(p.y*.03+floor((d+uT*.62+n*2.2)/3.7)*.37,.2)).a+.06);
 float cr=smoothstep(.0,.03,f)*(1.-smoothstep(.05,.13+.06*c.a,f)),es=(1.-smoothstep(.08,.6,f))*${anime?'c.b':'max(a.b,c.b)'};
 float bo=1.-smoothstep(.08,.3+.35*c.a,k),en=(1.-smoothstep(.1,1.9,k))*${anime?'c.b':'max(c.b,a.b*.8)'};
#ifdef ANIME
 float fo=max(max(step(.45,cr),smoothstep(.6,.66,es))*step(.35,env),max(step(.4,bo),smoothstep(.42,.48,en)));
#else
 float fo=clamp(max((cr+es*.45*smoothstep(.1,.7,es))*env,bo*(.65+.5*c.b)+en*.7),0.,1.);
#endif
 col=mix(col,cE${noche?'*(.8+uF*.6)':''},fo*(1.-lej));
 float al=smoothstep(0.,.07,k)*max(fo,mix(.3,1.,smoothstep(0.,3.4,d)));col=mix(col,cC,smoothstep(70.,225.,D)*${noche?'.8':'.9'});
 gl_FragColor=vec4(col,al);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
  {const n=[24,36,46][cal],g=new T.PlaneGeometry(1,1,n,n),p=g.attributes.position;for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=p.getY(i)*2;p.setXYZ(i,9.5+225*u**2.5,Math.sign(v)*200*Math.abs(v)**2.3,-.03)}const m=K.pon(g,mMar);m.frustumCulled=false;m.receiveShadow=false}

  /* CONSTRUCTOR: cada pieza cae en un cajón; al final cada cajón es una sola malla con color por vértice */
  const caj={mate:[],fondo:[],brillo:[],luz:[],tela:[],cinta:[],lejos:[]};let G=null;
  const add=(b,g,c,x=0,y=0,z=0,o={})=>{if(b==='luz'&&!noche)b='mate';if(b==='mate'&&G&&G.elements[12]<-12)b='fondo';if(g.index)g=g.toNonIndexed();if(o.s)g.scale(...o.s);if(o.rx)g.rotateX(o.rx);if(o.ry)g.rotateY(o.ry);if(o.rz)g.rotateZ(o.rz);g.translate(x,y,z);
    const p=g.attributes.position,n=p.count,a=new Float32Array(n*3),q=typeof c==='function'?null:C(c);g.computeBoundingBox();const z0=g.boundingBox.min.z,h=g.boundingBox.max.z-z0||1,ao=b==='luz'?1:o.ao??.78;   // ao: más oscuro abajo, da volumen
    for(let i=0;i<n;i++){const k=q||C(c(p.getX(i),p.getY(i),p.getZ(i),i)),f=ao+(1-ao)*Math.min(1,(p.getZ(i)-z0)/h*1.3);a[i*3]=k.r*f;a[i*3+1]=k.g*f;a[i*3+2]=k.b*f}
    g.setAttribute('color',new T.BufferAttribute(a,3));g.deleteAttribute('uv');if((b==='tela'||b==='cinta')&&!g.attributes.mece)g.setAttribute('mece',new T.BufferAttribute(new Float32Array(n),1));if(G)g.applyMatrix4(G);caj[b].push(g)};
  const en=(x,y,rz,f,z=altura(x,y))=>{G=new T.Matrix4().makeRotationZ(rz).setPosition(x,y,z);f();G=null};
  const caja=(b,w,d,h,c,x,y,z,o)=>add(b,new T.BoxGeometry(w,d,h).translate(0,0,o?.cen?0:h/2),c,x,y,z,o),cil=(b,r1,r2,h,c,x,y,z,o={})=>add(b,new T.CylinderGeometry(r2,r1,h,o.n||8).rotateX(PI/2).translate(0,0,h/2),c,x,y,z,o),esf=(b,R,c,x,y,z,o={})=>add(b,new T.SphereGeometry(R,o.n||10,o.m||7).rotateX(PI/2),c,x,y,z,o);
  const palo=(b,p,q,R,c,n=6)=>{const a=new V3(...p),e=new V3(...q),l=a.distanceTo(e);add(b,new T.CylinderGeometry(R,R,l,n,1,b==='luz'||R<.03).applyQuaternion(new T.Quaternion().setFromUnitVectors(new V3(0,1,0),e.clone().sub(a).normalize())),c,...a.add(e).multiplyScalar(.5).toArray(),{ao:.9})};
  const sopa=(b,v,c,me,o={})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.computeVertexNormals();if(me)g.setAttribute('mece',new T.Float32BufferAttribute(me,1));add(b,g,c,0,0,0,{ao:1,...o})};   // triángulos sueltos
  const luz=(R,c,x,y,z)=>add('luz',new T.OctahedronGeometry(R*1.15),c,x,y,z),brillos=[];const foco=(x,y,z,c,t,tipo=0)=>{if(noche){const v=new V3(x,y,z);if(G)v.applyMatrix4(G);brillos.push([v.x,v.y,v.z,new T.Color(c),t,tipo])}};
  const neon=(p,q,c,R=.03)=>{if(noche){palo('luz',p,q,R,c,4);const n=Math.max(1,Math.round(Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])/.55));for(let i=0;i<=n;i++)foco(...p.map((v,k)=>v+(q[k]-v)*i/n),c,.6)}};

  /* MUEBLES DE PLAYA */
  const sombrilla=(x,y,c1,c2,inc=.12,R=1.25,h=2.25)=>en(x,y,0,()=>{const n=16,A=[[0,.0],[.5,-.09],[.86,-.27],[1,-.4]],v=[],co=[],pt=(k,i)=>{const a=i/n*2*PI,q=A[k],X=Math.cos(a)*q[0]*R,Y=Math.sin(a)*q[0]*R,Z=q[1]*R*.95+(k===3&&i%2?.0:0);return[X*Math.cos(inc)+Z*Math.sin(inc),Y,h+Z*Math.cos(inc)-X*Math.sin(inc)]};
    for(let k=0;k<3;k++)for(let i=0;i<n;i++){const a=pt(k,i),b=pt(k+1,i),c=pt(k+1,i+1),d=pt(k,i+1);v.push(...a,...b,...c);co.push(i);if(k)v.push(...a,...c,...d),co.push(i)}
    for(let i=0;i<n;i++){const a=pt(3,i),b=pt(3,i+1),m=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2-.17];v.push(...a,...m,...b);co.push(i)}
    sopa('tela',v,(X,Y,Z,i)=>(co[i/3|0]>>1)%2?c1:c2);palo('mate',[0,0,-.2],[Math.sin(inc)*0,0,h],.032,P.b);esf('mate',.07,c1,.01,0,h+.05,{n:6,m:5});
    if(noche)for(let i=0;i<n;i+=2){const a=pt(3,i);luz(.045,i%4?'#ff4fd8':'#3df2ff',...a);foco(...a,i%4?'#ff4fd8':'#3df2ff',.42)}});
  const tumbona=(x,y,rz,c)=>en(x,y,rz,()=>{caja('mate',1.25,.62,.05,P.b,-.25,0,.3);for(let i=0;i<5;i++)caja('mate',.2,.56,.035,i%2?P.b:c,-.76+i*.235,0,.345);caja('mate',.75,.62,.05,P.b,.64,0,.5,{ry:-.62,cen:1});caja('mate',.68,.54,.05,c,.62,0,.54,{ry:-.62,cen:1});for(const a of[-.8,.32])for(const b of[-.27,.27])caja('mate',.05,.05,.3,P.madera2,a,b,0);caja('mate',.2,.4,.09,P.b,.8,0,.7,{ry:-.62,cen:1})});
  const toalla=(x,y,rz,c1,c2,l=1.75,w=.85)=>en(x,y,rz,()=>{const g=new T.PlaneGeometry(l,w,14,3),p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,.03+.018*Math.sin(p.getX(i)*7+p.getY(i)*3));g.computeVertexNormals();add('mate',g,(X,Y,Z,i)=>((i/6|0)%14/2|0)%2?c1:c2,0,0,0,{ao:1})});
  const nevera=(x,y,rz,c)=>en(x,y,rz,()=>{caja('brillo',.62,.4,.34,c,0,0,0);caja('brillo',.66,.44,.09,P.b,0,0,.34);palo('brillo',[-.3,-.24,.3],[.3,-.24,.3],.02,P.b);if(r()<.6)for(const[a,b,q]of[[-.15,.05,P.f],[.1,-.05,P.c]])cil('brillo',.04,.035,.2,q,a,b,.43,{n:6})});
  const tabla=(x,y,rz,c1,c2,inc=.16)=>en(x,y,rz,()=>{const s=new T.Shape(),n=12,hw=t=>.29*Math.sin(PI*Math.min(1,t*.93+.07))**.62*(t>.55?1-(t-.55)*.35:1);for(let i=0;i<=n;i++)s[i?'lineTo':'moveTo'](hw(i/n),i/n*2.3);for(let i=n;i>=0;i--)s.lineTo(-hw(i/n),i/n*2.3);
    const g=new T.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),p=g.attributes.position;g.rotateX(PI/2);g.rotateZ(PI/2);void p;add('brillo',g,c1,0,0,0,{ry:inc,ao:.92});
    const f=(u,v,t0,t1)=>{const q=[],m=10;for(let i=0;i<m;i++){const a=t0+(t1-t0)*i/m,b=t0+(t1-t0)*(i+1)/m,z=e=>[-.012,0,e*2.3],A=z(a),B=z(b),ya=hw(a)*u,yb=hw(b)*u,za=hw(a)*v,zb=hw(b)*v;q.push(A[0],ya,A[2],B[0],zb,B[2],A[0],za,A[2],A[0],ya,A[2],B[0],yb,B[2],B[0],zb,B[2])}return q};sopa('brillo',f(.32,-.32,.03,.97),c2,null,{ry:inc});sopa('brillo',f(.98,-.98,.62,.74),c2,null,{ry:inc})});
  const antorcha=(x,y,h=1.75)=>en(x,y,0,()=>{palo('mate',[0,0,-.1],[0,0,h],.035,P.madera2);cil('mate',.05,.1,.22,P.madera,0,0,h);cil('mate',.105,.105,.03,P.c,0,0,h+.13);if(noche){esf('luz',.07,'#ffe08a',0,0,h+.26,{s:[1,1,1.5],n:6,m:5});foco(0,0,h+.42,'#ff9a2e',.75,1);foco(0,0,h+.35,'#ff6a1f',2.6)}});
  const bandera=(x,y,h,c1,c2,rz=.5,w=1,a=.62)=>en(x,y,rz,()=>{palo('mate',[0,0,-.1],[0,0,h],.03,P.b);esf('mate',.055,P.c,0,0,h+.03,{n:6,m:4});const g=new T.PlaneGeometry(w,a,8,2).rotateX(PI/2).translate(w/2+.03,0,h-a/2-.05).toNonIndexed(),p=g.attributes.position;g.setAttribute('mece',new T.Float32BufferAttribute(Array.from({length:p.count},(_,i)=>-p.getX(i)/w*.16),1));add('tela',g,(X,Y,Z)=>Z>h-a/2-.05?c1:c2,0,0,0,{ao:1})});
  const cuerda=(p,q,c,n)=>{let a=p;const v=i=>{const t=i/n;return[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,p[2]+(q[2]-p[2])*t-1.9*t*(1-t)*c]},co=[P.a,P.c,P.d,P.b,P.e,P.f],ne=['#ffd23c','#ff4fd8','#3df2ff','#7dff6a'];for(let i=1;i<=n;i++){const b=v(i),d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]];palo('cinta',a,b,.012,P.b,3);
    if(noche){const m=a.map((e,k)=>(e+b[k])/2-(k===2?.09:0)),k=ne[i%4];luz(.07,k,...m);foco(...m,k,.8)}else{const u=.14,s=.86,A=a.map((e,k)=>e+d[k]*u),B=a.map((e,k)=>e+d[k]*s),M=a.map((e,k)=>e+d[k]*.5-(k===2?.34:0)),z=co[i%6];sopa('cinta',[...A,...M,...B],z,[0,.09,0])}a=b}};

  /* CARTELES bajos: marcas inventadas en una sola imagen */
  const MARCAS=[['REMATE',P.a,P.b,P.c],['SOL',P.c,'#7a2a10',P.b],['OLA',P.d,P.b,P.b],['BRISA',P.b,P.d,P.a],['PALMAR',P.f,P.b,P.c],['MAREA','#1f5fd0',P.b,P.c],['COCO',P.e,P.b,P.b],['ARENA',P.b,P.a,P.c]],tan=2.9,alt=.72,marcas=[];
  const tCar=K.tela(1024,1024,(g,w,h)=>MARCAS.forEach(([t,f,c,d],i)=>{const a=w/2,b=h/4,x=(i%2)*a,y=(i>>1)*b;g.save();g.beginPath();g.rect(x,y,a,b);g.clip();const ne=['#ff2e9a','#ffb020','#19d8ff','#c03cff','#2bdc8c','#3f8cff','#ff5fd0','#ff6a3c'][i];
    g.fillStyle=noche?'#160c33':f;g.fillRect(x,y,a,b);g.globalAlpha=noche?.4:.9;g.fillStyle=noche?ne:d;if(i%3===0){for(let k=0;k<3;k++){g.beginPath();g.moveTo(x+a*.86+k*34-20,y);g.lineTo(x+a*.86+k*34,y);g.lineTo(x+a*.72+k*34,y+b);g.lineTo(x+a*.72+k*34-20,y+b);g.fill()}}else if(i%3===1){g.beginPath();g.arc(x+a*.93,y+b*.98,b*.52,0,7);g.fill();for(let k=0;k<9;k++){const q=PI+k*PI/8;g.beginPath();g.arc(x+a*.93+Math.cos(q)*b*.72,y+b*.98+Math.sin(q)*b*.72,9,0,7);g.fill()}}else for(let k=0;k<2;k++){g.beginPath();g.moveTo(x,y+b);for(let u=0;u<=a;u+=8)g.lineTo(x+u,y+b*(.84+k*.1)+Math.sin(u*.035+k*2)*13);g.lineTo(x+a,y+b);g.globalAlpha=noche?.35:.4+k*.4;g.fill()}
    g.globalAlpha=1;g.font=`italic 900 ${t.length>5?116:138}px "Arial Black",Impact,sans-serif`;g.textAlign='center';g.textBaseline='middle';const X=x+a*.46,Y=y+b*.52,mx=a*.8;
    if(noche){g.shadowColor=ne;g.shadowBlur=26;g.lineWidth=9;g.strokeStyle=ne;g.strokeText(t,X,Y,mx);g.shadowBlur=10;g.fillStyle='#fff6ff';g.fillText(t,X,Y,mx);g.shadowBlur=0;g.lineWidth=12;g.strokeRect(x+6,y+6,a-12,b-12)}else{g.fillStyle='rgba(0,0,0,.18)';g.fillText(t,X+6,Y+7,mx);g.fillStyle=c;g.fillText(t,X,Y,mx);if(real){g.fillStyle='rgba(70,45,20,.07)';for(let k=0;k<60;k++)g.fillRect(x+r()*a,y+b*(.7+r()*.3),r()*60,3)}}g.restore()}));
  const cartel=(x,y,rz,i,l=tan,h=alt,z0=.04)=>en(x,y,rz,()=>{const inc=.16;caja('mate',l+.06,.05,h+.06,noche?'#241548':P.b,0,.045,z0-.03,{rx:-inc});for(const s of[-1,1])palo('mate',[s*l*.36,.12,z0+h*.6],[s*l*.36,.42,-.02],.025,P.madera2,4);
    const g=new T.PlaneGeometry(l,h).rotateX(PI/2).translate(0,0,h/2).rotateX(-inc).translate(0,-.012,z0),u=g.attributes.uv;for(let k=0;k<4;k++)u.setXY(k,(i%2+u.getX(k))*.5,1-((i>>1)+1-u.getY(k))*.25);g.applyMatrix4(G);marcas.push(g.toNonIndexed())});
  [1,0,2].forEach((i,k)=>cartel(10.78,3.05-k*3.05,-PI/2,i));
  [5,3,4,0,6].forEach((i,k)=>cartel(-6.2+k*3.1,5.86,0,i));[7,0,-1,2,1].forEach((i,k)=>i>=0&&cartel(-6.2+k*3.1,-5.86,PI,i));

  /* SILLA DEL ÁRBITRO */
  en(0,-5.6,PI/2,()=>{const m=P.b,a=noche?'#19d8ff':P.a;for(const y of[-.34,.34]){palo('mate',[.5,y,0],[.2,y*.8,1.75],.035,m);palo('mate',[-.5,y,0],[-.2,y*.8,2.6],.035,m);palo('mate',[-.2,y*.8,2.05],[.24,y*.8,2.05],.03,P.madera2);palo('mate',[.24,y*.8,1.75],[.24,y*.8,2.05],.025,m)}for(let i=1;i<6;i++){const t=i/6;palo('mate',[.5-.3*t,-.33,1.75*t],[.5-.3*t,.33,1.75*t],.025,P.madera2)}caja('mate',.52,.62,.06,P.madera,0,0,1.72);caja('mate',.05,.6,.42,a,-.215,0,2.12,{ry:-.0});caja('mate',.34,.6,.05,P.madera2,.42,0,1.02);neon([.27,-.3,1.72],[.27,.3,1.72],a)});

  /* TORRE DE SALVAVIDAS (esquina izquierda, junto al mar) */
  en(11.7,6.75,-PI/2-.32,()=>{const a=P.a,b=P.b,z=1.35;for(const x of[-.8,.8])for(const y of[-.7,.8])palo('mate',[x*1.22,y*1.2,-.35],[x,y,z],.07,P.madera2);palo('mate',[-.95,-.8,.25],[.8,-.75,1.2],.04,P.madera2);palo('mate',[.95,-.8,.25],[-.8,-.75,1.2],.04,P.madera2);
    caja('mate',2.1,2.05,.1,P.madera,0,.0,z);for(let i=0;i<7;i++)caja('mate',.26,2.07,.02,i%2?P.madera:P.madera2,-.9+i*.3,0,z+.1);
    const h=z+.12;for(let i=0;i<8;i++)caja('mate',.2,1.2,1.35,i%2?a:b,-.7+i*.2,.36,h,{ao:.85});caja('mate',.74,.06,.56,noche?'#ffe08a':'#3a6b7d',0,-.26,h+.62);caja('mate',.86,.05,.07,b,0,-.29,h+.56);caja('mate',.86,.05,.07,b,0,-.29,h+1.15);
    const t=h+1.35;sopa('mate',[[-1.1,-.6,t],[1.1,-.6,t],[1.1,.35,t+.55],[-1.1,-.6,t],[1.1,.35,t+.55],[-1.1,.35,t+.55],[1.1,1.25,t],[-1.1,1.25,t],[-1.1,.35,t+.55],[1.1,1.25,t],[-1.1,.35,t+.55],[1.1,.35,t+.55],[1.1,-.6,t],[1.1,1.25,t],[1.1,.35,t+.55],[-1.1,1.25,t],[-1.1,-.6,t],[-1.1,.35,t+.55],[-1.1,-.6,t],[1.1,1.25,t],[1.1,-.6,t],[-1.1,-.6,t],[-1.1,1.25,t],[1.1,1.25,t]].flat(),(X,Y,Z,i)=>i<12?(noche?P.d:P.c):b);
    for(const x of[-1,1]){palo('mate',[x,-.98,h],[x,-.98,h+.62],.03,b);palo('mate',[x,-.98,h+.6],[x,.9,h+.6],.03,b)}for(const q of[.3,.6])palo('mate',[-1,-.98,h+q],[-.35,-.98,h+q],.025,b),palo('mate',[1,-.98,h+q],[.35,-.98,h+q],.025,b);
    for(const x of[-.27,.27])palo('mate',[x,-1.75,-.3],[x,-.98,h],.035,b);for(let i=1;i<6;i++)palo('mate',[-.27,-1.75+.77*i/6,-.3+(h+.3)*i/6],[.27,-1.75+.77*i/6,-.3+(h+.3)*i/6],.028,b);
    add('mate',new T.TorusGeometry(.2,.065,6,14).rotateX(PI/2),(X,Y,Z,i)=>((Math.atan2(Z-h-.38,X-.68)/PI*4+8|0)>>1)%2?P.b:'#ff6a1f',.68,-1.03,h+.38,{ao:1});
    neon([-1.05,-1.02,z+.05],[1.05,-1.02,z+.05],'#19d8ff');neon([-1.1,-.6,t],[1.1,-.6,t],'#ff2e9a');neon([-1.1,.35,t+.58],[1.1,.35,t+.58],'#ffb020');neon([-1.1,-.6,t],[-1.1,.35,t+.55],'#ff2e9a');neon([1.1,-.6,t],[1.1,.35,t+.55],'#ff2e9a');if(noche)foco(0,-.35,h+.9,'#ffd98a',1.6)});
  bandera(11.0,7.9,4.3,P.a,P.c,-.9,1.15,.7);

  /* TABLAS DE SURF, esquina derecha */
  en(11.35,-6.2,0,()=>{for(const y of[-.95,.95]){palo('mate',[.1,y,-.1],[.3,y,1.15],.045,P.madera2)}palo('mate',[.27,-1.05,1.05],[.27,1.05,1.05],.04,P.madera);palo('mate',[.18,-1.05,.45],[.18,1.05,.45],.035,P.madera)});
  [[P.c,P.a],[P.d,P.b],[P.a,P.b],[P.f,P.c]].slice(0,cal?4:3).forEach((c,i)=>tabla(11.0+.02*i,-5.45-i*.52,-.04+i*.03,c[0],c[1],.15+.02*(i%2)));

  /* ZONA DE DESCANSO a los lados */
  sombrilla(8.7,-7.0,P.a,P.b,.16,1.3,2.15);tumbona(8.35,-6.15,PI-.18,P.a);tumbona(8.6,-7.9,PI+.12,P.d);nevera(9.75,-6.1,.4,P.a);toalla(9.9,-7.2,.5,P.c,P.b);
  sombrilla(8.3,7.7,P.d,P.b,.14,1.25,2.2);tumbona(7.9,8.4,PI+.1,P.c);toalla(9.3,6.4,-.3,P.e,P.b);nevera(8.35,6.55,-.3,P.d);
  sombrilla(5.3,-8.6,P.c,P.b,-.1);tumbona(5.1,-7.7,PI/2+1.3,P.f);tumbona(5.4,-9.6,PI/2+1.6,P.e);
  toalla(-8.7,-6.5,.4,P.d,P.b);nevera(-7.7,6.6,1.2,P.f);toalla(-9.2,6.7,-.5,P.a,P.b);
  if(cal){sombrilla(-11.5,-8.6,P.f,P.b,.1);tumbona(-11.3,-7.6,.3,P.f);sombrilla(-12.5,8.8,P.e,P.b,-.12);tumbona(-12.2,7.8,-.2,P.e);sombrilla(14.6,-13,P.c,P.b);sombrilla(14.2,14,P.a,P.b,-.1);sombrilla(-20,-12,P.c,P.a);nevera(-10.9,-9.6,.2,P.c)}
  // castillo de arena, cubo y pala
  en(10.8,5.25,.3,()=>{const s=P.arena;cil('mate',.42,.36,.14,s,0,0,-.02,{n:10});for(const[x,y]of[[-.2,-.2],[.2,-.2],[.2,.2],[-.2,.2]]){cil('mate',.1,.085,.3,s,x,y,.1,{n:8});cil('mate',.11,0,.13,s,x,y,.4,{n:8})}cil('mate',.15,.12,.42,s,0,0,.1,{n:8});cil('mate',.15,0,.18,s,0,0,.52,{n:8});palo('mate',[0,0,.66],[0,0,.9],.008,P.b,3);sopa('tela',[0,0,.9,0,0,.78,.16,0,.84],P.a,[0,0,-.05])});
  en(10.35,-5.85,0,()=>{cil('brillo',.11,.15,.24,P.c,0,0,0,{n:10});palo('brillo',[.25,.05,.02],[.6,.16,.03],.018,P.a,4);caja('brillo',.16,.12,.02,P.a,.66,.18,.02,{rz:.3})});
  // chanclas, estrellas de mar y conchas en la arena
  for(const[x,y,q]of[[-9.7,5.75,.4],[8.9,-5.75,2],[9.7,5.9,1]])en(x,y,q,()=>{for(const s of[0,.2]){caja('mate',.27,.11,.03,noche?P.d:P.a,s*.3,s,.005);palo('mate',[s*.3+.08,s,.03],[s*.3-.01,s+.05,.05],.012,P.b,3);palo('mate',[s*.3+.08,s,.03],[s*.3-.01,s-.05,.05],.012,P.b,3)}});
  for(let i=0;i<(cal?16:7);i++){const y=-7+r()*14,x=costa(y)-.75-r()*.6,q=r()*6,R=.07+r()*.07,v=[];if(i%2)esf('mate',R*.7,i%4>1?P.b:P.e,x,y,altura(x,y)+.01,{s:[1,.8,.5],n:6,m:4});else{for(let k=0;k<5;k++){const a=q+k*PI*.4,f=a+PI*.2,j=a-PI*.2,z=altura(x,y);v.push(x,y,z+.06,x+Math.cos(j)*R*.45,y+Math.sin(j)*R*.45,z+.02,x+Math.cos(a)*R*1.5,y+Math.sin(a)*R*1.5,z+.02,x,y,z+.06,x+Math.cos(a)*R*1.5,y+Math.sin(a)*R*1.5,z+.02,x+Math.cos(f)*R*.45,y+Math.sin(f)*R*.45,z+.02)}sopa('mate',v,noche?P.e:'#ff8a4a')}}
  // bafles y antorchas junto a los carteles del fondo
  for(const s of[-1,1]){en(11.35,s*4.65,-PI/2-s*.25,()=>{caja('brillo',.62,.5,1.15,noche?'#1a1030':'#33383f',0,0,-.05,{ao:.9});for(const[z,R]of[[.35,.23],[.83,.14]]){add('brillo',new T.CylinderGeometry(R,R,.05,14),noche?'#ff2e9a':'#5b636d',0,-.26,z);add('brillo',new T.CylinderGeometry(R*.6,R*.6,.07,10),'#15171b',0,-.26,z)}neon([-.31,-.26,-.02],[-.31,-.26,1.08],'#19d8ff',.02);neon([.31,-.26,-.02],[.31,-.26,1.08],'#19d8ff',.02)})}
  for(const[x,y]of[[10.75,6.0],[10.75,-5.05],[4.9,6.25],[4.9,-6.25],[-7.9,6.2],[-7.9,-6.2]])antorcha(x,y);

  /* GUIRNALDAS: banderines de día, bombillas de noche */
  const po=[[-7.2,6.5],[-1.2,6.5],[4.6,6.6],[10.95,5.35]],nc=cal?9:6;for(const s of[1,-1]){po.forEach(([x,y])=>{palo('mate',[x,s*y,-.2],[x,s*y,3.5],.045,P.madera);esf('mate',.07,P.a,x,s*y,3.52,{n:6,m:4})});for(let i=0;i<3;i++)cuerda([po[i][0],s*po[i][1],3.45],[po[i+1][0],s*po[i+1][1],3.45],1,nc)}cuerda([10.95,5.35,3.45],[10.95,-5.35,3.45],1.25,cal?16:11);

  /* GRADA pequeña a la izquierda */
  const gente=[],lados=[];const fil=3,porF=[4,7,10][cal];for(let f=0;f<fil;f++){const y=7.45+f*.85,z=.34+f*.36;caja('mate',10.6,.42,.07,f%2?P.madera:P.madera2,-1,y,z);caja('mate',10.6,.4,.05,noche?'#2c1a55':P.d,-1,y-.42,z-.28);caja('mate',10.6,.03,.2,f%2?P.c:P.a,-1,y-.22,z-.13);for(let x=-6;x<=4.1;x+=2.5)caja('mate',.08,.38,z+.02,P.madera2,x,y,0);neon([-6.3,y-.24,z+.07],[4.3,y-.24,z+.07],['#ff2e9a','#19d8ff','#ffb020'][f],.022);for(let i=0;i<porF;i++)if(r()<.93)gente.push([-5.9+(i+.5)*(9.8/porF)+(r()-.5)*.25,y+.02,z+.07,-PI/2+(r()-.5)*.5])}
  for(const x of[-6.35,4.35])palo('mate',[x,7.1,.95],[x,9.3,1.95],.035,P.b),palo('mate',[x,7.1,0],[x,7.1,.95],.035,P.b),palo('mate',[x,9.3,0],[x,9.3,1.95],.035,P.b);
  // bancos de tronco y gente a pie de cancha
  for(const[x0,x1,y,s]of[[5.6,7.6,6.65,1],[1.4,4.4,-6.75,-1],[6.1,7.5,-6.7,-1]]){add('mate',new T.CylinderGeometry(.17,.17,x1-x0,8).rotateZ(PI/2),P.madera2,(x0+x1)/2,y,.17);const n=Math.max(1,Math.round((x1-x0)/(cal?.8:1.2)));for(let i=0;i<n;i++)lados.push([x0+(i+.5)*(x1-x0)/n,y,.3,-s*PI/2+(r()-.5)*.6])}
  lados.push([8.05,-6.15,.36,PI-.2],[8.0,8.4,.36,PI],[0,-5.56,1.74,PI/2],[9.9,-7.25,.04,PI],[9.35,6.45,.04,PI-.4]);if(cal)lados.push([8.35,-7.9,.36,PI],[11.4,6.2,1.5,PI],[-15.3,4.9,.62,-2.4],[-15.7,8.1,.62,2.6],[-8.7,-6.5,.04,.7]);

  /* BAR DE PLAYA con techo de palma, detrás de la cancha */
  en(-17,6.6,0,()=>{const m=P.madera,n=P.madera2;for(let i=0;i<9;i++){caja('mate',.09,.34,1.02,i%2?m:n,.95,-1.36+i*.34,0);}for(const y of[-1.55,1.55])for(let i=0;i<5;i++)caja('mate',.36,.09,1.02,i%2?m:n,-.75+i*.38,y,0);caja('mate',.6,3.5,.08,noche?'#ff2e9a':P.c,1.05,0,1.02);caja('mate',.12,3.1,2,P.d,-.9,0,0);for(const z of[1.2,1.6])caja('mate',.3,2.8,.05,m,-.7,0,z);
    for(let i=0;i<14;i++)cil('brillo',.05,.035,.24,[P.a,P.f,P.c,P.d,P.e][i%5],-.68,-1.25+(i%7)*.41,i<7?1.25:1.65,{n:6});for(const x of[-.95,1.25])for(const y of[-1.75,1.75])palo('mate',[x,y,0],[x,y,2.4],.06,n);
    const te=real?'#b08d55':noche?'#7a4a6a':'#e3b45c';for(const[k,z,R]of[[0,2.15,2.75],[1,2.6,2],[2,3.02,1.2]])add('mate',new T.CylinderGeometry(.12+(2-k)*.45,R,.75,18,1,true).rotateX(PI/2),(X,Y,Z,i)=>((i/6|0)%2?te:C(te).clone().multiplyScalar(.82)),.1,0,z+.37,{ao:.6,s:[.86,1,1]});
    for(const y of[-1.2,0,1.2]){cil('mate',.2,.17,.06,P.a,1.85,y,.62,{n:10});palo('mate',[1.85,y,0],[1.85,y,.62],.035,n)}neon([1.38,-1.7,1.0],[1.38,1.7,1.0],'#19d8ff');neon([1.55,-2,2.2],[1.55,2,2.2],'#ff2e9a');if(noche)for(const y of[-1,0,1])foco(.6,y,1.7,'#ffb45a',2.2)});
  cartel(-15.18,6.6,PI/2,6,2,.5,2.05);
  // casetas de colores al fondo
  [[P.a,-11],[P.c,-8.2],[P.d,-5.4],[P.e,-2.6],[P.f,.2]].slice(0,cal?5:3).forEach(([c,y],i)=>en(-26,y,0,()=>{for(let k=0;k<6;k++)caja('mate',1.7,.29,1.95,k%2?P.b:c,0,-.75+k*.3,0,{ao:.86});caja('mate',.05,.72,1.5,P.madera2,.87,0,.05);const t=1.95;for(const s of[-1,1])caja('mate',2.1,1.25,.09,noche?P.d:P.madera,0,s*.5,t+.27,{rx:-s*.6,cen:1});sopa('mate',[.86,-.9,t,.86,.9,t,.86,0,t+.6],c);neon([1.06,-1,t-.02],[1.06,0,t+.62],['#ff2e9a','#19d8ff','#ffb020'][i%3],.025);neon([1.06,1,t-.02],[1.06,0,t+.62],['#ff2e9a','#19d8ff','#ffb020'][i%3],.025)}));
  bandera(-14.2,-9,3.8,P.d,P.b,.4);bandera(5.2,9.9,3.9,P.c,P.a,.3);bandera(-6.9,9.9,3.9,P.d,P.c,.3);

  /* ISLA Y NUBOSIDAD LEJANA: colores mezclados con el horizonte para dar distancia */
  {const h=new T.Color(P.horiz),mz=(c,k)=>new T.Color(c).lerp(h,k),k=noche?.12:.38;const lo=(x,y,R,z,c)=>add('lejos',new T.IcosahedronGeometry(1,2),(X,Y,Z)=>mz(c,k+(1-Math.min(1,Math.max(0,Z/z)))*.18),x,y,-.5,{s:[R,R*1.25,z],ao:.9});add('lejos',new T.CylinderGeometry(30,33,1.6,20).rotateX(PI/2),mz(P.arena,k),165,62,.2,{s:[.7,1.3,1]});
    lo(168,58,14,19,P.isla);lo(170,74,15,12,P.isla);lo(166,44,12,9,P.isla);lo(172,64,11,25,P.isla);lo(160,34,7,4,P.isla);lo(185,-55,20,10,P.isla);lo(188,-76,24,14,P.isla)
    if(noche){for(let i=0;i<14;i++)foco(146,42+i*2.6+r(),1.2+r()*2,i%3?'#ffd27a':'#ff4fd8',3)}
    // loma con vegetación detrás de la playa
    for(let i=0;i<(cal?24:12);i++){const a=-1.75+i/(cal?23:11)*3.5,R=48+r()*8,x=-Math.cos(a)*R,y=Math.sin(a)*R*1.15;if(x>4)continue;add('lejos',new T.IcosahedronGeometry(1,1),mz(P.hoja[i%2],noche?.05:.16),x,y,1.2,{s:[6+r()*4,7+r()*4,3.5+r()*4.5],rz:r()*3,ao:.5})}}

  /* PALMERAS: una sola malla repetida; tronco curvo y hojas con foliolos */
  const palma=(()=>{const v=[],c=[],m=[],N=[],t=(a,b,d,co,me,no)=>{for(const[i,p]of[a,b,d].entries()){v.push(...p);const q=co[i]||co[0];c.push(q.r,q.g,q.b);m.push(me[i]);N.push(...(no[i]||no[0]))}},cT=P.tronco.map(C),cH=P.hoja.map(C),osc=(q,k)=>q.clone().multiplyScalar(k);
    const eje=t=>[1.25*t*t,.18*Math.sin(t*3),5*t],nr=7,ns=cal?12:7;for(let s=0;s<ns;s++){const a=eje(s/ns),b=eje((s+1)/ns),ra=.19-.09*s/ns+(s?0:.07),rb=.165-.085*(s+1)/ns;for(let i=0;i<nr;i++){const p=i/nr*2*PI,q=(i+1)/nr*2*PI,P1=(o,R,g)=>[o[0]+Math.cos(g)*R,o[1]+Math.sin(g)*R,o[2]],n1=[Math.cos(p),Math.sin(p),-.1],n2=[Math.cos(q),Math.sin(q),-.1],A=P1(a,ra*1.13,p),B=P1(a,ra*1.13,q),D=P1(b,rb*.92,q),F=P1(b,rb*.92,p),x=[cT[s%2]],w=[a[2]/5*.25,b[2]/5*.25];t(A,B,D,x,[w[0],w[0],w[1]],[n1,n2,n2]);t(A,D,F,x,[w[0],w[1],w[1]],[n1,n2,n1])}}
    const[cx,cy,cz]=eje(1),q=semilla(5),nh=cal?12:9,nf=cal===2?15:10;for(let h=0;h<nh;h++){const an=h/nh*2*PI+(q()-.5)*.35,lar=2.15+q()*.55,su=h%3===0?.95:h%3===1?.5:.12,ca=Math.cos(an),sa=Math.sin(an),R=u=>{const d=lar*(u-.12*u*u*u);return[cx+ca*d,cy+sa*d,cz+su*u*1.5-(1.35+su*.75)*u*u*1.12]},base=cH[h%3===0?2:h%3===1?0:1];
      for(let f=0;f<nf;f++){const u=.1+.9*f/nf,u2=u+.9/nf*(anime?1:.82),a=R(u),b=R(Math.min(1,u2)),l=(anime?.6:.56)*Math.sin(PI*Math.min(1,.2+u*.74))**.7+.06,ad=.5;for(const s of[-1,1]){const pu=[a[0]-sa*s*l+ca*l*ad,a[1]+ca*s*l+sa*l*ad,a[2]-l*(.42+u*.2)],n=[ca*.35-sa*s*.3,sa*.35+ca*s*.3,.86],k=.8+.28*u;t(a,b,pu,[osc(base,k*.72),osc(base,k*.8),osc(base,k*1.12)],[.2+u,.2+u,.45+u*1.2],[n])}}}
    for(let i=0;i<5;i++){const g=new T.IcosahedronGeometry(.13,1),p=g.attributes.position,a=i*1.3,k=C(real?'#6d5a2f':noche?'#7a4a3a':'#8a5a2b');for(let j=0;j<p.count;j+=3){const z=[0,1,2].map(e=>[p.getX(j+e),p.getY(j+e),p.getZ(j+e)]);t(...z.map(w=>[cx+Math.cos(a)*.2+w[0],cy+Math.sin(a)*.2+w[1],cz-.17+w[2]]),[k],[.25,.25,.25],z.map(w=>w.map(e=>e/.13)))}}
    const g=new T.BufferGeometry();for(const[n,a,s]of[['position',v,3],['normal',N,3],['color',c,3],['mece',m,1]])g.setAttribute(n,new T.Float32BufferAttribute(a,s));return g})();
  const viento=(m,f)=>{m=m.clone();m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='attribute float mece;uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+f)};m.customProgramCacheKey=()=>f;return m};
  const mPal=viento(K.mat('#ffffff',{vc:true,lados:true,rough:real?.62:.5}),'float fa=instanceMatrix[3].x*1.7+instanceMatrix[3].y;transformed+=vec3(sin(uT*1.1+fa)*.1+sin(uT*2.7+fa+position.y*2.)*.035,cos(uT*.9+fa)*.08+sin(uT*2.3+position.x*2.)*.03,sin(uT*2.1+fa+position.x*1.7+position.y)*.075)*mece;');
  {const a=mPal.onBeforeCompile;mPal.onBeforeCompile=s=>{a(s);s.fragmentShader=s.fragmentShader.replace('#include <normal_fragment_begin>','#include <normal_fragment_begin>\nnormal=normalize(vNormal);if(!gl_FrontFacing)diffuseColor.rgb*=.78;')}}   // la luz atraviesa las hojas: el envés no queda negro
  // x, y, giro (hacia dónde se inclina), tamaño
  const pal=[[12.35,-7.7,2.5,1.02],[9.7,8.9,-2.3,1.05],[7.4,-11.2,2,1.1],[13.6,9.3,-.4,1.15],[-8.6,-11.6,.9,1.15],[-13,-9.4,1.4,1.05],[-10.4,10.2,-1,1.2],[1.5,11.6,-1.4,1.15],[-4,12.3,-2,1.3],[13.9,-10.5,.3,1.2],[-20.5,10.5,-2,1.2],[-21.5,-8.5,1,1.25],[-19.5,1.4,2.9,1.1],[-28.5,-13,.4,1.4],[-29,3,-.6,1.35],[-28,9,-1,1.5],[17.5,18,-.6,1.3]].slice(0,[9,13,17][cal]);
  {const m=new T.InstancedMesh(palma,mPal,pal.length),M=new T.Matrix4(),q=new T.Quaternion(),z=new V3(0,0,1);pal.forEach(([x,y,g,s],i)=>m.setMatrixAt(i,M.compose(new V3(x,y,altura(x,y)-.1),q.setFromAxisAngle(z,g),new V3(s,s,s))));m.castShadow=true;m.receiveShadow=false;m.frustumCulled=false;E.add(m);
    if(noche)pal.slice(0,14).forEach(([x,y,g,s],i)=>{const c=['#ff2e9a','#19d8ff','#c03cff'][i%3],n=7;for(let k=0;k<n;k++){const t=.08+k*.11,a=k*2.4,X=x+(Math.cos(g)*1.25*t*t+Math.cos(a)*.17)*s,Y=y+(Math.sin(g)*1.25*t*t+Math.sin(a)*.17)*s,Z=altura(x,y)+5*t*s;luz(.05,c,X,Y,Z);foco(X,Y,Z,c,.7)}})}

  /* FLOTANTES: dona, kayak y velero; se mecen moviendo la malla */
  const flota=(f,x,y,z=0)=>{const g0=caj.brillo;caj.brillo=[];f();const g=mergeGeometries(caj.brillo);caj.brillo=g0;const m=K.pon(g,K.mat('#ffffff',{vc:true,rough:.35}),x,y,z);m.receiveShadow=false;return m};
  const dona=flota(()=>{add('brillo',new T.TorusGeometry(.52,.21,8,20),(X,Y,Z,i)=>(Math.atan2(Y,X)/PI*4+8|0)%2?P.e:P.b,0,0,.08,{ao:.85})},14.7,-2.6);
  const kayak=flota(()=>{esf('brillo',1,P.c,0,0,.06,{s:[1.5,.36,.24],n:14,m:8});esf('brillo',1,P.a,0,0,.15,{s:[1.15,.24,.2],n:12,m:6});esf('brillo',.2,'#3a2a30',-.1,0,.3,{s:[1.7,.8,.35]});palo('brillo',[-.55,-.85,.42],[.45,.85,.42],.025,P.b);for(const s of[-1,1])esf('brillo',.16,P.d,-.05+s*.55,s*.95,.42,{s:[.9,1.5,.15],n:7,m:5})},16.4,3.3);
  const velero=flota(()=>{esf('brillo',1,P.b,0,0,.35,{s:[.85,2.7,.75],n:12,m:8});esf('brillo',1,P.a,0,0,.18,{s:[.83,2.6,.55],n:12,m:8});caja('brillo',.8,1.4,.45,P.madera,0,-.5,.85);palo('brillo',[0,.4,.7],[0,.4,7],.06,P.madera2);sopa('brillo',[0,.3,1.5,.25,-2.5,1.6,0,.3,6.7,0,.3,6.7,.25,-2.5,1.6,0,.3,1.5],(X,Y,Z)=>Z>3?P.b:P.c);sopa('brillo',[0,.55,1.3,.25,2.6,1.2,0,.5,6,0,.5,6,.25,2.6,1.2,0,.55,1.3],P.a)},44,12.5);
  velero.scale.setScalar(1.25);
  // boyas de la zona de baño
  for(let i=0;i<(cal?9:5);i++){const y=-9+i*2.3;esf('brillo',.17,i%2?P.b:'#ff6a1f',22+Math.sin(i*1.7)*.3,y,.05,{n:8,m:6})}
  // cangrejo que pasea por la orilla
  const cang=flota(()=>{const c=noche?'#ff4f6e':'#ef4b32';esf('brillo',.13,c,0,0,.09,{s:[.8,1.15,.62],n:8,m:6});for(const s of[-1,1]){for(let i=0;i<3;i++)palo('brillo',[-.05+i*.05,s*.1,.09],[-.09+i*.09,s*.27,0],.014,c,4);palo('brillo',[-.06,s*.1,.1],[-.2,s*.17,.12],.02,c,4);esf('brillo',.058,c,-.24,s*.16,.13,{s:[1.2,.8,.7],n:6,m:4});esf('brillo',.026,'#ffffff',-.09,s*.05,.2,{n:5,m:4})}},10.2,-4.2);cang.scale.setScalar(1.25);

  /* GAVIOTAS: vuelan en círculos dentro del sombreador */
  {const v=[],o=[],f=[],n=cal?8:4,ga=[[.34,0,0, -.3,.0,.02, .0,.09,.05],[.34,0,0, .0,-.09,.05, -.3,0,.02]];for(let i=0;i<n;i++)for(const s of[-1,1]){for(const t of[[.16,0,0,-.12,0,0,.1,s*.45,0],[-.12,0,0,-.06,s*.45,0,.1,s*.45,0],[.1,s*.45,0,-.06,s*.45,0,-.12,s*.95,0],ga[s>0?0:1]])for(let k=0;k<3;k++){v.push(...t.slice(k*3,k*3+3));o.push(i);f.push(Math.abs(t[k*3+1])>.8?1:0)}}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('id',new T.Float32BufferAttribute(o,1));g.setAttribute('pun',new T.Float32BufferAttribute(f,1));const m=K.pon(g,new T.ShaderMaterial({side:T.DoubleSide,uniforms:{uT,c:U(noche?'#b9a4ff':'#ffffff'),c2:U(noche?'#5a4a9a':'#5d6b7a')},vertexShader:'attribute float id,pun;uniform float uT;varying float vP;void main(){vP=pun;vec3 p=position;float y=abs(p.y),b=sin(uT*(5.+mod(id,3.))+id*2.)*smoothstep(-.3,.5,sin(uT*.5+id*1.9)+.35);p.z+=y*.22+y*b*.55;p*=.8;float R=5.+mod(id*3.7,6.),w=uT*(.22+.03*mod(id,4.))+id*2.4,c=cos(w),s=sin(w);vec3 q=vec3(-s*p.x-c*p.y,c*p.x-s*p.y,p.z);q+=vec3(17.+mod(id*5.3,9.)+c*R,mod(id*4.1,12.)-5.+s*R*1.3,4.5+mod(id*2.3,5.));gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);}',fragmentShader:'uniform vec3 c,c2;varying float vP;void main(){gl_FragColor=vec4(mix(c,c2,smoothstep(.45,.6,vP)),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'}));m.frustumCulled=false;m.receiveShadow=false}

  /* UNIR CAJONES */
  const une=(b,m,o)=>{if(caj[b].length){const g=mergeGeometries(caj[b]);caj[b].length=0;return K.pon(g,m,0,0,0,o)}};
  une('mate',K.mat('#ffffff',{vc:true,rough:real?.8:.6}),{sombra:true});une('fondo',K.mat('#ffffff',{vc:true,rough:real?.8:.6}));une('brillo',K.mat('#ffffff',{vc:true,rough:noche?.18:.35}),{sombra:true});une('lejos',K.mat('#ffffff',{vc:true,rough:1}),{recibe:false});
  const mTela=viento(K.mat('#ffffff',{vc:true,lados:true,rough:.8}),'transformed+=normal*sin(uT*6.5-(position.x+position.y)*4.5)*mece;transformed.z+=cos(uT*5.-(position.x+position.y)*3.)*mece*.35;');une('tela',mTela,{sombra:true,recibe:anime});une('cinta',mTela,{recibe:false});
  const mLuz=new T.MeshBasicMaterial({vertexColors:true});une('luz',mLuz,{recibe:false});
  {const m=K.mat('#ffffff',noche?{map:tCar,emi:'#ffffff',emiMapa:true,fza:.85,rough:.4}:{map:tCar,rough:.6});K.pon(mergeGeometries(marcas),m);marcas.length=0}
  // líneas: cinta azul; de noche brillan
  const azul=noche?'#2468dd':'#1f5fd0';K.lineas(L,W,azul,false);if(noche){const m=K.mat(azul);m.emissive.set('#2f7dff');m.emissiveIntensity=1.1}
  // halos y llamas: puntos que suman luz, una sola llamada
  let mHalo;if(brillos.length){const g=new T.BufferGeometry(),n=brillos;g.setAttribute('position',new T.Float32BufferAttribute(n.flatMap(b=>b.slice(0,3)),3));g.setAttribute('color',new T.Float32BufferAttribute(n.flatMap(b=>b[3].toArray()),3));g.setAttribute('dat',new T.Float32BufferAttribute(n.flatMap((b,i)=>[b[4],b[5],i*1.7%6.28]),3));
    mHalo=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,uniforms:{uT,uF,alto:{value:860}},vertexShader:'attribute vec3 color,dat;uniform float uT,uF,alto;varying vec3 vC,vD;void main(){vC=color*(.85+.15*sin(uT*3.+dat.z)+uF*.7*(.5+.5*sin(uT*14.+dat.z*3.)));vD=dat;vec4 p=viewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(dat.x*projectionMatrix[1][1]*alto*.5/-p.z,alto*.3);}',
      fragmentShader:'varying vec3 vC,vD;uniform float uT;void main(){vec2 p=gl_PointCoord*2.-1.;float a;vec3 c=vC;if(vD.y>.5){p.y=-p.y;p.x+=sin(p.y*4.-uT*9.+vD.z)*.13*(p.y+1.);float w=.42*(1.-smoothstep(-.9,.95,p.y))*smoothstep(-1.,-.6,p.y)+.02;a=1.-smoothstep(w*.35,w,abs(p.x));c=mix(vec3(1.,.35,.05),vec3(1.,.95,.55),a*(1.-smoothstep(-.5,.7,p.y)))*1.3;}else{float d=max(0.,1.-length(p));a=d*d*d*.62;}gl_FragColor=vec4(c*a,a);\n#include <colorspace_fragment>\n}'});
    const m=new T.Points(g,mHalo),v=new T.Vector2();m.frustumCulled=false;m.renderOrder=5;m.onBeforeRender=q=>{mHalo.uniforms.alto.value=q.getDrawingBufferSize(v).y;mHalo.uniformsNeedUpdate=true};E.add(m)}

  /* PÚBLICO */
  const ropa=noche?['#ff2e6e','#19d8ff','#ffb020','#c03cff','#f3e9ff','#2bdc8c']:real?['#c4473a','#e6b04a','#2f6f97','#f1e7d3','#5a8a4a','#d98a86','#3a4a6a']:undefined,pu=[K.publico(gente,ropa),K.publico(lados,ropa)];

  return{tick(t,dt,info){const f=info.fiesta||0;uT.value=t;uF.value+=(f-uF.value)*.12;for(const p of pu)p.tick(t,f);
    dona.position.set(14.7+Math.sin(t*.23)*.5,-2.6+Math.sin(t*.17)*.9,.06+Math.sin(t*1.3)*.05);dona.rotation.set(Math.sin(t*1.1)*.07,Math.cos(t*1.3)*.07,t*.12);
    kayak.position.set(16.4+Math.sin(t*.2+1)*.35,3.3+Math.sin(t*.13)*.8,.04+Math.sin(t*1.1+2)*.06);kayak.rotation.set(Math.sin(t*1.2)*.08,Math.sin(t*.9)*.05,1.25+Math.sin(t*.19)*.25);
    velero.position.y=12.5+Math.sin(t*.03)*7;velero.position.z=Math.sin(t*.8)*.1;velero.rotation.x=Math.sin(t*.7)*.04;velero.rotation.y=.07+Math.sin(t*.9)*.05;
    const c=Math.sin(t*.35)*1.6+Math.sin(t*1.1)*.25;cang.position.set(10.35,-4.1+c*.4,Math.abs(Math.sin(t*9))*.012);cang.rotation.z=Math.sin(t*2)*.08;if(noche)mLuz.color.setScalar(.95+.1*Math.sin(t*3)+uF.value*.4)}}}
