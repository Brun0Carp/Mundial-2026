"""Pinta el velo de humo que envuelve a las sombras (repetible) y la lámina de sus partículas."""
import numpy as np, os
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','arte'); N=128
def fbm(sem,base,oc=4):
    r=np.random.default_rng(sem);o=np.zeros((N,N));a=1;t=0
    for k in range(oc):
        n=base*2**k; g=np.pad(r.random((n,n)),((0,1),(0,1)),'wrap');x=np.arange(N)*n/N;i=x.astype(int);f=x-i;f=f*f*(3-2*f)
        A=g[i][:,i]*(1-f)+g[i][:,i+1]*f;B=g[i+1][:,i]*(1-f)+g[i+1][:,i+1]*f;o+=a*(A*(1-f[:,None])+B*f[:,None]);t+=a;a*=.55
    return o/t
y,x=np.mgrid[0:N,0:N];a,b=fbm(2,4),fbm(3,4);n=fbm(5,6)[(y+a*46).astype(int)%N,(x+b*46).astype(int)%N];n=(n-n.min())/(n.max()-n.min())
al=np.clip((n-.38)/.34,0,1);v=1-np.abs(n-.5)/.02;v=np.clip(v,0,1)*(a>.48) # filamentos fríos en el borde del humo
al=np.floor(al*6)/6; im=np.zeros((N,N,4));im[...,:3]=np.array([3,5,10])+np.array([80,150,215])*(v*.6)[...,None];im[...,3]=np.maximum(78+al*140,v*150)
im=im.reshape(N//2,2,N//2,2,4).mean((1,3)).repeat(2,0).repeat(2,1) # píxel visible, como el resto
Image.fromarray(np.clip(im,0,255).astype('uint8'),'RGBA').save(R+'/velo.png',optimize=True)
# Partículas (32 px cada una): 0 trozo con borde frío · 1 lengua de sombra · 2 bocanada · 3 niebla
P=np.zeros((32,128,4));yy,xx=np.mgrid[0:32,0:32]-15.5;g=np.random.default_rng(4);ru=np.kron(g.random((16,16)),np.ones((2,2)))
P[6:26,6:26]=[70,140,205,255];P[8:24,8:24]=[6,9,15,255]
h=(yy+15.5)/31;cx=(np.sin(h*9+.6)*4.2+np.sin(h*17)*1.3)*(1-h*.75);an=.8+h**1.1*8.5;k=np.abs(xx-cx)/an+(ru-.5)*.35;m=k<1 # punta arriba, base que se disuelve
P[:,32:64]=np.dstack([np.where(k>.74,24,4),np.where(k>.74,52,7),np.where(k>.74,84,12),m*230*np.clip(h*3,0,1)*np.floor(np.clip((1.05-h)*2.2,0,1)*5)/5])
for q,(o,al) in enumerate(((225,1),(150,1))):
    r=np.hypot(xx,yy)/15.5+(ru-.5)*(.34 if q==0 else .2);a2=np.floor(np.clip(1.15-r,0,1)**.8*5)/5
    P[:,64+q*32:96+q*32]=np.dstack([np.full((32,32),4),np.full((32,32),6),np.full((32,32),11),a2*o])
Image.fromarray(np.clip(P,0,255).astype('uint8'),'RGBA').save(R+'/sombra_part.png',optimize=True)
