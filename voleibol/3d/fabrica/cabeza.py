"""Convierte un busto calvo (GLB de una malla, mirando a +z) en una cabeza del juego: pocos polígonos, texturas propias, el mismo esqueleto y las mismas alturas que el cuerpo.
   python3 cabeza.py busto.glb carpeta_trabajo salida.bin salida [ojos=y mentón=y] [iris=#rrggbb]     (lo mismo que fabrica.py; usa modelo/cuerpo.bin)
   Deja salida.bin, salida-c.webp (color), salida-r.webp (relieve) y salida-z.webp (azul: piel que se tiñe; rojo: iris)."""
import sys,os,json,struct,io,subprocess
import numpy as np
from PIL import Image
from scipy.spatial import cKDTree
import xatlas
glb,TR,SB,SAL=sys.argv[1:5];op=dict(a.split('=') for a in sys.argv[5:]);LADO=int(op.get('lado',512));OBJ=int(op.get('tris',2600));AQ=os.path.dirname(os.path.abspath(__file__));os.makedirs(TR,exist_ok=True)
OJ=float(op['ojos']);ESC=.1285/(OJ-float(op['menton']))
su=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
no=lambda v:v/np.maximum(np.linalg.norm(v,axis=-1,keepdims=True),1e-9)
b=open(glb,'rb').read();n=struct.unpack('<I',b[12:16])[0];J=json.loads(b[20:20+n]);B=b[28+n:];bv=J['bufferViews']
def acc(i):
    a=J['accessors'][i];v=bv[a['bufferView']];t={5126:np.float32,5125:np.uint32,5123:np.uint16}[a['componentType']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    return np.frombuffer(B,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
p=J['meshes'][0]['primitives'][0];V=acc(p['attributes']['POSITION']).astype(np.float64);F=acc(p['indices']).reshape(-1,3).astype(np.int64);T=acc(p['attributes']['TEXCOORD_0']);PT=json.load(open(op['puntos'])) if 'puntos' in op else {}
def gira(V,y,p):
    for a,M in((y,lambda c,s:[[c,0,s],[0,1,0],[-s,0,c]]),(p,lambda c,s:[[1,0,0],[0,c,-s],[0,s,c]])):a=np.radians(a);V=V@np.array(M(np.cos(a),np.sin(a))).T
    return V
if PT:V=gira(V,PT['giro'],PT['cabeceo']);V[:,0]-=PT.get('centro',0)
if 'NORMAL' in p['attributes']:NN=acc(p['attributes']['NORMAL']).astype(np.float64)
else:      # sin normales: se sacan de la forma, uniendo los puntos repetidos
    _,iv=np.unique(np.round(V*1e5).astype(int),axis=0,return_inverse=True);iv=iv.ravel();fn=np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]);NN=np.zeros((iv.max()+1,3))
    for i in range(3):np.add.at(NN,iv[F[:,i]],fn)
    NN=NN[iv]
    if (NN*(V-V.mean(0))).sum()<0:NN=-NN;F=F[:,::-1]
