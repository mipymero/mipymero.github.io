"""Dibuja encima de una cabeza ya hecha las líneas de la cara (párpados, nariz, boca), sin tocar lo demás.
   python3 lineas.py modelo/cab-X lineas.png salida      lineas.png: transparente, vista de frente; 1000 px = 0,2 m, centro en y=0, z=1,70
   python3 lineas.py modelo/cab-X mapa salida.png        saca la vista de frente, para dibujar sobre ella"""
import sys,struct
import numpy as np
from PIL import Image
base,que,sal=sys.argv[1:4];C=open(base+'.bin','rb').read();m,t=struct.unpack('<HH',C[:4]);q=4;P=np.frombuffer(C,'<i2',m*3,q).reshape(-1,3)/16000;q+=m*6;U=np.frombuffer(C,'<u2',m*2,q).reshape(-1,2)/65535;q+=m*4;F=np.frombuffer(C,'<u2',t*3,q).reshape(-1,3).astype(int);q+=t*6;N=np.frombuffer(C,'i1',m*3,q).reshape(-1,3)/127
def pinta(px,val,H,z=None):      # reparte val (por vértice) en los píxeles de cada triángulo
    O=np.zeros((H,H,val.shape[1]));M=np.full((H,H),-9.)
    for f in F:
        A,B,C_=px[f];x0,y0=np.maximum(np.floor(px[f].min(0)).astype(int)-2,0);x1,y1=np.minimum(np.ceil(px[f].max(0)).astype(int)+2,H-1);d=(B[1]-C_[1])*(A[0]-C_[0])+(C_[0]-B[0])*(A[1]-C_[1])
        if abs(d)<1e-9 or x1<x0 or y1<y0:continue
        X,Y=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);a=((B[1]-C_[1])*(X-C_[0])+(C_[0]-B[0])*(Y-C_[1]))/d;b=((C_[1]-A[1])*(X-C_[0])+(A[0]-C_[0])*(Y-C_[1]))/d;c=1-a-b
        e=np.minimum(np.minimum(a,b),c);h=np.zeros_like(a) if z is None else a*z[f[0]]+b*z[f[1]]+c*z[f[2]]
        if z is None:h=np.minimum(e,0)*40
        k=(e>=(-1e-6 if z is not None else -.2))&(h>M[y0:y1+1,x0:x1+1]);M[y0:y1+1,x0:x1+1][k]=h[k];O[y0:y1+1,x0:x1+1][k]=(np.stack([a,b,c],-1)@val[f])[k]
    return O,M>-9
def toma(I,x,y):
    h,w=I.shape[:2];x=x.clip(0,w-1.01);y=y.clip(0,h-1.01);i,j=x.astype(int),y.astype(int);u,v=(x-i)[...,None],(y-j)[...,None];return(I[j,i]*(1-u)+I[j,i+1]*u)*(1-v)+(I[j+1,i]*(1-u)+I[j+1,i+1]*u)*v
co=np.asarray(Image.open(base+'-c.webp').convert('RGB')).astype(float)
if que=='mapa':
    f=np.stack([500+P[:,1]*5000,500-(P[:,2]-1.7)*5000],1);O,k=pinta(f,U,1000,P[:,0]);S=co.shape[0];o=toma(co,O[...,0]*S-.5,O[...,1]*S-.5);o[~k]=255;Image.fromarray(o.astype('uint8')).save(sal);sys.exit()
H=1024;L=np.asarray(Image.open(que).convert('RGBA')).astype(float);kl=L.shape[0]/1000;O,k=pinta(U*H,np.concatenate([P,N],1),H)
a=toma(L,(500+O[...,1]*5000)*kl-.5,(500-(O[...,2]-1.7)*5000)*kl-.5);w=(a[...,3]/255*k*(O[...,0]>.02)*np.clip(O[...,3]/.25,0,1))[...,None]
g=lambda s:np.asarray(Image.open(base+s).convert('RGB').resize((H,H),Image.LANCZOS)).astype(float)
c=g('-c.webp')*(1-w)+a[...,:3]*w;z=g('-z.webp');z[...,2:3]*=1-w
Image.fromarray(c.clip(0,255).astype('uint8')).save(sal+'-c.webp',quality=88,method=6);Image.fromarray(z.clip(0,255).astype('uint8')).save(sal+'-z.webp',quality=84,method=6)
