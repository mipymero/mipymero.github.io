// Cuerpo de los jugadores: se esculpe al cargar con volúmenes suaves (nada de Blender) y se convierte en malla con huesos.
import{BufferGeometry,Float32BufferAttribute,Uint16BufferAttribute}from'three';
import{huesos,REPOSO}from'./huesos.js';
const mez=(a,b,t)=>a+(b-a)*t,cl=v=>v<0?0:v>1?1:v;
const punto=(a,b,t)=>[mez(a[0],b[0],t),mez(a[1],b[1],t),mez(a[2],b[2],t)];
// tramo redondo que cambia de grueso
const tramo=(a,b,r1,r2)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2],n=X*X+Y*Y+Z*Z||1e-6;return(x,y,z)=>{const t=cl(((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/n);return Math.hypot(x-a[0]-X*t,y-a[1]-Y*t,z-a[2]-Z*t)-mez(r1,r2,t)}};
const bola=(c,r)=>(x,y,z)=>{const X=(x-c[0])/r[0],Y=(y-c[1])/r[1],Z=(z-c[2])/r[2],k=Math.hypot(X,Y,Z);return(k-1)*Math.min(r[0],r[1],r[2])*(k<1?1:1)};
const une=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export function cuerpo(arena,manos=1,cal=1,fem=0){
  const PASO=[.029,.0245,.0185][cal];
  const H=huesos(REPOSO),o=H.map(h=>h[3]),[cad,pec,cab,hI,hD,cI,cD,mI,mD,kI,kD,pI,pD]=o,V=[];   // V: [forma, suavidad]
  const eje=(i,l)=>[o[i][0]+H[i][1][0]*l,o[i][1]+H[i][1][1]*l,o[i][2]+H[i][1][2]*l];
  if(fem)V.push([bola([.004,0,1.29],[.124,.156,.19]),.09],[bola([0,0,1.1],[.092,.118,.17]),.09],[bola([-.012,0,.93],[.128,.166,.118]),.08],[tramo([-.01,.15,1.42],[-.005,-.15,1.42],.056,.056),.06],[tramo([-.012,0,1.46],[.012,0,1.64],.046,.043),.05]);
  else V.push([bola([-.005,0,1.30],[.128,.182,.2]),.09],[bola([0,0,1.1],[.108,.142,.17]),.09],[bola([-.01,0,.93],[.124,.158,.115]),.08],[tramo([-.01,.15,1.42],[-.005,-.15,1.42],.068,.068),.06],[tramo([-.012,0,1.46],[.012,0,1.64],.056,.05),.05]);
  const br=fem?.84:1;
  const ex=[];
  for(const[h,c,s,b]of[[hI,cI,1,5],[hD,cD,-1,6]]){const m=eje(b,.34),d=[(m[0]-c[0])/.34,(m[1]-c[1])/.34,(m[2]-c[2])/.34],q=(t,x=0,y=0)=>[m[0]+d[0]*t+x,m[1]+d[1]*t+y,m[2]+d[2]*t];
    V.push([tramo(h,c,.062*br,.043*br),.05],[tramo(c,punto(c,m,.35),.043*br,.046*br),.03],[tramo(punto(c,m,.35),m,.046*br,.027),.03]);
    const g=manos;V.push([tramo(q(.02),q(.075*g),.028*g,.036*g),.03]);
    if(cal<2)for(const e of[-.016,.016])V.push([tramo(q(.075*g,e*g),q(.14*g,e*1.1*g),.023*g,.018*g),.02]);else for(let i=0;i<4;i++){const l=[.145,.16,.155,.135][i]*g,e=(i-1.5)*.0205*g;V.push([tramo(q(.075*g,e),q(l,e*1.25),.0125*g,.0095*g),.012])}
    V.push([tramo(q(.03,.02*g),q(.09*g,.058*g),(cal<2?.018:.014)*g,(cal<2?.016:.0105)*g),.02]);
    if(!arena)ex.push(tramo(h,punto(h,c,.52),.076,.075))}
  for(const[m,k,p]of[[mI,kI,pI],[mD,kD,pD]]){
    V.push([tramo(m,k,.092,.056),.06],[tramo(k,punto(k,p,.32),.054,.061),.04],[tramo(punto(k,p,.32),p,.061,.036),.04]);
    ex.push(tramo(m,punto(m,k,arena?.42:.46),.09,.094));if(!arena)ex.push(tramo(punto(m,k,.9),punto(k,p,.12),.066,.066),tramo(punto(k,p,.55),p,.05,.045));
    const f=arena?.78:1;ex.push((x,y,z)=>{const a=tramo([p[0]-.045,p[1],.045*f],[p[0]+.15,p[1]+Math.sign(p[1])*.012,.036*f],.05*f,.044*f)(x,y,z);return Math.max(a,.004-z)})}
  const f=(x,y,z)=>{let d=9;for(const[v,k]of V){const q=v(x,y,z);d=q>d+k?d:une(d,q,k)}for(const v of ex)d=une(d,v(x,y,z),.012);return d};
  // malla por celdas (surface nets)
  const A=[-.24,-.82,-.02],N=[.46,1.64,1.7].map(v=>Math.ceil(v/PASO)),s=PASO,[nx,ny,nz]=N,G=new Float32Array(nx*ny*nz);
  for(let i=0,n=0;i<nx;i++)for(let j=0;j<ny;j++)for(let k=0;k<nz;k++,n++){const x=A[0]+i*s,y=A[1]+j*s,z=A[2]+k*s;
    G[n]=Math.abs(y)>.26&&(z<.82||z>1.5)?9:Math.abs(y)>.3&&Math.abs(z-(1.43-(Math.abs(y)-.185)))>.17?9:f(x,y,z)}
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
  const n=pos.length/3,nor=new Float32Array(n*3),si=new Uint16Array(n*4),sw=new Float32Array(n*4),zo=new Float32Array(n*2),h=.006;
  const seg=[[cad,[0,0,1.12],.13],[[0,0,1.18],[0,0,1.45],.15],[[0,0,1.6],cab,.05],[hI,cI,.05],[hD,cD,.05],[cI,eje(5,.5),.04],[cD,eje(6,.5),.04],[mI,kI,.08],[mD,kD,.08],[kI,pI,.05],[kD,pD,.05],[pI,[pI[0]+.12,pI[1],.03],.045],[pD,[pD[0]+.12,pD[1],.03],.045]].map(([a,b,r])=>tramo(a,b,r,r));
  const largo=(a,b,x,y,z)=>{const X=b[0]-a[0],Y=b[1]-a[1],Z=b[2]-a[2];return((x-a[0])*X+(y-a[1])*Y+(z-a[2])*Z)/(X*X+Y*Y+Z*Z)};
  for(let q=0;q<n;q++){const x=pos[q*3],y=pos[q*3+1],z=pos[q*3+2];let a=f(x+h,y,z)-f(x-h,y,z),b=f(x,y+h,z)-f(x,y-h,z),c=f(x,y,z+h)-f(x,y,z-h);const l=Math.hypot(a,b,c)||1;nor[q*3]=a/l;nor[q*3+1]=b/l;nor[q*3+2]=c/l;
    const I=y>0,w=seg.map((v,i)=>{if(i>2&&(i%2===1)!==I&&Math.abs(y)>.02)return[0,i];return[Math.exp(-Math.max(-.02,v(x,y,z))/.022),i]}).sort((u,v)=>v[0]-u[0]).slice(0,4),t=w.reduce((u,v)=>u+v[0],0)||1;
    w.forEach((v,i)=>{si[q*4+i]=v[1];sw[q*4+i]=v[0]/t});
    const hb=I?hI:hD,co=I?cI:cD,la=largo(hb,I?eje(5,.34):eje(6,.34),x,y,z),bra=la>.02&&Math.abs(y)>.2&&z>1.43-(Math.abs(y)-.185)-.2,mu=I?mI:mD,pi=I?pI:pD;
    zo[q*2]=bra?1:z<.86?-1:0;zo[q*2+1]=bra?la:z<.86?cl((mu[2]-z)/(mu[2]-pi[2])):0}
  const g=new BufferGeometry();g.setAttribute('position',new Float32BufferAttribute(pos,3));g.setAttribute('normal',new Float32BufferAttribute(nor,3));g.setAttribute('skinIndex',new Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new Float32BufferAttribute(sw,4));g.setAttribute('zona',new Float32BufferAttribute(zo,2));g.setIndex(tri);
  return g}