V0=V[:,:2].copy()
tx=J['textures'][J['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']];im=J['images'][tx.get('source',tx.get('extensions',{}).get('EXT_texture_webp',{}).get('source'))];v=bv[im['bufferView']];TEX=np.asarray(Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB'))
gi=lambda a:np.stack([a[:,2],a[:,0],a[:,1]],1)
V=gi(V);NN=no(gi(NN));V[:,2]-=OJ;V*=ESC;V[:,2]+=1.733
# ---- el cuerpo del juego: de ahí salen el sitio, el cuello y los huesos
C=open(AQ+'/../modelo/cuerpo.bin','rb').read();nj=struct.unpack('<I',C[:4])[0];I=json.loads(C[4:4+nj]);m,mt=I['n'],I['t'];q=4+nj+1200;PO=np.frombuffer(C,'<i2',m*3,q).reshape(-1,3)/16000;q+=m*6;q+=(4-q%4)%4;q+=m*4;FO=np.frombuffer(C,'<u2',mt*3,q).reshape(-1,3).astype(int);q+=mt*6;q+=m*4;SI=np.frombuffer(C,'u1',m*4,q).reshape(-1,4);q+=m*4;SW=np.frombuffer(C,'u1',m*4,q).reshape(-1,4)/255
def corte(P,z):q=P[abs(P[:,2]-z)<.02];return q[:,0].min(),q[:,0].max(),q[:,1].min(),q[:,1].max()
print('escala',ESC);[print(z,'juego',np.round(corte(PO,z),3),'nuevo',np.round(corte(V,z),3)) for z in(1.8,1.77,1.6)]
V[:,1]-=sum(corte(V,1.79)[2:])/2;V[:,0]+=sum(corte(PO,1.79)[:2])/2-sum(corte(V,1.79)[:2])/2
# otra persona a partir de la misma cabeza: quij (ancho de la mandíbula), corta (alto de la cara de los ojos abajo), ojox (tamaño de los ojos), nariz (ancho), cachete
if 'corta' in op:k_=float(op['corta']);q_=V[:,2]<1.733;V[q_,2]=1.733+(V[q_,2]-1.733)*np.where(V[q_,2]>1.6,k_,1)-np.where(V[q_,2]>1.6,0,(1-k_)*0)
if 'quij' in op:k_=float(op['quij']);V[:,1]*=1+(k_-1)*su(1.70,1.63,V[:,2])*su(-.06,.0,V[:,0])*su(1.585,1.6,V[:,2])
if 'cachete' in op:V[:,1]*=1+(float(op['cachete'])-1)*np.exp(-((V[:,2]-1.69)/.022)**2)*su(-.02,.03,V[:,0])
if 'nariz' in op:V[:,1]*=1+(float(op['nariz'])-1)*np.exp(-((V[:,2]-1.688)/.016)**2)*su(.024,.016,abs(V[:,1]))*su(.04,.06,V[:,0])
if 'boca' in op:q_=su(.05,.03,abs(V[:,1]))*np.exp(-((V[:,2]-1.655)/.013)**2)*su(.03,.05,V[:,0]);V[:,2]+=(V[:,2]-1.655)*(float(op['boca'])-1)*q_
if 'sonrie' in op:ay_=abs(V[:,1]);q_=np.exp(-((ay_-.027)/.013)**2-((V[:,2]-1.655)/.014)**2)*su(.0,.03,V[:,0]);V[:,2]+=float(op['sonrie'])*q_;V[:,1]+=np.sign(V[:,1])*abs(float(op['sonrie']))*.6*q_
if 'ceja' in op:ay_=abs(V[:,1]);V[:,2]+=float(op['ceja'])*(1-ay_/.042).clip(-1,1)*np.exp(-((V[:,2]-1.752)/.012)**2)*su(.0,.03,V[:,0])      # positivo: cejas abiertas; negativo: más ceñudo
if 'ojox' in op:
    for s_ in(1,-1):
        d_=np.hypot((V[:,1]-s_*.034)/1.25,V[:,2]-1.732);q_=(float(op['ojox'])-1)*su(.026,.008,d_)*su(.02,.04,V[:,0]);V[:,1]+=(V[:,1]-s_*.034)*q_*.5;V[:,2]+=(V[:,2]-1.732)*q_
if 'fino' in op:      # mandíbula en punta y cuello más delgado, como en los dibujos
    k_=float(op['fino']);a_=1-k_*su(1.69,1.605,V[:,2])*su(-.05,.03,V[:,0]);V[:,1]*=a_;c_=float(op.get('cuellof',.12));f_=1-c_*su(1.655,1.615,V[:,2])*su(.045,.0,V[:,0])*su(1.555,1.585,V[:,2]);V[:,1]*=f_
if 'orejas' in op:      # orejas grandes: se acercan a la cabeza y se achican
    k_=float(op['orejas']);w0=corte(V,1.79)[3]*float(op.get('sien',.97));ay=abs(V[:,1]);q=(ay>w0)&(V[:,2]>1.62)&(V[:,2]<1.775);print('orejas',q.sum(),'sien',w0,'hasta',ay[q].max());f_=su(0,.012,ay-w0)*q;V[:,2]+=(1.705-V[:,2])*(1-k_)*.7*f_;V[q,1]=np.sign(V[q,1])*(w0+(ay[q]-w0)*k_)
# el cuello de abajo se amolda al del cuerpo, para que entre justo en la camiseta
g=np.random.default_rng(1);te=PO[FO];ce=te.mean(1);k=(ce[:,2]>1.5)&(ce[:,2]<1.64)&(abs(ce[:,1])<.13);te=te[k];w=g.random((60000,2));w[w.sum(1)>1]=1-w[w.sum(1)>1];tt=te[g.integers(0,len(te),60000)];S=tt[:,0]+(tt[:,1]-tt[:,0])*w[:,:1]+(tt[:,2]-tt[:,0])*w[:,1:]
EJ=lambda z:np.stack([np.interp(z,[1.5,1.6],[-.045,-.03]),np.zeros_like(z)],1);cil=lambda P:(lambda d:(np.arctan2(d[:,1],d[:,0]),np.hypot(*d.T)))(P[:,:2]-EJ(P[:,2]))
if op.get('cuello','1')=='1':
    a,r=cil(S);x=lambda a,z:np.stack([np.cos(a)*.07,np.sin(a)*.07,z],1);ar=cKDTree(x(a,S[:,2]));an,rn=cil(V);k=np.where((V[:,2]<1.61))[0];_,ix=ar.query(x(an[k],np.maximum(V[k,2],1.51)),k=12);ro=np.median(r[ix],1);f=su(1.612,1.565,V[k,2])*(rn[k]<.2);nr=rn[k]+(np.minimum(ro,.105)-.0015-rn[k])*f;V[k,:2]=EJ(V[k,2])+(V[k,:2]-EJ(V[k,2]))*(nr/np.maximum(rn[k],1e-6))[:,None]
# por dentro de la camiseta: donde acaba la piel del cuerpo el cuello se mete hacia dentro y se corta
ZN=np.asarray(Image.open(AQ+'/../modelo/zonas.webp').convert('RGB'))/255;q0=4+nj+1200+m*6;q0+=(4-q0%4)%4;UO=np.frombuffer(C,'<u2',m*2,q0).reshape(-1,2)/65535;lz=ZN.shape[0]
zt=lambda u:ZN[(u[:,1]*lz).astype(int).clip(0,lz-1),(u[:,0]*lz).astype(int).clip(0,lz-1)]
cu_t=np.zeros(mt,bool);votos=sum(zt((UO[FO]*np.array(w)[None,:,None]).sum(1)) for w in([1/3]*3,[.6,.2,.2],[.2,.6,.2],[.2,.2,.6]))/4;c3=PO[FO].mean(1);cu_t=(c3[:,2]>1.5)&(np.hypot(c3[:,0]+.03,c3[:,1])<.15)&((votos[:,2]>.5)|(c3[:,2]>1.625))
an_,_=cil(c3[cu_t]);zz=PO[FO[cu_t]][:,:,2].min(1);bi=np.linspace(-np.pi,np.pi,25);zc=np.array([min(zz[abs((an_-a+np.pi)%(2*np.pi)-np.pi)<.2],default=1.56) for a in bi]);print('borde del cuello',zc.round(3))
an,rn=cil(V);bo=np.interp(an,bi,zc);k=(V[:,2]<bo+.012)&(V[:,2]<1.62);h=np.clip((bo+.012-V[:,2])/.03,0,3);V[k,:2]=(EJ(V[:,2])+(V[:,:2]-EJ(V[:,2]))*(1-.13*h/1)[:,None])[k]
F=F[(V[F][:,:,2]-bo[F]).min(1)>-.028]
if op.get('mascara'):      # triángulos del cuerpo que tapa la cabeza nueva (se guarda una vez)
    open(op['mascara'],'wb').write(np.packbits(cu_t).tobytes());print('quita',cu_t.sum(),'de',mt)
# ---- fuera lo que no se ve: el fondo de los ojos y de la boca
ct=V[F].mean(1);pun=np.concatenate([V[F].reshape(-1,3),ct]);ve=np.zeros(len(F),bool);PX=.0013
for el in(-.5,-.15,.2,.6,1.1):
    for az in np.arange(0,2*np.pi,np.pi/9):
        d=np.array([np.cos(az)*np.cos(el),np.sin(az)*np.cos(el),np.sin(el)]);e1=np.array([-np.sin(az),np.cos(az),0]);e2=np.cross(d,e1)
        co=lambda P:(((P@e1+.3)/PX).astype(int),((P@e2+2.2)/PX).astype(int));S_=4000;bu=np.full((int(.6/PX)+4,S_),-9.);i_,j_=co(pun);dp=pun@d
        for a_ in(0,1):
            for b__ in(0,1):np.maximum.at(bu,(i_+a_,j_+b__),dp)
        i_,j_=co(ct);ve|=(ct@d)>bu[i_,j_]-.0035
nv=np.zeros(len(V),bool);nv[F[ve]]=True;ve|=nv[F].all(1);print('visibles',ve.sum(),'de',len(F));F=F[ve]
# ---- reducir
lupa=lambda P:np.array([0,0,1.7])+(P-[0,0,1.7])*(1+.9*su(.02,.08,P[:,0])*su(1.6,1.63,P[:,2])*su(1.79,1.765,P[:,2]))[:,None]
_,un,inv=np.unique(np.round(V*2e5).astype(np.int64),axis=0,return_index=True,return_inverse=True);inv=inv.ravel();W=V[un];FW=inv[F];FW=FW[(FW[:,0]!=FW[:,1])&(FW[:,1]!=FW[:,2])&(FW[:,0]!=FW[:,2])]
L=lupa(W)
def red(ob):
    with open(TR+'/e.bin','wb') as f:f.write(struct.pack('<II',len(L),len(FW)));f.write(L.astype('<f4').tobytes());f.write(FW.astype('<u4').tobytes())
    print(subprocess.run(['node',AQ+'/reduce.mjs',TR+'/e.bin',TR+'/s.bin',str(ob)],capture_output=True,text=True).stdout.strip());return np.fromfile(TR+'/s.bin','<u4').reshape(-1,3).astype(np.int64)
f=red(OBJ);u,f=np.unique(f,return_inverse=True);f=f.reshape(-1,3);P=W[u]
fn=np.cross(P[f[:,1]]-P[f[:,0]],P[f[:,2]]-P[f[:,0]]);N=np.zeros_like(P)
for i in range(3):np.add.at(N,f[:,i],fn)
N=no(N)
at=xatlas.Atlas();at.add_mesh(lupa(P).astype(np.float32),f.astype(np.uint32),N.astype(np.float32));po=xatlas.PackOptions();po.resolution=LADO;po.padding=3;po.bilinear=True;po.create_image=False;co=xatlas.ChartOptions();co.max_iterations=4;co.max_cost=8.;at.generate(co,po)
vm,fu,uv=at[0];f=fu.astype(np.int64);P=P[vm];N=N[vm];uv=uv*np.array([at.width,at.height])/max(at.width,at.height);print('atlas',at.width,at.height,'islas',at.chart_count,'uso',at.utilization,'vértices',len(P),'triángulos',len(f))
# ---- copiar el detalle
H=LADO*2;px=uv*H;tri=np.full((H,H),-1,np.int32);bA=np.zeros((H,H,3),np.float32)
for t,(a,b_,c) in enumerate(f):
    A,Bb,Cc=px[a],px[b_],px[c];x0,y0=np.maximum(np.floor(np.minimum(np.minimum(A,Bb),Cc)).astype(int)-1,0);x1,y1=np.minimum(np.ceil(np.maximum(np.maximum(A,Bb),Cc)).astype(int)+1,H-1)
    X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);d=(Bb[1]-Cc[1])*(A[0]-Cc[0])+(Cc[0]-Bb[0])*(A[1]-Cc[1])
    if abs(d)<1e-9:continue
    l0=((Bb[1]-Cc[1])*(X-Cc[0])+(Cc[0]-Bb[0])*(Y-Cc[1]))/d;l1=((Cc[1]-A[1])*(X-Cc[0])+(A[0]-Cc[0])*(Y-Cc[1]))/d;l2=1-l0-l1;mk=np.minimum(np.minimum(l0,l1),l2)>=-1e-4
    tri[y0:y1+1,x0:x1+1][mk]=t;bA[y0:y1+1,x0:x1+1][mk]=np.stack([l0,l1,l2],-1)[mk]
