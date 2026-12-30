"""Pone los huesos del juego (huesos.js) a la malla que deja fabrica.py y escribe el archivo final.   python3 esqueleto.py carpeta_trabajo salida.bin
   Cada hueso se coloca en la pose del modelo; el juego los lleva a la suya. Orden: los 23 de HUESO y dos más que reparten el giro de la muñeca."""
import sys,json,struct
import numpy as np
TR,SAL=sys.argv[1:3];z=np.load(TR+'/malla.npz');P,N,uv,f=z['P'],z['N'],z['uv'],z['f'];n=len(P)
su=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));U=lambda v:np.array(v,float)/np.linalg.norm(v)
def ejes(y,ref):y=U(y);x=U(np.cross(y,ref));return np.stack([x,y,np.cross(x,y)],1)
# medidas del esqueleto del juego
import re,os
hz=open(os.path.dirname(os.path.abspath(__file__))+'/../huesos.js').read();BR,AB=map(float,re.search(r'BR=([\d.]+),AB=([\d.]+)',hz).groups());G=1.1;NY,FA=.092*G,.036*G
A=np.array
C_=A([-.02,0,1.525]);H_=A([-.02,0,1.015]);CAB=A([-.005,0,1.73])
B=[None]*25;x,y,h=P.T
def pon(i,E,o,lar=1,anc=1):M=np.eye(4);M[:3,:3]=E*A([anc,lar,anc]);M[:3,3]=o;B[i]=M
iz=A([0,1,0]);fr=np.cross(iz,U(C_-H_));pon(0,ejes(C_-H_,fr),H_,np.linalg.norm(C_-H_)/.51);pon(1,ejes(C_-H_,fr),C_);pon(2,ejes([0,0,1],[1,0,0]),CAB)
W=np.zeros((n,25));P2=P.copy()
infos=[]
for l,s in((0,1),(1,-1)):
    S=A([-.05,s*.195,1.495]);K=A([-.052,s*.305,1.265]);M=A([-.022,s*.425,1.065])
    q=U(np.cross(K-A([.1,0,0])-S,M-K+A([.1,0,0])));pon(3+l,ejes(K-S,q),S,np.linalg.norm(K-S)/BR,1/1.07);Ef=ejes(M-K,q);pon(5+l,Ef,K,np.linalg.norm(M-K)/AB,1/1.07)
    # mano: el lado delgado de la palma dice hacia dónde mira
    Yh=U(A([.004,s*.4685,.985])-M);d=P-M;t=d@Yh;pal=(t>.02)&(t<.075)&(y*s>.35)&(h<1.09)&(x<.028);c=P[pal]-P[pal].mean(0);w,v=np.linalg.eigh(c.T@c);nn=v[:,0];nn=nn*np.sign(nn[0]);nn=U(nn-Yh*(nn@Yh));X=-nn;E=np.stack([X,Yh,np.cross(X,Yh)],1);print('palma mira a',nn.round(2),'eje pulgar',E[:,2].round(2))
    g=1/G*1.0;b0=13+l*5;k=.096/NY
    pon(b0,E,M,k,k)
    for j,o in((1,0),(3,0)):pon(b0+j,E,M+Yh*.096,k,k);pon(b0+j+1,E,M+Yh*(.096+FA*k),k,k)
    gi=np.arctan2(-(E[:,0]@Ef[:,2]),E[:,0]@Ef[:,0]);R=np.stack([Ef[:,0]*np.cos(gi)-Ef[:,2]*np.sin(gi),Ef[:,1],Ef[:,0]*np.sin(gi)+Ef[:,2]*np.cos(gi)],1);pon(23+l,R,K,np.linalg.norm(M-K)/AB,1/1.07);infos.append(float(gi))
    # piernas
    c_,s_=np.cos(.19*s),np.sin(.19*s);ref=A([-s_,c_,0]);Cd=A([-.03,s*.09,1.015]);R_=A([-.03,s*.166,.6]);T_=A([-.085,s*.232,.075]);pon(7+l,ejes(R_-Cd,ref),Cd,np.linalg.norm(R_-Cd)/.47);pon(9+l,ejes(T_-R_,ref),R_,np.linalg.norm(T_-R_)/.47)
    a=.17*s;pon(11+l,ejes([np.cos(a),np.sin(a),0],[0,0,1]),T_)
    # ---- pesos
    L=y*s>0;ya=np.interp(h,[.9,.98,1.04,1.1,1.22,1.28,1.335],[.33,.32,.30,.27,.205,.19,.185]);ya_s=abs(y)
    an=np.interp(h,[1.3,1.52],[.012,.06]);wa=np.where(h<1.33,(ya_s>ya)*1.,su(-an,an,ya_s-.195))*(h>.88)*L;wa*=1-su(1.555,1.60,h)
    te=(P-K)@U(U(M-K)+U(K-S));wf=su(-.045,.045,te);tm=(P-M)@U(M-K);wm=su(-.022,.016,tm);tw=np.clip(((P-K)@U(M-K))/np.linalg.norm(M-K),0,1);tw=su(.25,.95,tw)
    W[:,3+l]+=wa*(1-wf);W[:,5+l]+=wa*wf*(1-wm)*(1-tw);W[:,23+l]+=wa*wf*(1-wm)*tw;man=wa*wf*wm
    lo=(P-M)@Yh;la=((P-M)@E[:,2])*(-1 if l==0 else 1)   # la: hacia el pulgar
    # cada dedo es un trozo suelto de malla más allá de los nudillos; se le busca su línea y se le asignan los puntos de alrededor
    _,ig=np.unique(np.round(P*1e5).astype(int),axis=0,return_inverse=True);ig=ig.ravel()
    for co_ in np.arange(.106,.15,.004):
        fu=(lo>co_)&(man>.9);cj=np.arange(ig.max()+1);co={}
        def raiz(q):
            while cj[q]!=q:q=cj[q]
            return q
        for t in f:
            for q,r in((t[0],t[1]),(t[1],t[2]),(t[2],t[0])):
                if fu[q] and fu[r]:cj[raiz(ig[q])]=raiz(ig[r])
        for q in np.where(fu)[0]:co.setdefault(raiz(ig[q]),[]).append(q)
        co=sorted([A(q) for q in co.values() if len(q)>8 and lo[q].max()>.135],key=lambda q:-la[q].mean())
        if len(co)==4:break
    print('dedos',co_.round(3),[(len(q),la[q].mean().round(3)) for q in co]);assert len(co)==4
    li=[]
    for q in co:
        c=np.array([la[q].mean(),lo[q].mean()]);w_,v_=np.linalg.eigh(np.cov(np.stack([la[q],lo[q]])));d_=v_[:,1]*np.sign(v_[1,1]);li.append((c,d_))
    di=np.stack([abs((la-c[0])*d_[1]-(lo-c[1])*d_[0]) for c,d_ in li],1);cu=di.argmin(1)
    for k_,q in enumerate(co):cu[q]=k_
    pul=(la>.036)&(lo<.105)&(la>.030+(lo-.03)*.25)&~(np.isin(np.arange(n),np.concatenate(co)));dq=su(.086,.106,lo)*(~pul);pq=su(.124,.138,lo)*(~pul);ind=(cu==0)*1.
    # los dedos venían muy abiertos en abanico: se juntan un poco girando cada uno en su nudillo
    ev=(-1 if l==0 else 1)*E[:,2]
    for k_,(c,d_) in enumerate(li):
        m_=(cu==k_)&(man>.5)&(lo>.08)&~pul;an_=np.arctan2(d_[0],d_[1])*.62*su(.082,.108,lo);x0=c[0]+(.094-c[1])*d_[0]/d_[1];u_=la-x0;w_=lo-.094
        nl=x0+u_*np.cos(an_)-w_*np.sin(an_);nw=.094+w_*np.cos(an_)+u_*np.sin(an_);D_=(nl-la)[:,None]*ev+(nw-lo)[:,None]*Yh;P2[m_]+=D_[m_]
    W[:,b0]+=man*(1-dq)
    for e,i in((1-ind,1),(ind,3)):W[:,b0+i]+=man*dq*(1-pq)*e;W[:,b0+i+1]+=man*dq*pq*e
    if l==0:infos.append(dict(la=[float(np.quantile(la[man>.9],q)) for q in(0,.5,1)],lo=float(lo[man>.9].max())))
    # pierna
    wl=su(1.05,.87,h)*(1-wa)*(ya_s<.36)*su(-.02,.02,y*s);wk=su(.045,-.045,(P-R_)@A([0,0,1])+ (x+.03)*.1);wt=su(.155,.095,h-(x+.085)*.35*(x>-.085))
    W[:,7+l]+=wl*(1-wk);W[:,9+l]+=wl*wk*(1-wt);W[:,11+l]+=wl*wk*wt
