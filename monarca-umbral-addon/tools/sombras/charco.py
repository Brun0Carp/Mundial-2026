"""Pinta la lámina del charco de sombra: mancha, espiral, anillo roto y vetas (4 cuadros de 256 px)."""
import numpy as np, os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','arte'); N=256; im=np.zeros((N*2,N*2,4)); y,x=np.mgrid[0:N,0:N]; x=(x+.5)/N*2-1;y=(y+.5)/N*2-1; r=np.hypot(x,y); a=np.arctan2(y,x)
rng=np.random.default_rng(11)
def onda(ks,amp,sem): 
    g=np.random.default_rng(sem); return sum(amp/(1+i*.35)*np.sin(a*k+g.random()*6.28) for i,k in enumerate(ks))
def poner(q,col,mask,luz):
    X,Y=(q%2)*N,(q//2)*N; t=im[Y:Y+N,X:X+N]; t[mask,:3]=col if np.ndim(col)==1 else col[mask]; t[mask,3]=luz
H=np.array([159,214,255.]);M=np.array([84,160,226.]);O=np.array([38,84,130.])
b=.84+onda([2,3,5,9,14],.045,1)+np.maximum(0,onda([11,17,23],.05,2))*1.2; rr=r/b
hum=np.clip(.5+.5*np.sin(a*3+np.log(r+.05)*5+onda([4,7],.8,4)),0,1)**4
poner(0,np.stack([4+16*hum,6+22*hum,10+34*hum],-1),rr<1,255); poner(0,O,(rr<1)&(rr>.955),120); poner(0,H,(rr<1)&(rr>1-.014-.016*(.5+.5*np.sin(a*5+1))),12)
f=(a*3-np.log(r+.02)*6.6+onda([2,5],.35,6))%(2*np.pi)/(2*np.pi); an=.022+.055*np.clip((r-.2)/.6,0,1)*(.5+.5*np.sin(a*2+r*7)); z=(r>.14)&(r<.8)
poner(1,M,z&(f<an),40); poner(1,H,z&(f<an*.45),12)
for ra,w,n,s in((.93,.017,5,0),(.985,.009,9,1)):
    ph=(a/(2*np.pi)*n+onda([1,2],.05,s+7))%1; poner(2,H if s==0 else M,(np.abs(r-ra)<w*(1-np.abs(ph-.36)*1.6))&(ph<.72),12)
for k in range(13):
    t0=k/13*6.283+rng.random()*.3; L=.55+rng.random()*.42; cu=(rng.random()-.5)*1.6; g1,g2=rng.random(2)*6.28
    c=t0+cu*r+.10*np.sin(r*13+g1)+.05*np.sin(r*31+g2); d=np.abs((a-c+np.pi)%(2*np.pi)-np.pi)*r; w=.012*(1-r/L); m=(r<L)&(r>.05)
    poner(3,M,m&(d<w+.004),40); poner(3,H,m&(d<w*.5+.001),12)
Image.fromarray(np.clip(im,0,255).astype('uint8'),'RGBA').save(R+'/charco.png',optimize=True)