yy,xx=np.where(tri>=0);t=tri[yy,xx];l=bA[yy,xx].astype(np.float64);mz=lambda A:(A[f[t]]*l[:,:,None]).sum(1);Pp=mz(P);Np=no(mz(N))
r=np.random.default_rng(3);ar=np.linalg.norm(np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]]),axis=1);M=2500000;k=r.choice(len(F),M,p=ar/ar.sum());a,b_=r.random(M),r.random(M);mk=a+b_>1;a[mk],b_[mk]=1-a[mk],1-b_[mk];w=np.stack([1-a-b_,a,b_],1)[:,:,None]
D=(V[F[k]]*w).sum(1);DN=no((NN[F[k]]*w).sum(1));tu=(T[F[k]]*w).sum(1);h_,w_=TEX.shape[:2];DC=TEX[(tu[:,1]%1*h_).astype(int).clip(0,h_-1),(tu[:,0]%1*w_).astype(int).clip(0,w_-1)].astype(np.float64)
if PT and 'foto' in op:      # la cara de la foto, puesta encima siguiendo los puntos de referencia; lo demás, piel limpia con solo las sombras chicas del original
    from scipy.interpolate import RBFInterpolator
    from scipy.ndimage import gaussian_filter as gf
    FO_=np.asarray(Image.open(op['foto']).convert('RGB')).astype(float);hf,wf=FO_.shape[:2];lu=FO_@[.3,.59,.11];mm=np.median(FO_[(lu>150)&(FO_[:,:,0]-FO_[:,:,2]>50)],0);lm=mm@[.3,.59,.11];pb=(FO_[:,:,0]-FO_[:,:,2]>45)&(lu>lm*.72)
    B_=gf(pb*1.,38)+1e-3;lo=np.stack([gf(FO_[:,:,i]*pb,38)/B_ for i in range(3)],-1);FL=FO_*(mm/np.maximum(lo,30))**.9 if op.get('dibujo')!='1' else FO_
    a_=np.array(PT['modelo'],float);b_2=np.array(PT['foto'],float)*wf/1024;U0=(V0[F[k]]*w).sum(1);uf=RBFInterpolator(a_,b_2,kernel='thin_plate_spline',smoothing=1e-9)(U0);ux,uy=uf[:,0].clip(0,wf-1.01),uf[:,1].clip(0,hf-1.01);i_,j_=ux.astype(int),uy.astype(int);fx,fy=(ux-i_)[:,None],(uy-j_)[:,None]
    cf=(FL[j_,i_]*(1-fx)+FL[j_,i_+1]*fx)*(1-fy)+(FL[j_+1,i_]*(1-fx)+FL[j_+1,i_+1]*fx)*fy
    cx_=np.array(PT['ovalo'],float);e_=np.hypot((U0[:,0]-cx_[0])/cx_[2],(U0[:,1]-cx_[1])/np.where(U0[:,1]>cx_[1],cx_[3],cx_[4]));pes=(su(1.,.84,e_)*su(.05,.3,DN[:,0]))[:,None]
    j=np.random.default_rng(5).choice(M,60000);_,iq=cKDTree(D[j]).query(D[j],k=160,workers=-1);lj=DC[j]@[.3,.59,.11];me=np.median(lj[iq],1);_,iq=cKDTree(D[j]).query(D,k=3,workers=-1);ra=np.clip(DC@[.3,.59,.11]/me[iq].mean(1),.8,1.03)[:,None]
    ra=1+(ra-1)*.75*((abs(D[:,1])>.08)&(D[:,2]>1.63)&(D[:,2]<1.77))[:,None]
    pes=pes*(1-su(-.1,-.45,DN[:,2])*su(1.638,1.628,D[:,2]))[:,None];ra=ra*(1-.2*su(.0,-.6,DN[:,2])*su(1.585,1.6,D[:,2])*su(1.655,1.64,D[:,2]))[:,None]      # sombra debajo de la mandíbula
    DC=mm*ra*(1-pes)+cf*pes