res=np.clip(1-W.sum(1),0,1);cu=su(1.59,1.66,h+.5*x)*(np.hypot(x+.01,y)<.118);cu=np.where(h>1.62,np.maximum(cu,su(1.62,1.65,h)),cu);cu=np.where((np.hypot(x+.03,y)>.067)&(h<1.60),0,cu);pe=su(1.1,1.33,h)
W[:,2]+=res*cu;W[:,1]+=res*(1-cu)*pe;W[:,0]+=res*(1-cu)*(1-pe)
# suaviza los pesos entre vecinos (sin mezclar dedos)
_,ig=np.unique(np.round(P*1e5).astype(int),axis=0,return_inverse=True);ig=ig.ravel();m=ig.max()+1;ed=np.unique(np.sort(np.concatenate([ig[f[:,[0,1]]],ig[f[:,[1,2]]],ig[f[:,[2,0]]]]),1),axis=0);w=np.zeros((m,25));w[ig]=W;cen=np.zeros((m,3));cen[ig]=P
fi=~((abs(cen[:,1])>.4)&(cen[:,2]<1.01))
for _ in range(2):
    s=np.zeros_like(w);c=np.zeros(m);np.add.at(s,ed[:,0],w[ed[:,1]]);np.add.at(s,ed[:,1],w[ed[:,0]]);np.add.at(c,ed.ravel(),1);w=np.where(fi[:,None],w*.5+.5*s/np.maximum(c,1)[:,None],w)
