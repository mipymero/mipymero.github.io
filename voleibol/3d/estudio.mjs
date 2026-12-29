// Fotos de cerca de los personajes, sin escenario: TRES=... node estudio.mjs salida.png [estilo] [calidad]. Sirve para comparar cambios de aspecto.
import{createRequire}from'module';import{writeFileSync,mkdtempSync,readFileSync,rmSync}from'fs';import{fileURLToPath}from'url';import path from'path';import{tmpdir}from'os';
const req=createRequire(process.env.TRES+'/package.json'),aqui=process.env.SRC||path.dirname(fileURLToPath(import.meta.url)),esb=req('esbuild'),[,,sal,est='hibrido',cal='2']=process.argv;
const POSE=readFileSync(path.dirname(fileURLToPath(import.meta.url))+'/../juego.js','utf8').match(/const POSE=(\{[\s\S]*?\n [^\n]*\}\});/)[1];
const src=`import*as T from'three';import{Kit,ESTILOS}from'./comun.js';import{Jugador3D}from'./personajes.js';
const E=ESTILOS['${est}'],s=new T.Scene(),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}),WW=1500,HH=1500;r.setSize(WW,HH);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFShadowMap;r.toneMapping=E.tono;r.toneMappingExposure=E.exp;document.body.append(r.domElement);
s.background=new T.Color('#6f86a8');const K=new Kit(s,'${est}',${cal});s.add(new T.HemisphereLight('#dfe9ff','#8a6a55',E.amb));const l=new T.DirectionalLight('#fff1dc',E.luz);l.position.set(-9,5,12);l.castShadow=true;const c=l.shadow.camera;c.left=c.bottom=-6;c.right=c.top=6;l.shadow.mapSize.set(2048,2048);l.shadow.bias=-.0006;l.shadow.normalBias=.03;s.add(l);
const pi=new T.Mesh(new T.PlaneGeometry(40,40),K.mat('#c98a4e'));pi.receiveShadow=true;s.add(pi);
const POSE=${POSE},P=['#f2c39b','#d99a6c','#a86b42','#7a4a2c'],e={id:0,cam:'#1f5fd0',sho:'#ffffff',lib:'#e2263c'},e2={id:1,cam:'#16141c',sho:'#16141c',lib:'#ffd23c'};
const A={num:10,piel:P[0],est:1,pc:'#17131a',rol:'LAT',h:1.86},B={num:7,piel:P[1],est:7,pc:'#5b3a24',rol:'LAT',h:1.74,fem:1},C={num:4,piel:P[3],est:2,pc:'#17131a',rol:'CEN',h:2.02},D={num:3,piel:P[0],est:0,pc:'#e06b1c',rol:'LIB',h:1.7},F={num:11,piel:P[2],est:8,pc:'#7a1f2b',rol:'OPU',h:1.8,fem:1},G={num:9,piel:P[0],est:3,pc:'#d8b04a',rol:'OPU',h:1.9};
const pie={h:[0,0,.93],c:[.02,0,1.45],i:[.06,-.27,.86],d:[.06,.27,.86],pi:[0,-.17,0],pd:[0,.17,0]},co=(n,x)=>({pi:[0,-.17,0],pd:[0,.17,0],...POSE[n],...x}),cor={h:[0,0,.95],c:[.2,0,1.44],i:[-.26,-.25,1.12],d:[.46,.25,1.24],pi:[.4,-.1,.05],pd:[-.42,.1,.3],g:[-.3,.4]},pi_=Math.PI;
const t0=performance.now();const L=[[A,e,pie,0,3,pi_+.35,0],[B,e,pie,0,1.5,pi_-.25,0],[C,e,pie,0,0,pi_,0],[A,e2,pie,0,-1.5,.25,0],[G,e2,co('recibe'),0,-3,pi_-.5,0],
 [A,e,co('carga',{pi:[-.3,-.14,.22],pd:[-.42,.14,.36],g:[-.25,-.6]}),-60,3,pi_+.6,.5],[F,e2,cor,-60,1.4,.6,0],[C,e,co('bloquea',{pi:[-.3,-.14,.22],pd:[-.42,.14,.36]}),-60,0,pi_,.5],[D,e,cor,-60,-1.5,pi_-.5,0],[B,e,co('festeja'),-60,-3,pi_,0]];
const js=L.map(([p,q,J,x,y,a,z])=>{const j=new Jugador3D(K,{...p},q,false);for(let i=0;i<20;i++)j.pon(J,x,y,z,a,p.h/1.85,x-7,y*.4,2,.1);return j});const t1=performance.now();
const cam=(x,y,z,tx,ty,tz,f,a)=>{const c=new T.PerspectiveCamera(f,a,.1,200);c.up.set(0,0,1);c.position.set(x,y,z);c.lookAt(tx,ty,tz);return c};
r.setScissorTest(true);const v=(x,y,w,h,c)=>{r.setViewport(x,y,w,h);r.setScissor(x,y,w,h);r.render(s,c)};
v(0,1000,1500,500,cam(-9,0,1.5,0,0,1.02,14.6,3));
v(0,500,1500,500,cam(-69,0,1.7,-60,0,1.3,15.8,3));
const re=[[0,3],[0,1.5],[0,0],[0,-1.5]];re.forEach(([x,y],i)=>v(i*375,0,375,500,cam(-2.2,y+(i?0:.2),1.66,x,y,i==2?1.72:1.5,i==2?25:24,.75)));
window.ok={ms:Math.round(t1-t0),tri:r.info.render.triangles,cuerpo:js[0].m.geometry.index.count/3,pelo:js.map(j=>j.cab.children[1].geometry.index.count/3)};`;
const o=await esb.build({stdin:{contents:src,resolveDir:aqui,loader:'js'},bundle:true,write:false,format:'iife',nodePaths:[process.env.TRES+'/node_modules']});
const dir=mkdtempSync(tmpdir()+'/est-');writeFileSync(dir+'/i.html','<meta charset=utf-8><style>body{margin:0;overflow:hidden}</style><body><script>'+o.outputFiles[0].text.replace(/<\/script/g,'<\\/script')+'</script>');
const{chromium}=createRequire('/tmp/x.js')('playwright'),b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1500,height:1500}});p.on('pageerror',e=>console.log('ERROR',e.stack.slice(0,500)));p.on('console',m=>['error','warning'].includes(m.type())&&!/GL Driver|GPU stall/.test(m.text())&&console.log(m.text().slice(0,900)));
await p.goto('file://'+dir+'/i.html');await p.waitForFunction(()=>window.ok,null,{timeout:40000}).catch(()=>console.log('no terminó'));console.log(est,JSON.stringify(await p.evaluate(()=>window.ok)));await p.screenshot({path:sal});await b.close();rmSync(dir,{recursive:true});