di,ix=cKDTree(D).query(Pp,k=10,workers=-1);pe=1/(di+3e-4)**2*(np.einsum('ijk,ik->ij',DN[ix],Np)>.15);ma=pe.sum(1)==0;pe[ma,0]=1;pe/=pe.sum(1,keepdims=True)
CO=(DC[ix]*pe[:,:,None]).sum(1);NO=no((DN[ix]*pe[:,:,None]).sum(1));NO[ma]=Np[ma];NO=no(NO+(Np-NO)*su(1.6,1.57,Pp[:,2])[:,None])
A,Bb,Cc=[P[f[:,i]] for i in range(3)];q1,q2=uv[f[:,1]]-uv[f[:,0]],uv[f[:,2]]-uv[f[:,0]];de=q1[:,0]*q2[:,1]-q2[:,0]*q1[:,1];de=np.where(abs(de)<1e-12,1e-12,de);Tt=((Bb-A)*q2[:,1:2]-(Cc-A)*q1[:,1:2])/de[:,None];Bt=((Cc-A)*q1[:,:1]-(Bb-A)*q2[:,:1])/de[:,None]
tt,bt=Tt[t],Bt[t];tt=no(tt-Np*(tt*Np).sum(1,keepdims=True));bt=no(bt-Np*(bt*Np).sum(1,keepdims=True));nt=no(np.stack([(NO*tt).sum(1),(NO*bt).sum(1),np.maximum((NO*Np).sum(1),.25)],1))
# ---- piel: se lleva al tono medio del cuerpo para que se tiña igual. Ojos y cejas se quedan con su color
X,Y,z=Pp.T;ay=abs(Y);li=lambda c:np.where(c<=10.3,c/255/12.92,((np.maximum(c,0)/255+.055)/1.055)**2.4);sr=lambda c:np.where(c<.0031,c*12.92,1.055*np.maximum(c,1e-6)**(1/2.4)-.055)*255
fr=(X>.03);sat=(CO.max(1)-CO.min(1))/np.maximum(CO.max(1),1);med=np.median(CO[(z>1.77)|((X<0)&(z>1.62))],0);print('piel',med)
osc=su(.74,.6,CO@[.3,.59,.11]/(med@[.3,.59,.11]));ojo=fr&(abs(z-1.733)<.0135)&(ay>.008)&(ay<.062);cej=fr&(z>1.735)&(z<1.772)&(ay<.072)
if PT and 'foto' in op:osc=su(.5,.32,CO@[.3,.59,.11]/(med@[.3,.59,.11]))      # la foto ya viene limpia: ceja es solo lo muy oscuro