W=w[ig];si=np.argsort(-W,1)[:,:4];sw=np.take_along_axis(W,si,1);sw/=sw.sum(1,keepdims=True)
q=np.round(sw*255).astype(int);q[:,0]+=255-q.sum(1)
# caras: primero el cuerpo, al final los tenis (en la playa no se dibujan)
za=(P[f][:,:,2].mean(1)<.115);f=np.concatenate([f[~za],f[za]]);inv=np.stack([np.linalg.inv(b)[:3] for b in B])
cab=dict(n=n,t=len(f),tenis=int(za.sum()),gi=[g for g in infos if isinstance(g,float)]);print(cab,[i for i in infos if isinstance(i,dict)])
j=json.dumps(cab).encode();j+=b' '*((4-len(j)%4)%4)
r=struct.pack('<I',len(j))+j+inv.astype('<f4').tobytes()+np.round(P2*16000).astype('<i2').tobytes()
r+=b'\0'*(-len(r)%4)+np.round(uv*65535).astype('<u2').tobytes()+f.astype('<u2').tobytes();r+=np.concatenate([np.round(N*127),np.zeros((n,1))],1).astype('i1').tobytes()+si.astype('u1').tobytes()+q.astype('u1').tobytes()
open(SAL,'wb').write(r);print(len(r))
