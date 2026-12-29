// Cuerpo de los jugadores: se esculpe al cargar con volúmenes suaves (nada de Blender) y se convierte en malla con huesos.
import{BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute}from'three';
import{huesos,manos as huesosM,MANO,REPOSO}from'./huesos.js';
const mez=(a,b,t)=>a+(b-a)*t,cl=v=>v<0?0:v>1?1:v;
const punto=(a,b,t)=>[mez(a[0],b[0],t),mez(a[1],b[1],t),mez(a[2],b[2],t)];
// tramo redondo que cambia de grueso
const tramo=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],n=X*X+Y*Y+Z*Z||1e-6;return(x,y,z)=>{const t=cl(((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/n);return Math.hypot(x-a[0]-X*t,y-a[1]-Y*t,z-a[2]-Z*t)-mez(r1,r2,t)}};
const bola=(c,r)=>(x,y,z)=>{const X=(x-c[0])/r[0],Y=(y-c[1])/r[1],Z=(z-c[2])/r[2],k=Math.hypot(X,Y,Z);return(k-1)*Math.min(r[0],r[1],r[2])*(k<1?1:1)};
const une=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
// cono con las puntas cortadas en seco: así las mangas y el short terminan en un borde de tela
const cono=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],l=Math.hypot(X,Y,Z),u=[X/l,Y/l,Z/l];return(x,y,z)=>{const q=(x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2],d=Math.hypot(x-a[0]-u[0]*q,y-a[1]-u[1]*q,z-a[2]-u[2]*q)-mez(r1,r2,cl(q/l));return Math.max(d,q-l,-q)}};
export const CORTE={manga:.33,short:.53,falda:.885,media:.6};   // dónde terminan la manga (del brazo entero), el short (del muslo), la camiseta (altura) y la media (de la pierna)
export function cuerpo(arena,gm=1,cal=1,fem=0){
  const PASO=[.028,.0225,.0175][cal],H=huesos(REPOSO),o=H.map(h=>h[3]),[cad,pec,cab,hI,hD,cI,cD,mI,mD,kI,kD,pI,pD]=o,V=[],ex=[];   // V: [forma, suavidad]
  const eje=(i,l)=>[o[i][0]+H[i][1][0]*l,o[i][1]+H[i][1][1]*l,o[i][2]+H[i][1][2]*l],mu=fem?.84:1,s_=v=>Math.sign(v);
  // --- piel: cuello, trapecio y lo que asoma del pecho
  V.push([tramo([-.018,0,1.42],[.008,0,1.63],.058*(fem?.8:1.04),.05*(fem?.82:1.04)),.05]);
  for(const y of[-1,1])V.push([tramo([-.025,y*.13,1.455],[-.016,y*.035,1.535],.04*mu,.036*mu),.06]);
  // --- camiseta: pecho ancho, cintura y falda suelta que cae por fuera del short
  if(fem)V.push([bola([.006,0,1.31],[.12,.158,.165]),.08],[bola([.03,0,1.285],[.108,.128,.085]),.08],[bola([0,0,1.13],[.098,.124,.16]),.09]);
  else V.push([bola([0,0,1.315],[.128,.182,.175]),.08],[bola([.052,.07,1.345],[.08,.092,.075]),.06],[bola([.052,-.07,1.345],[.08,.092,.075]),.06],[bola([-.04,0,1.33],[.095,.17,.13]),.08],[bola([0,0,1.13],[.112,.15,.17]),.09]);
  const F=CORTE.falda,fx=fem?.114:.124,fy=fem?.148:.163;
  V.push([(x,y,z)=>{const t=cl((1.2-z)/.31),a=Math.atan2(y,x),k=1+t*(.12+.028*Math.sin(a*7+z*9)),d=(Math.hypot((x+.006*t)/(fx*k),y/(fy*k))-1)*fx*k;return Math.max(d,F-z,z-1.24)},.07]);
  if(!arena)ex.push((x,y,z)=>{const c=1.497-x*.42,d=Math.hypot(x*1.02+.012,y)-(fem?.066:.077);return Math.hypot(d,(z-c)*.8)-.0135});      // cuello de la camiseta
  // --- brazos
  for(const[h,c,b]of[[hI,cI,5],[hD,cD,6]]){const m=eje(b,.34),d=[(m[0]-c[0])/.34,(m[1]-c[1])/.34,(m[2]-c[2])/.34],q=(t,x=0,y=0)=>[m[0]+d[0]*t+x,m[1]+d[1]*t+y,m[2]+d[2]*t],P=(t,x=0,z=0)=>{const p=punto(h,c,t);return[p[0]+x,p[1],p[2]+z]};
    V.push([bola([h[0]-.002,h[1]+s_(h[1])*.012,h[2]-.012],[.074*mu,.07*mu,.076*mu]),.055],[tramo(h,c,.057*mu,.043*mu),.05],[tramo(P(.36,.016),P(.74,.012),.043*mu,.036*mu),.03],[tramo(P(.3,-.018),P(.62,-.014),.043*mu,.034*mu),.03]);
    V.push([tramo(punto(c,m,.02),punto(c,m,.3),.043*mu,.049*mu),.03],[tramo(punto(c,m,.3),m,.049*mu,.027*mu),.03]);
    if(!arena){const t=CORTE.manga*2;ex.push(cono(punto(h,c,-.02),P(t),.07*mu,(fem?.079:.092)))}
    if(!arena)ex.push(cono(punto(c,m,.86),punto(c,m,.97),.0365*mu,.0355*mu))}      // muñequera
  // --- piernas
  for(const[m,k,p]of[[mI,kI,pI],[mD,kD,pD]]){const s=s_(p[1]),C=(t,x=0,y=0)=>{const q=punto(k,p,t);return[q[0]+x,q[1]+y*s,q[2]]},M=(t,x=0,y=0)=>{const q=punto(m,k,t);return[q[0]+x,q[1]+y*s,q[2]]},f=fem?.93:1;
    V.push([tramo(m,k,.09*f,.055*f),.05],[tramo(M(.25,.018),M(.78,.016),.076*f,.05*f),.04],[bola([k[0]+.016,k[1],k[2]],[.05*f,.05*f,.058]),.03],[tramo(k,C(.3),.052*f,.054*f),.04],[tramo(C(.16,-.02,.004),C(.42,-.016,.002),.05*f,.043*f),.03],[tramo(C(.3),p,.054*f,.034*f),.04]);
    ex.push(cono(M(-.1,0,.014),M(arena?.44:CORTE.short,.004,.036),.094,fem?.103:.113));                      // short ancho
    if(!arena){ex.push(cono(M(.87),C(.13),.0655*f,.0645*f),(x,y,z)=>Math.max(bola([k[0]+.036,k[1],k[2]],[.042,.05*f,.066])(x,y,z),-.02));ex.push(cono(C(CORTE.media),p,.0525*f,.041*f))}
    // tenis: suela, talón y puntera
    const g=arena?.8:1;if(arena)ex.push((x,y,z)=>Math.max(tramo([p[0]-.045,p[1],.04],[p[0]+.15,p[1]+s*.012,.03],.042,.038)(x,y,z),.004-z));
    else{const T1=tramo([p[0]-.048,p[1],.058],[p[0]+.03,p[1],.066],.054,.054),T2=tramo([p[0]+.03,p[1],.062],[p[0]+.158,p[1]+s*.014,.04],.054,.045),T3=tramo([p[0]-.055,p[1],0],[p[0]+.162,p[1]+s*.014,0],.06,.056),T4=cono([p[0]-.008,p[1],.07],[p[0]-.012,p[1],.128],.054,.05);
      ex.push((x,y,z)=>Math.max(une(une(T1(x,y,z),T2(x,y,z),.03),T4(x,y,z),.02),.012-z),(x,y,z)=>Math.max(T3(x,y,0),Math.abs(z-.019)-.018))}}
  const TO=V.concat(ex.map(v=>[v,.007])),suma=(l,x,y,z)=>{let d=9;for(const[v,k]of l){const q=v(x,y,z);d=q>d+k?d:une(d,q,k)}return d};
  // malla por celdas (surface nets)
  const A=[-.24,-.82,-.02],N=[.5,1.64,1.7].map(v=>Math.ceil(v/PASO)),s=PASO,[nx,ny,nz]=N,G=new Float32Array(nx*ny*nz);
  const B=4,le=B*s*1.45,cer=new Map(),lla=(i,j,k)=>(i/B|0)*1e6+(j/B|0)*1e3+(k/B|0);for(let I=0;I<nx;I+=B)for(let J=0;J<ny;J+=B)for(let Q=0;Q<nz;Q+=B){      // por bloques: los que están lejos de la superficie no se calculan punto a punto
    const h=(B-1)/2*s,X=A[0]+I*s+h,Y=A[1]+J*s+h,Z=A[2]+Q*s+h,ay=Math.abs(Y),qs=ay>.32&&(Z<.7||Z>1.6)?null:TO.map(v=>v[0](X,Y,Z)),c=qs?suma(TO,X,Y,Z):9,ce=qs&&c<le*2?TO.filter((v,i)=>qs[i]<c+le*2.4+.09):TO,m=c>le?9:c<-le-.03?-9:0;
    if(qs&&c<le*2)cer.set(lla(I,J,Q),ce);      // solo las formas que quedan cerca de este bloque
    for(let i=I;i<Math.min(nx,I+B);i++)for(let j=J;j<Math.min(ny,J+B);j++)for(let k=Q;k<Math.min(nz,Q+B);k++)G[(i*ny+j)*nz+k]=m||suma(ce,A[0]+i*s,A[1]+j*s,A[2]+k*s)}
  const id=new Int32Array(nx*ny*nz).fill(-1),pos=[],ix=(i,j,k)=>(i*ny+j)*nz+k,AR=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]],e=[0,0,0,0,0,0,0,0];
  for(let i=0;i<nx-1;i++)for(let j=0;j<ny-1;j++)for(let k=0;k<nz-1;k++){let m=0;for(let c=0;c<8;c++){e[c]=G[ix(i+(c>>2),j+(c>>1&1),k+(c&1))];if(e[c]<0)m|=1<<c}
    if(!m||m===255)continue;let x=0,y=0,z=0,n=0;for(const[a,b]of AR)if((e[a]<0)!==(e[b]<0)){const t=e[a]/(e[a]-e[b]);x+=mez(a>>2,b>>2,t);y+=mez(a>>1&1,b>>1&1,t);z+=mez(a&1,b&1,t);n++}
    id[ix(i,j,k)]=pos.length/3;pos.push(A[0]+(i+x/n)*s,A[1]+(j+y/n)*s,A[2]+(k+z/n)*s)}
  const tri=[],cara=(a,b,c,d,v)=>{if(a<0||b<0||c<0||d<0)return;v?tri.push(a,b,c,a,c,d):tri.push(a,c,b,a,d,c)};
  for(let i=1;i<nx-1;i++)for(let j=1;j<ny-1;j++)for(let k=1;k<nz-1;k++){const a=G[ix(i,j,k)]<0;
    if(a!==G[ix(i+1,j,k)]<0)cara(id[ix(i,j-1,k-1)],id[ix(i,j,k-1)],id[ix(i,j,k)],id[ix(i,j-1,k)],a);
    if(a!==G[ix(i,j+1,k)]<0)cara(id[ix(i-1,j,k-1)],id[ix(i-1,j,k)],id[ix(i,j,k)],id[ix(i,j,k-1)],a);
    if(a!==G[ix(i,j,k+1)]<0)cara(id[ix(i-1,j-1,k)],id[ix(i,j-1,k)],id[ix(i,j,k)],id[ix(i-1,j,k)],a)}
  // normales, huesos que mueven cada punto y zona de ropa
  const n=pos.length/3,nor=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),zo=new Float32Array(n*3),h=.006;
  const seg=[[cad,[0,0,1.12],.13],[[0,0,1.18],[0,0,1.45],.15],[[0,0,1.62],cab,.05],[hI,cI,.05],[hD,cD,.05],[cI,eje(5,.5),.04],[cD,eje(6,.5),.04],[mI,kI,.08],[mD,kD,.08],[kI,pI,.05],[kD,pD,.05],[pI,[pI[0]+.12,pI[1],.03],.045],[pD,[pD[0]+.12,pD[1],.03],.045]].map(([a,b,r])=>tramo(a,b,r,r));
  const largo=(a,b,x,y,z)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2];return((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/(X*X+Y*Y+Z*Z)};
  for(let q=0;q<n;q++){const x=pos[q*3],y=pos[q*3+1],z=pos[q*3+2],li=cer.get(lla((x-A[0])/s|0,(y-A[1])/s|0,(z-A[2])/s|0))||TO,f=(x,y,z)=>suma(li,x,y,z);let a=f(x+h,y,z)-f(x-h,y,z),b=f(x,y+h,z)-f(x,y-h,z),c=f(x,y,z+h)-f(x,y,z-h);const l=Math.hypot(a,b,c)||1;nor[q*3]=a/l;nor[q*3+1]=b/l;nor[q*3+2]=c/l;
    const I=y>0,w=seg.map((v,i)=>{if(i>2&&(i%2===1)!==I&&Math.abs(y)>.02)return[0,i];return[Math.exp(-Math.max(-.02,v(x,y,z))/.022),i]}).sort((u,v)=>v[0]-u[0]).slice(0,4),t=w.reduce((u,v)=>u+v[0],0)||1;
    w.forEach((v,i)=>{si[q*4+i]=v[1];sw[q*4+i]=v[0]/t});
    const hb=I?hI:hD,co=I?cI:cD,la=largo(hb,I?eje(5,.34):eje(6,.34),x,y,z),bra=la>.02&&Math.abs(y)>.2&&z>1.43-(Math.abs(y)-.185)-.2,mu=I?mI:mD,pi=I?pI:pD;
    zo[q*3]=bra?1:z<.87?-1:0;zo[q*3+1]=bra?la:z<.87?cl((mu[2]-z)/(mu[2]-pi[2])):0;
    let oc=0;for(const e of[.035,.1]){const v=f(x+a/l*e,y+b/l*e,z+c/l*e);oc+=Math.max(0,e-v)/e}zo[q*3+2]=1-Math.min(1,oc/1.5)}      // sombra propia: axilas, bajo la camiseta, entre las piernas

  // manos: palma, cuatro dedos y pulgar, cada uno con su forma, pegados a la muñeca
  const MA=mano(cal),HM=huesosM(H,[[0,0,0],[0,0,0]],gm),P2=[],N2=[],S2=[],W2=[],Z2=[];
  for(let l=0;l<2;l++){const h=HM[l*5],e=l?1:-1,b=n+P2.length/3,R=(x,y,z,t)=>[0,1,2].map(i=>h[0][i]*x+h[1][i]*y+h[2][i]*z+(t?h[3][i]:0));
    for(const q of MA.v){P2.push(...R(q[0]*gm,q[1]*gm,q[2]*e*gm,1));N2.push(...R(q[3],q[4],q[5]*e));const B=13+l*5;S2.push(B+q[6],B+q[7],0,0);W2.push(1-q[8],q[8],0,0);Z2.push(1,1.1,q[9])}
    for(let i=0;i<MA.t.length;i+=3)l?tri.push(b+MA.t[i],b+MA.t[i+1],b+MA.t[i+2]):tri.push(b+MA.t[i],b+MA.t[i+2],b+MA.t[i+1])}
  const mas=(a,b,C)=>{const r=new C(a.length+b.length);r.set(a);r.set(b,a.length);return r};
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(mas(pos,P2,Float32Array),3));g.setAttribute('normal',new Float32BufferAttribute(mas(nor,N2,Float32Array),3));g.setAttribute('skinIndex',new Uint16BufferAttribute(mas(si,S2,Uint16Array),4));g.setAttribute('skinWeight',new Float32BufferAttribute(mas(sw,W2,Float32Array),4));g.setAttribute('zona',new Float32BufferAttribute(mas(zo,Z2,Float32Array),3));g.setIndex(tri);
  return g}