bl=su(.3,.2,sat)*su(75,105,CO.max(1));pi_=np.ones(len(z));pi_[ojo]=(1-np.maximum(bl,osc))[ojo];pi_[cej]=np.minimum(pi_,1-osc)[cej]
abajo=su(1.6,1.56,z)[:,None];CO=CO*(1-abajo)+med*abajo;pi_=np.maximum(pi_,abajo[:,0])
K=li(CO)*(np.array([.577,.356,.258])/li(med))
if 'cejas' in op:      # las cejas: parejas y del color del dibujo (vienen a manchas: pelo y piel mezclados)
    c=np.array([int(op['cejas'][i:i+2],16) for i in(0,2,4)],float);zo=fr&(z>1.733)&(z<1.775)&(ay<.075);g_=np.stack([Y,z],1)[zo];os_=osc[zo];kd=cKDTree(g_);_,ix=kd.query(g_,k=90,workers=-1);su_=np.quantile(os_[ix],.62,axis=1);w=np.maximum(su(.28,.6,su_),su(.35,.7,os_))*su(0,.002,g_[:,1]-1.7385+.0055*su(.03,.02,ay[zo]));_,iq=kd.query(g_,k=70,workers=-1);w=np.maximum(w,w[iq].max(1)[iq].min(1)*(w[iq].mean(1)>.25));ww=np.zeros(len(z));ww[zo]=w;CO=CO*(1-ww[:,None])+c*ww[:,None];pi_=np.minimum(pi_,1-ww)
