"""Convierte el modelo grande (GLB de una sola malla, en A, calvo, sin huesos) en el jugador del juego: pocos polígonos, texturas con el detalle y huesos.
   python3 fabrica.py modelo.glb carpeta_trabajo salida [triángulos] [lado de la textura]      (numpy, scipy, pillow, xatlas; MESHOPT=carpeta con node_modules/meshoptimizer)
   Coordenadas: x adelante, y izquierda, z arriba, 1.85 m de alto."""
import sys,os,json,struct,io,subprocess
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import xatlas
glb,TR,SAL=sys.argv[1:4];OBJ=int(sys.argv[4]) if len(sys.argv)>4 else 7000;LADO=int(sys.argv[5]) if len(sys.argv)>5 else 1024
os.makedirs(TR,exist_ok=True)
su=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
no=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
# ---- leer
b=open(glb,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:];bv=J['bufferViews']
def acc(i):
    a=J['accessors'][i];v=bv[a['bufferView']];t={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(B,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
p=J['meshes'][0]['primitives'][0];V=acc(p['attributes']['POSITION']).astype(np.float64);F=acc(p['indices']).reshape(-1,3).astype(np.int64);T=acc(p['attributes']['TEXCOORD_0']);NN=acc(p['attributes']['NORMAL']).astype(np.float64)
im=J['images'][J['textures'][J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']];v=bv[im['bufferView']];TEX=np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
gi=lambda a:np.stack([a[:,0],-a[:,2],a[:,1]],1)
V=gi(V);V[:,2]-=V[:,2].min();V*=1.85/V[:,2].max();NN=no(gi(NN))
# ---- reducir: la cabeza y las manos se agrandan un momento para que conserven más polígonos
def lupa(P):
    P=P.copy();z=P[:,2];ay=abs(P[:,1])
    k=1+1.15*su(1.6,1.66,z)*(ay<.2)*(1+.35*su(0,.07,P[:,0]));Q=P.copy();c=np.array([0,0,1.62]);Q=c+(P-c)*k[:,None]
    m=(su(1.09,1.04,z)*(ay>.35))[:,None];s=np.sign(P[:,1])[:,None];h=np.concatenate([np.full((len(P),1),-.02),s*.425,np.full((len(P),1),1.065)],1);return Q+(P-h)*.55*m
_,un,inv=np.unique(np.round(V*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();W=V[un];FW=inv[F];FW=FW[(FW[:,0]!=FW[:,1])&(FW[:,1]!=FW[:,2])&(FW[:,0]!=FW[:,2])]
L=lupa(W)
with open(TR+'/e.bin','wb') as f:f.write(struct.pack('<II',len(L),len(FW)));f.write(L.astype('<f4').tobytes());f.write(FW.astype('<u4').tobytes())
print(subprocess.run(['node',os.path.dirname(os.path.abspath(__file__))+'/reduce.mjs',TR+'/e.bin',TR+'/s.bin',str(OBJ)],capture_output=True,text=True))
f=np.fromfile(TR+'/s.bin','<u4').reshape(-1,3).astype(np.int64);u,f=np.unique(f,return_inverse=True);f=f.reshape(-1,3);P=W[u]
# normales de la malla chica
fn=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);N=np.zeros_like(P)
for i in range(3):np.add.at(N,f[:,i],fn)
N=no(N)
# ---- repartir la textura (la cara y las manos, con más sitio)
at=xatlas.Atlas();at.add_mesh(lupa(P).astype(np.float32),f.astype(np.uint32),N.astype(np.float32));po=xatlas.PackOptions();po.resolution=LADO;po.padding=4;po.bilinear=True;po.create_image=False;co=xatlas.ChartOptions();co.max_iterations=3;co.max_cost=4.;at.generate(co,po)
vm,fu,uv=at[0];fu=fu.astype(np.int64);print('atlas',at.width,at.height,'islas',at.chart_count,'uso',at.utilization,'vértices',len(vm));P=P[vm];N=N[vm];f=fu;uv=uv*np.array([at.width,at.height])/max(at.width,at.height)
# ---- copiar el detalle del original
H=LADO*2;px=uv*H;tri=np.full((H,H),-1,np.int32);bA=np.zeros((H,H,3),np.float32)
for t,(a,b_,c) in enumerate(f):
    A,Bb,C=px[a],px[b_],px[c];x0,y0=np.floor(np.minimum(np.minimum(A,Bb),C)).astype(int)-1;x1,y1=np.ceil(np.maximum(np.maximum(A,Bb),C)).astype(int)+1;x0,y0=max(x0,0),max(y0,0);x1,y1=min(x1,H-1),min(y1,H-1)
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(Bb[1]-C[1])*(A[0]-C[0])+(C[0]-Bb[0])*(A[1]-C[1])
    if abs(d)<1e-9:continue
    l0=((Bb[1]-C[1])*(X-C[0])+(C[0]-Bb[0])*(Y-C[1]))/d;l1=((C[1]-A[1])*(X-C[0])+(A[0]-C[0])*(Y-C[1]))/d;l2=1-l0-l1;m=np.minimum(np.minimum(l0,l1),l2)>=-1e-4
    S=tri[y0:y1+1,x0:x1+1];S[m]=t;K=bA[y0:y1+1,x0:x1+1];K[m]=np.stack([l0,l1,l2],-1)[m]
yy,xx=np.where(tri>=0);t=tri[yy,xx];l=bA[yy,xx].astype(np.float64);mz=lambda A:(A[f[t]]*l[:,:,None]).sum(1);Pp=mz(P);Np=no(mz(N))
r=np.random.default_rng(3);ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);ce=V[F].mean(1);ar*=1+3*(ce[:,2]>1.6)+2*((abs(ce[:,1])>.36)&(ce[:,2]<1.12));M=5000000
k=r.choice(len(F),M,p=ar/ar.sum());a,b_=r.random(M),r.random(M);m=a+b_>1;a[m],b_[m]=1-a[m],1-b_[m];w=np.stack([1-a-b_,a,b_],1)[:,:,None]
D=(V[F[k]]*w).sum(1);DN=no((NN[F[k]]*w).sum(1));tu=(T[F[k]]*w).sum(1);h_,w_=TEX.shape[:2];DC=TEX[(tu[:,1]%1*h_).astype(int).clip(0,h_-1),(tu[:,0]%1*w_).astype(int).clip(0,w_-1)].astype(np.float64)
di,ix=cKDTree(D).query(Pp,k=10,workers=-1);pe=1/(di+4e-4)**2*(np.einsum('ijk,ik->ij',DN[ix],Np)>.15);ma=pe.sum(1)==0;pe[ma,0]=1;pe/=pe.sum(1,keepdims=True)
CO=(DC[ix]*pe[:,:,None]).sum(1);NO=no((DN[ix]*pe[:,:,None]).sum(1));NO[ma]=Np[ma]
# normal en el espacio de la textura
A,Bb,C=[P[f[:,i]] for i in range(3)];q1,q2=uv[f[:,1]]-uv[f[:,0]],uv[f[:,2]]-uv[f[:,0]];de=q1[:,0]*q2[:,1]-q2[:,0]*q1[:,1];de=np.where(abs(de)<1e-12,1e-12,de);Tt=((Bb-A)*q2[:,1:2]-(C-A)*q1[:,1:2])/de[:,None];Bt=((C-A)*q1[:,:1]-(Bb-A)*q2[:,:1])/de[:,None]
tt,bt=Tt[t],Bt[t];tt=no(tt-Np*(tt*Np).sum(1,keepdims=True));bt=no(bt-Np*(bt*Np).sum(1,keepdims=True));nt=no(np.stack([(NO*tt).sum(1),(NO*bt).sum(1),np.maximum((NO*Np).sum(1),.25)],1))
# ---- zonas: tela oscura, ribete rojo, piel. Lo demás (tenis, ojos, cejas) se queda con su color
z=Pp[:,2];mx=CO.max(1);mi=CO.min(1);sat=(mx-mi)/np.maximum(mx,1);ro=su(1.9,2.6,CO[:,0]/np.maximum(CO[:,1:].mean(1),1))*su(60,95,CO[:,0]);osc=su(105,70,mx)*(1-ro);cu=(z>.125)&(z<1.606)
zap=z<.125;pi_=(1-su(0,1,ro+osc))*(~zap)*su(1.02,1.1,CO[:,0]/np.maximum(CO[:,2],1))
te=osc*cu;ri=ro*cu*(1-te);ca=z>1.606
fr=(Pp[:,0]>.035)&ca;ojo=fr&(abs(z-1.733)<.0125)&(abs(abs(Pp[:,1])-.031)<.0185);cej=fr&(abs(z-1.7475)<.011)&(abs(Pp[:,1])<.065)
bl=su(.4,.24,sat);pi_=np.where(ojo,pi_*(1-su(.0,1.,bl+su(85,55,mx))),pi_);pi_=np.where(cej,pi_*su(70,130,mx),pi_)
print('piel media',CO[(pi_>.9)&(z>1.6)].mean(0),'tela',CO[te>.9].mean(0),'ribete',CO[ri>.9].mean(0));np.save(TR+'/piel.npy',CO[(pi_>.9)].mean(0))
lt=CO@[.3,.59,.11];mt=np.median(lt[te>.9]);mr=np.median(lt[ri>.9]);CO=np.where((te>.5)[:,None],np.clip(128*(lt/mt)**.55,60,235)[:,None],np.where((ri>.5)[:,None],np.clip(128*(lt/mr)**.8,60,235)[:,None],CO))
def lamina(D_,fo):
    I=np.zeros((H,H,3));I[yy,xx]=D_;m=(tri>=0).astype(float)
    for _ in range(10):     # el color se derrama fuera de cada isla para que no se vean costuras
        s=np.zeros_like(I);c=np.zeros((H,H))
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):s+=np.roll(I*m[:,:,None],(dy,dx),(0,1));c+=np.roll(m,(dy,dx),(0,1))
        g=(m==0)&(c>0);I[g]=s[g]/c[g][:,None];m[g]=1
    I[m==0]=fo;return Image.fromarray(np.clip(I+.5,0,255).astype(np.uint8)).resize((LADO,LADO),Image.LANCZOS)
lamina(CO,(128,110,100)).save(SAL+'/color.webp',quality=86,method=6);lamina(nt*127.5+127.5,(128,128,255)).save(SAL+'/relieve.webp',quality=84,method=6);lamina(np.stack([te,ri,pi_],1)*255,(0,0,0)).save(SAL+'/zonas.webp',quality=82,method=6)
np.savez(TR+'/malla.npz',P=P,N=N,uv=uv,f=f)
