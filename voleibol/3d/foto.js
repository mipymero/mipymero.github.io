/* Fotos fijas estilo anime para la historia. No es un cuadro del juego: se posa a la gente, se dibuja por capas y se "revela":
   fondo suave como pintado, personajes con línea fina de tinta, filo de luz y resplandor. */
let Q=null;
const FRAG=`varying vec2 vU;uniform sampler2D tA,tC,tN,tD;uniform vec2 px,luz;uniform vec3 tono;uniform float des,cerca,lejos,osc,filo,solo,mas;
float prof(vec2 u){float z=texture2D(tD,u).x*2.-1.;return 2.*cerca*lejos/(lejos+cerca-z*(lejos-cerca));}
void main(){
  vec3 f=vec3(0.),br=vec3(0.);float n=0.;for(int i=0;i<44;i++){float a=float(i)*2.39996,q=sqrt((float(i)+.5)/44.);vec2 d=vec2(cos(a),sin(a))*q;vec3 c=texture2D(tA,vU+d*px*des).rgb;f+=c;n+=1.;vec3 g=texture2D(tA,vU+d*px*34.).rgb;br+=g*smoothstep(.72,1.05,dot(g,vec3(.3,.59,.11)));}
  f/=n;br/=44.;f=mix(f,tono*(.35+dot(f,vec3(.33))),.05);f=pow(f,vec3(.94))*osc;
  vec4 N=texture2D(tN,vU);float m=N.a;vec3 c=texture2D(tC,vU).rgb;if(solo<.5){c*=.98;c=c*(1.+c*.12)/(1.+c*.5);f*=.7;f=f*(1.+f*.1)/(1.+f*.42);f=mix(vec3(dot(f,vec3(.3,.59,.11))),f,.9);}
  // línea: contorno, cambios bruscos de profundidad y pliegues marcados
  float z=prof(vU),e=0.,co=0.,ma=0.;for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a))*px*1.25;vec4 q=texture2D(tN,vU+d);co=max(co,abs(q.a-m));ma=max(ma,q.a);if(q.a>.5&&m>.5){e=max(e,smoothstep(.035,.09,(prof(vU+d)-z)/z*3.));e=max(e,smoothstep(.75,1.25,distance(q.rgb,N.rgb)*1.6)*.55);}}
  float l=max(smoothstep(.2,.8,co),e*m);
  l*=.42;
  float rim=m*(1.-texture2D(tN,vU+luz*px*filo*mix(.5,1.,solo)).a)*smoothstep(0.,.4,m);
  vec3 lum=c*(1.06+.0*c)+vec3(.0);lum=mix(lum,lum*tono*1.25,.1);lum+=rim*(vec3(1.,.86,.62)*.5+lum*.35)*mix(.45,1.,min(solo,1.));
  vec3 o=mix(f,lum,m);o=mix(o,mix(vec3(.06,.025,.05),c*.16,.45*m),l*.9);
  o+=br*(1.-o)*mix(.3,.1,m);o=mix(vec3(dot(o,vec3(.3,.59,.11))),o,1.06);
  if(mas>.5){gl_FragColor=vec4(vec3(max(m,l*.9)),1.);return;}if(solo>.5&&m<.99)o=mix(vec3(.05,.03,.02),lum,m);
  gl_FragColor=vec4(max(o,0.),1.);
  #include <colorspace_fragment>
}`;
/* o: {w,h (px), ac:[{p,e,J,x,y,z,g giro,k,ge,mi [x,y,z] a dónde mira}], c:[x,y,z, hacia x,y,z, ángulo, ladeo], cy corrimiento vertical, pel [x,y,z], red 0/1, des, tono, osc, luz} */
// suelta la memoria de las capas; se vuelven a crear solas si hace falta
export function olvida(){if(!Q)return;for(const k of'ACN'){Q[k].depthTexture?.dispose();Q[k].dispose()}Q.nm.dispose();Q.m.dispose();Q.ec.children[0].geometry.dispose();Q=null}
export function revela({T,r,cv,esc,K,js,mundo,pel,net,Jugador3D,pon},o){
  const w=Math.round(o.w),h=Math.round(o.h);if(!Q){const op={type:T.HalfFloatType,samples:o.fino?4:0};Q={A:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType}),C:new T.WebGLRenderTarget(1,1,op),N:new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:0,depthTexture:new T.DepthTexture(1,1)}),nm:new T.MeshNormalMaterial({side:T.DoubleSide}),ec:new T.Scene(),cc:new T.OrthographicCamera(-1,1,1,-1,0,1)};
    Q.m=new T.ShaderMaterial({vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:FRAG,depthTest:false,depthWrite:false,toneMapped:false,uniforms:Object.fromEntries(['tA','tC','tN','tD','px','luz','tono','des','cerca','lejos','osc','filo','solo','mas'].map(k=>[k,{value:null}]))});Q.ec.add(new T.Mesh(new T.PlaneGeometry(2,2),Q.m))}
  r.setPixelRatio(1);r.setSize(w,h,false);pon(-1,-1,0);for(const k of'ACN')Q[k].setSize(w,h);
  js.forEach(q=>q.g.visible=false);const us=[];
  for(const a of o.ac){let q=js.get(a.p);if(!q){q=new Jugador3D(K,a.p,a.e,false);js.set(a.p,q)}q.g.visible=true;us.push(q);q.gesto(a.ge||0,512);q.ojo=[0,0];const m=a.mi||[o.c[0],o.c[1],o.c[2]];q.ul=null;q.mov.value.set(...(a.vi||[0,0,0]));for(let i=0;i<2;i++)q.pon(a.J,a.x,a.y,a.z||0,a.g,a.k,m[0],m[1],m[2],0);const J=a.J;q.ojo=[0,0];const f=(q_,l)=>Math.max(-l,Math.min(l,q_)),d=Math.hypot(m[0]-a.x,m[1]-a.y),an=((Math.atan2(m[1]-a.y,m[0]-a.x)-a.g+Math.PI*3)%(Math.PI*2))-Math.PI;q.ojo=[f(an,1.05),Math.max(-.35,Math.min(.95,(m[2]-(a.z||0)-1.7*a.k)/Math.max(d,.5)))];q.pon(J,a.x,a.y,a.z||0,a.g,a.k,m[0],m[1],m[2],0)}
  pel.scale.setScalar(.64);      // en las fotos mide lo de verdad (22 cm); en el partido va agrandada para verla desde arriba
  if(o.pel){pel.visible=true;pel.position.set(...o.pel);pel.quaternion.setFromEuler(new T.Euler(.5,.4,.9))}else pel.visible=false;
  net.visible=o.red!==0;for(const m of net.userData.c)m.visible=o.red!==0;if(mundo.techo)mundo.techo.visible=o.c[2]<7;
  const n=.12,l=60,c=new T.PerspectiveCamera(o.c[6]||34,w/h,n,l);c.up.set(0,0,1);c.position.set(o.c[0],o.c[1],o.c[2]);c.lookAt(o.c[3],o.c[4],o.c[5]);if(o.c[7])c.rotateZ(o.c[7]);if(o.cy)c.setViewOffset(w,h,0,h*o.cy,w,h);c.updateMatrixWorld(true);c.updateProjectionMatrix();
  // sombra fina: el foco cubre solo a la gente de la foto
  const l_=esc.children.find(q=>q.isDirectionalLight),sc=l_.shadow.camera,an=o.solo&&{p:l_.position.clone(),t:l_.target.position.clone(),c:[sc.left,sc.right,sc.bottom,sc.top],b:l_.shadow.normalBias},cx=o.ac.reduce((a,q)=>a+q.x,0)/o.ac.length,cy=o.ac.reduce((a,q)=>a+q.y,0)/o.ac.length;l_.position.set(cx-5,cy+7.5,12);l_.target.position.set(cx,cy,1);{const q=l_.shadow.camera;q.left=q.bottom=-4.5;q.right=q.top=4.5;q.updateProjectionMatrix();l_.shadow.normalBias=.045}
  const au=r.shadowMap.autoUpdate,fo=esc.background,tm=r.toneMapping;r.toneMapping=T.NoToneMapping;
  r.setRenderTarget(Q.C);r.render(esc,c);                                  // todo, y de paso las sombras
  r.shadowMap.autoUpdate=false;us.forEach(q=>q.g.visible=false);const bl=pel.visible;pel.visible=false;r.setRenderTarget(Q.A);r.render(esc,c);
  const vis=esc.children.map(q=>[q,q.visible]);esc.children.forEach(q=>q.visible=false);us.forEach(q=>q.g.visible=true);pel.visible=bl;esc.background=null;esc.overrideMaterial=Q.nm;r.setRenderTarget(Q.N);const ca=r.getClearAlpha();r.setClearAlpha(0);r.clear();r.render(esc,c);r.setClearAlpha(ca);
  pel.scale.setScalar(1);esc.overrideMaterial=null;esc.background=fo;vis.forEach(([q,v])=>q.visible=v);pel.visible=true;net.visible=true;for(const m of net.userData.c)m.visible=true;js.forEach(q=>q.g.visible=true);
  const u=Q.m.uniforms,e=h/1500;u.tA.value=Q.A.texture;u.tC.value=Q.C.texture;u.tN.value=Q.N.texture;u.tD.value=Q.N.depthTexture;u.px.value=new T.Vector2(Math.max(.7,e)/w,Math.max(.7,e)/h);u.luz.value=new T.Vector2(...(o.luz||[.75,.65]));u.tono.value=new T.Color(o.tono||'#f4f4ff');u.des.value=o.des??9;u.cerca.value=n;u.lejos.value=l;u.osc.value=o.osc??1.05;u.filo.value=o.filo??9;u.solo.value=o.solo?1:0;
  r.setRenderTarget(null);r.setViewport(0,0,w,h);r.render(Q.ec,Q.cc);const s=document.createElement('canvas');s.width=w;s.height=h;s.getContext('2d').drawImage(cv,0,0);
  if(o.solo){                       // recortada: una segunda pasada dice qué es fondo y qué es persona; la luz del juego vuelve a su sitio
    u.solo.value=2;const oc=Q.m.uniforms.mas;oc.value=1;r.render(Q.ec,Q.cc);oc.value=0;const c2=s.getContext('2d'),A=c2.getImageData(0,0,w,h),t=document.createElement('canvas');t.width=w;t.height=h;const x=t.getContext('2d');x.drawImage(cv,0,0);const B=x.getImageData(0,0,w,h).data;for(let i=0;i<B.length;i+=4)A.data[i+3]=B[i];c2.putImageData(A,0,0);
    l_.position.copy(an.p);l_.target.position.copy(an.t);l_.target.updateMatrixWorld();[sc.left,sc.right,sc.bottom,sc.top]=an.c;sc.updateProjectionMatrix();l_.shadow.normalBias=an.b}
  r.shadowMap.autoUpdate=au;r.toneMapping=tm;return s}