CO=np.where(pi_[:,None]>.02,sr(K)*pi_[:,None]+CO*(1-pi_[:,None]),CO);np.savez(TR+'/bake.npz',Pp=Pp,CO=CO,pi_=pi_,yy=yy,xx=xx,bl=bl,ojo=ojo)
iris=np.zeros(len(z))
if 'iris' in op:           # el ojo se dibuja limpio: iris, pupila, borde y brillo
    c=np.array([int(op['iris'][i:i+2],16) for i in(0,2,4)],float);bla=ojo&(bl>.5);R=float(op.get('rad',.0068))
    for s in(1,-1):
        q=bla&(Y*s>0);cy=(np.quantile(Y[q],.02)+np.quantile(Y[q],.98))/2-s*.0008;cz=(np.quantile(z[q],.05)+np.quantile(z[q],.95))/2+.0012;print('ojo',s,cy.round(4),cz.round(4),np.ptp(Y[q]).round(4),np.ptp(z[q]).round(4))
        q=ojo&(Y*s>0);d=np.hypot(Y-cy,z-cz);v_=bl;br=np.array([238,236,234.])*(.72+.28*su(.006,-.003,z-cz))[:,None]
        ir=c*(.62+.55*su(R*.9,-R,z-cz))[:,None];ir=ir*(1-.72*su(R*.74,R,d))[:,None];ir=ir*(1-.94*su(R*.46,R*.36,d))[:,None];bri=su(R*.3,R*.16,np.hypot(Y-cy-.0024,z-cz-.0027))[:,None];ir=ir+(250-ir)*bri
        m_=su(R*1.06,R*.95,d)[:,None];n_=br*(1-m_)+ir*m_;w=(v_*q)[:,None];CO=CO*(1-w)+n_*w