/* Una mano en su propio espacio: y hacia los dedos, z hacia el pulgar, la palma mira a -x. Devuelve puntos [x,y,z, normal, hueso, hueso, mezcla, sombra] y triángulos. */
const MN={};
function mano(cal){
  if(MN[cal])return MN[cal];const v=[],t=[],LA=[7,10,14][cal];
  // tubo: anillos [centro, medio ancho en z, medio grueso en x, huesos y mezcla], cerrado en la punta
  const tubo=(an,lados,dir)=>{const b=v.length,n=lados;an.forEach(([c,w,h,hu,so=1,fo=2.2])=>{const d=dir(c);for(let i=0;i<n;i++){const a=i/n*6.2832,C=Math.cos(a),S=Math.sin(a),k=Math.pow(Math.abs(C)**fo+Math.abs(S)**fo,-1/fo),x=S*k*h,z=C*k*w;v.push([c[0]+x*d[1],c[1]-z*d[2]-x*d[0],c[2]+z*d[1],0,0,0,...hu,so])}});
    const m=an.length;for(let j=0;j<m-1;j++)for(let i=0;i<n;i++){const p=b+j*n+i,q=b+j*n+(i+1)%n;t.push(p,q,p+n,q,q+n,p+n)}
    const u=an[m-1],w=v.length;v.push([...u[0],0,0,0,...u[3],1]);for(let i=0;i<n;i++)t.push(b+(m-1)*n+i,b+(m-1)*n+(i+1)%n,w)
    // normales
    const N=v.slice(b).map(()=>[0,0,0]);for(let i=T0;i<t.length;i+=3){const[A,B,D]=[v[t[i]],v[t[i+1]],v[t[i+2]]],e=[B[0]-A[0],B[1]-A[1],B[2]-A[2]],f=[D[0]-A[0],D[1]-A[1],D[2]-A[2]],r=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(const q of[t[i],t[i+1],t[i+2]])r.forEach((x,k)=>N[q-b][k]+=x)}
    N.forEach((q,i)=>{const l=Math.hypot(...q)||1;for(let k=0;k<3;k++)v[b+i][3+k]=q[k]/l});T0=t.length};let T0=0;
  const rec=()=>[0,1,0],P=[0,0,0];
  // palma: muñeca angosta, se abre hasta los nudillos; abultada del lado del pulgar
  tubo([[-.022,.0265,.0225],[-.004,.0262,.0205],[.012,.029,.0195],[.03,.034,.0192],[.05,.0385,.018],[.068,.0408,.0162],[.083,.041,.0142],[.0945,.0395,.0118],[.101,.034,.0078]].map(([y,w,h],i)=>[[-.0015,y,.001],w,h,P,i>6?.86:1,2.7]),LA+4,rec);
  // dedos: tres falanges con nudillos marcados y yema redonda
  const {ny,fa}=MANO,dedo=(z0,l,r,ab,H1,H2,sb)=>{const d=[0,Math.cos(ab),Math.sin(ab)],p=k=>[-.001+.0012*Math.sin(k*3.1),ny-.012+sb+(l+.012)*d[1]*k,z0+(l+.012)*d[2]*k],an=[];
    for(const[k,e]of[[0,.96],[.14,1.05],[.26,.97],[.4,.93],[.475,1.02],[.55,.95],[.64,.88],[.73,.93],[.82,.88],[.9,.84],[.955,.68],[.99,.36]]){const c=p(k),y=c[1],m1=cla((y-ny+.009)/.018),m2=cla((y-ny-fa+.008)/.016);an.push([c,r*e,r*e*.96,m2>0?[H1,H2,m2]:[0,H1,m1],.8+.2*Math.min(1,k*3)])}tubo(an,LA-2,()=>d)};
  dedo(.0295,.071,.0094,.075,3,4,-.002);dedo(.0098,.079,.0097,.018,1,2,.002);dedo(-.0098,.073,.0092,-.035,1,2,-.001);dedo(-.0285,.057,.0081,-.1,1,2,-.008);
  // pulgar: nace en la base de la palma y abre hacia un lado y hacia dentro
  {const A=[-.005,.012,.015],B=[-.012,.047,.043],C=[-.016,.078,.058],D=[-.0175,.101,.0625],me=(a,b,k)=>a.map((q,i)=>q+(b[i]-q)*k),an=[[A,.0165,.015],[me(A,B,.5),.0168,.0155],[me(A,B,.85),.0142,.0132],[B,.0128,.012],[me(B,C,.45),.0112,.0105],[C,.0116,.0107],[me(C,D,.4),.0112,.0098],[me(C,D,.75),.0096,.0082],[D,.0052,.0045]].map(([c,w,h])=>[c,w,h,P,.95]);tubo(an,LA-1,()=>{const x=[C[0]-A[0],C[1]-A[1],C[2]-A[2]],l=Math.hypot(...x);return x.map(q=>q/l)})}
  return MN[cal]={v,t}}
const cla=x=>x<0?0:x>1?1:x;
