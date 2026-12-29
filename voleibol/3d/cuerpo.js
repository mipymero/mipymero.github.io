// Cuerpo de los jugadores: se esculpe al cargar con volúmenes suaves (nada de Blender) y se convierte en malla con huesos.
import{BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute}from'three';
import{huesos,REPOSO}from'./huesos.js';
const mez=(a,b,t)=>a+(b-a)*t,cl=v=>v<0?0:v>1?1:v;
const punto=(a,b,t)=>[mez(a[0],b[0],t),mez(a[1],b[1],t),mez(a[2],b[2],t)];
// tramo redondo que cambia de grueso
const tramo=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],n=X*X+Y*Y+Z*Z||1e-6;return(x,y,z)=>{const t=cl(((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/n);return Math.hypot(x-a[0]-X*t,y-a[1]-Y*t,z-a[2]-Z*t)-mez(r1,r2,t)}};
const bola=(c,r)=>(x,y,z)=>{const X=(x-c[0])/r[0],Y=(y-c[1])/r[1],Z=(z-c[2])/r[2],k=Math.hypot(X,Y,Z);return(k-1)*Math.min(r[0],r[1],r[2])*(k<1?1:1)};
const une=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
// cono con las puntas cortadas en seco: así las mangas y el short terminan en un borde de tela
const cono=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],l=Math.hypot(X,Y,Z),u=[X/l,Y/l,Z/l];return(x,y,z)=>{const q=(x-a[0])*u[0]+(y-a[1])*u[1]+(z-a[2])*u[2],d=Math.hypot(x-a[0]-u[0]*q,y-a[1]-u[1]*q,z-a[2]-u[2]*q)-mez(r1,r2,cl(q/l));return Math.max(d,q-l,-q)}};
export const CORTE={manga:.33,short:.53,falda:.885,media:.6};   // dónde terminan la manga (del brazo entero), el short (del muslo), la camiseta (altura) y la media (de la pierna)
export function cuerpo(arena,manos=1,cal=1,fem=0){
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
    V.push([tramo(punto(c,m,.02),punto(c,m,.3),.043*mu,.049*mu),.03],[tramo(punto(c,m,.3),m,.049*mu,.0285*mu),.03]);
    const g=manos;V.push([tramo(q(.02),q(.078*g),.029*g,.038*g),.03]);
    if(cal<2)for(const e of[-.016,.016])V.push([tramo(q(.075*g,e*g),q(.15*g,e*1.1*g),.023*g,.018*g),.02]);else for(let i=0;i<4;i++){const l=[.15,.168,.162,.14][i]*g,e=(i-1.5)*.0215*g;V.push([tramo(q(.075*g,e),q(l,e*1.25),.0135*g,.0105*g),.011])}
    V.push([tramo(q(.03,.02*g),q(.092*g,.06*g),(cal<2?.018:.0155)*g,(cal<2?.016:.012)*g),.02]);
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

  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('normal',new Float32BufferAttribute(nor,3));g.setAttribute('skinIndex',new Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new Float32BufferAttribute(sw,4));g.setAttribute('zona',new Float32BufferAttribute(zo,3));g.setIndex(tri);
  return g}