def lamina(D_,fo):
    I=np.zeros((H,H,3));I[yy,xx]=D_;m=(tri>=0).astype(float)
    for _ in range(8):
        s=np.zeros_like(I);c=np.zeros((H,H))
        for dx,dy in((1,0),(-1,0),(0,1),(0,-1),(1,1),(-1,-1),(1,-1),(-1,1)):s+=np.roll(I*m[:,:,None],(dy,dx),(0,1));c+=np.roll(m,(dy,dx),(0,1))
        g=(m==0)&(c>0);I[g]=s[g]/c[g][:,None];m[g]=1
    I[m==0]=fo;return Image.fromarray(np.clip(I+.5,0,255).astype(np.uint8)).resize((LADO,LADO),Image.LANCZOS)
lamina(CO,(199,159,139)).save(SAL+'-c.webp',quality=88,method=6);lamina(nt*127.5+127.5,(128,128,255)).save(SAL+'-r.webp',quality=82,method=6);lamina(np.stack([iris,iris*0,pi_],1)*255,(0,0,255)).save(SAL+'-z.webp',quality=80,method=6)
# ---- huesos: los del cuerpo en el punto más cercano
cu=np.where(PO[:,2]>1.5)[0];d,ix=cKDTree(PO[cu]).query(P,k=4);w=1/(d+.002)**2;w/=w.sum(1,keepdims=True);G=np.zeros((len(P),25))
for j in range(4):
    for i in range(4):np.add.at(G,(np.arange(len(P)),SI[cu[ix[:,j]],i]),w[:,j]*SW[cu[ix[:,j]],i])
c=su(1.60,1.64,P[:,2]);G*=(1-c)[:,None];G[:,2]+=c;si=np.argsort(-G,1)[:,:4];sw=np.take_along_axis(G,si,1);sw/=sw.sum(1,keepdims=True);qs=np.round(sw*255).astype(int);qs[:,0]+=255-qs.sum(1)
# la versión lejana comparte puntos
np.savez(TR+'/cab.npz',P=P,N=N,uv=uv,f=f)
r=struct.pack('<HH',len(P),len(f))+np.round(P*16000).astype('<i2').tobytes()+np.round(uv*65535).astype('<u2').tobytes()+f.astype('<u2').tobytes()+np.round(N*127).astype('i1').tobytes()+si.astype('u1').tobytes()+qs.astype('u1').tobytes()
open(SB,'wb').write(r);print(len(r),[os.path.getsize(SAL+x) for x in('-c.webp','-r.webp','-z.webp')])
