"""Pinta, por rango, el humo interior y la lámina de contorno y adornos; y las láminas de partículas y de luz."""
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
al=np.floor(al*6)/6; COLOR=['7fb4d8','d6efff','46f0a4','3f92ff','ffb02e','ff3f58','c85cff'] # igual que rangos.mjs
c=lambda h:np.array([int(h[k:k+2],16) for k in(0,2,4)],float)
gr=lambda im:im.reshape(im.shape[0]//2,2,im.shape[1]//2,2,4).mean((1,3)).repeat(2,0).repeat(2,1)
def guardar(im,n): Image.fromarray(np.clip(im,0,255).astype('uint8'),'RGBA').save(f'{R}/{n}.png',optimize=True)
v0=1-np.abs(n-.5)/.02;v1=1-np.abs(n-.62)/.03
for q,h in enumerate(COLOR):
    k=c(h); v=np.maximum(np.clip(v0,0,1)*(a>.48-q*.03),np.clip(v1,0,1)*(b>.62-q*.05)*(q>2)); glow=np.clip((.52-n)/.3,0,1)*(.05+q*.035) # más rango: más vetas y brasas de luz
    im=np.zeros((N,N,4));im[...,:3]=np.array([3,5,10])+k*(v*(.5+q*.06)+glow)[...,None];im[...,3]=np.maximum(80+al*142,v*(140+q*14)); guardar(gr(im),f'velo_{q}')
    # lámina 256×256: marcos (arriba) y materiales (abajo)
    L=np.zeros((512,512,4)); g=np.random.default_rng(40+q)
    for roto in(0,1):
        for tx,w in enumerate((2,4.5,8,20)):
            for ty,hh in enumerate((2,4.5,8,20)):
                X,Y=tx*64+roto*256,ty*64; t=L[Y:Y+64,X:X+64]; px=max(1,round(64*(.24+q*.022)/w)); py=max(1,round(64*(.24+q*.022)/hh)); yy2,xx2=np.mgrid[0:64,0:64]; bo=(np.minimum(xx2,63-xx2)<px)|(np.minimum(yy2,63-yy2)<py)
                if roto: bo&=np.kron(g.random((16,16)),np.ones((4,4)))>np.linspace(.03,.5-q*.03,64)[:,None]
                t[bo,:3]=k*.8+255*.2;t[bo,3]=12
    yy2,xx2=np.mgrid[0:32,0:32]; d=np.minimum(np.minimum(xx2,31-xx2),np.minimum(yy2,31-yy2)); ru2=np.kron(g.random((16,16)),np.ones((2,2)))
    for m in range(3): # hueso: placa oscura · filo: oscuro con núcleo · luz: energía pura
        t=np.zeros((32,32,4)); t[...,:3]=np.array([10,14,22])+ru2[...,None]*np.array([16,22,34]);t[...,3]=255
        if m==0: t[d<3,:3]=k*.75;t[d<3,3]=30
        if m==1: e=np.clip(1-np.abs(xx2-15.5)/9,0,1)[...,None];t[...,:3]=t[...,:3]*(1-e)+k*e*.55;t[...,3]=255-170*e[...,0];t[d<4,:3]=k*.8+51;t[d<4,3]=12
        if m==2: t[...,:3]=k*.55+255*.45*(.6+.4*ru2[...,None]);t[...,3]=10;t[d<5,:3]=k
        L[256:320,m*64:m*64+64]=t.repeat(2,0).repeat(2,1)
    # cristal: celdas con aristas encendidas · núcleo: luz con destellos · negro: pupila
    y6,x6=np.mgrid[0:64,0:64]; pts=np.random.default_rng(9).random((15,2))*64; ds=np.sort(np.stack([np.hypot(x6-px_,y6-py_) for px_,py_ in pts]),0); e=np.clip(1-(ds[1]-ds[0])/2.1,0,1)*.85; f=(np.argmin(np.stack([np.hypot(x6-px_,y6-py_) for px_,py_ in pts]),0)*37%11)/11; dd=np.minimum(np.minimum(x6,63-x6),np.minimum(y6,63-y6)); e=np.maximum(e,(dd<2)*.9)
    t=np.zeros((64,64,4)); t[...,:3]=(np.array([7,11,22])+k*(.05+.20*f)[...,None])*(1-e[...,None])+(k*.78+56)*e[...,None]; t[...,3]=95-83*np.clip(e,0,1); L[256:320,192:256]=t
    r6=np.hypot(x6-31.5,y6-31.5)/31.5; th=np.arctan2(y6-31.5,x6-31.5); g6=np.clip(1.15-r6*(.95+.12*np.sin(th*8)),0,1)**.8; t=np.zeros((64,64,4)); t[...,:3]=k*.55*g6[...,None]+255*np.clip(g6*1.25-.45,0,1)[...,None]; t[...,3]=8; t[r6>1.02+.06*np.sin(th*8)]=0; L[256:320,256:320]=t
    t=np.zeros((64,64,4)); t[...,:3]=[1,2,5]; t[...,3]=255; t[dd<4,:3]=k*.6; t[dd<4,3]=40; L[256:320,320:384]=t
    guardar(L,f'rango_{q}')
# Partículas (32 px cada una): 0 trozo con borde frío · 1 lengua de sombra · 2 bocanada · 3 niebla
P=np.zeros((32,128,4));yy,xx=np.mgrid[0:32,0:32]-15.5;g=np.random.default_rng(4);ru=np.kron(g.random((16,16)),np.ones((2,2)))
P[6:26,6:26]=[70,140,205,255];P[8:24,8:24]=[6,9,15,255]
h=(yy+15.5)/31;cx=(np.sin(h*9+.6)*4.2+np.sin(h*17)*1.3)*(1-h*.75);an=.8+h**1.1*8.5;k=np.abs(xx-cx)/an+(ru-.5)*.35;m=k<1 # punta arriba, base que se disuelve
P[:,32:64]=np.dstack([np.where(k>.74,24,4),np.where(k>.74,52,7),np.where(k>.74,84,12),m*230*np.clip(h*3,0,1)*np.floor(np.clip((1.05-h)*2.2,0,1)*5)/5])
for q,(o,al) in enumerate(((225,1),(150,1))):
    r=np.hypot(xx,yy)/15.5+(ru-.5)*(.34 if q==0 else .2);a2=np.floor(np.clip(1.15-r,0,1)**.8*5)/5
    P[:,64+q*32:96+q*32]=np.dstack([np.full((32,32),4),np.full((32,32),6),np.full((32,32),11),a2*o])
Image.fromarray(np.clip(P,0,255).astype('uint8'),'RGBA').save(R+'/sombra_part.png',optimize=True)

# Luz (32 px cada una, blanca; el color lo pone el rango): 0 resplandor · 1 haz vertical · 2 destello de ojo · 3 mancha en el suelo
Z=np.zeros((32,128));r=np.hypot(xx,yy)/15.5
Z[:,:32]=np.clip(1-r,0,1)**2.1
Z[:,32:64]=np.exp(-(xx/5.2)**2)*np.clip(np.sin(np.clip((yy+15.5)/31,0,1)*np.pi),0,1)**.8*(.72+.28*np.cos(xx*1.7))
Z[:,64:96]=np.clip(np.exp(-(xx/4)**2-(yy/3.2)**2)+.75*np.exp(-(xx/9)**2-(yy/.9)**2)+.3*np.exp(-(xx/.9)**2-(yy/6)**2),0,1)*np.clip(1.25-r,0,1)
th=np.arctan2(yy,xx);Z[:,96:]=np.clip(1-r,0,1)**1.4*(.62+.38*np.sin(th*9+np.sin(th*4)*2))
Image.fromarray(np.dstack([np.full((32,128,3),255),np.clip(Z,0,1)*255]).astype('uint8'),'RGBA').save(R+'/luz.png',optimize=True)

# Rayos (4 variantes de 32 px, blancos)
Q=np.zeros((128,128)); g=np.random.default_rng(12)
for v in range(4):
    x0=16.; xs=[]
    for y0 in range(128): x0+=g.normal(0,1.1)+(16-x0)*.05+(g.random()<.09)*g.normal(0,5); x0=min(26,max(6,x0)); xs.append(x0)
    for y0,xc in enumerate(xs):
        d=np.abs(np.arange(32)-xc); f=min(1,(127-y0)/14,y0/4+.3); Q[y0,v*32:v*32+32]=np.clip(np.clip(1.7-d,0,1)+.5*np.exp(-(d/3.4)**2),0,1)*f
    for _ in range(3): # ramas
        y0=int(g.integers(15,95)); xc=xs[y0]; s0=g.choice([-1,1])
        for q in range(int(g.integers(9,20))):
            xc+=s0*g.random()*1.3; yq=y0+q
            if yq<128: d=np.abs(np.arange(32)-xc); Q[yq,v*32:v*32+32]=np.maximum(Q[yq,v*32:v*32+32],np.clip(1.2-d,0,1)*.75*(1-q/20))
Image.fromarray(np.dstack([np.full((128,128,3),255),np.clip(Q,0,1)*255]).astype('uint8'),'RGBA').save(R+'/rayos.png',optimize=True)
# Eclipse 512×512: disco · corona · disco agrietado · rayos de la corona
M=256; y7,x7=np.mgrid[0:M,0:M]; x7=(x7-127.5)/127.5; y7=(y7-127.5)/127.5; r=np.hypot(x7,y7); th=np.arctan2(y7,x7); hielo=np.array([170,220,255.]); X=np.zeros((512,512,4))
d=X[:M,:M]; d[r<.72]=[2,3,7,255]; bo=(r<.72)&(r>.70); d[bo,:3]=[225,244,255]; d[bo,3]=8
fil=sum(np.sin(th*n+p)*a for n,p,a in((7,.4,.5),(13,2.1,.35),(29,1.2,.3),(53,.3,.22))); w=np.clip(1-(r-.70)/(.17+.075*fil),0,1)**1.9; co=X[:M,M:]; co[...,:3]=hielo*.8+255*.2*w[...,None]; co[...,3]=np.where(r>.69,w*235,0)
g=np.random.default_rng(5); c7=X[M:,:M]; c7[...]=d
for _ in range(7):
    px_,py_=0.,0.; an=g.random()*6.28
    for q in range(70):
        an+=g.normal(0,.28); px_+=np.cos(an)*.0115; py_+=np.sin(an)*.0115; h=np.hypot(x7-px_,y7-py_)<.012*(1.15-q/90); h&=r<.71; c7[h,:3]=[215,240,255]; c7[h,3]=8
ra=X[M:,M:]; ray=np.clip(sum(np.maximum(0,np.sin(th*n+p))**9 for n,p in((5,.7),(9,2.),(4,1.3)))*.5,0,1); ra[...,:3]=hielo; ra[...,3]=np.where(r>.44,(ray*.8+.2)*np.clip(1-(r-.44)/.56,0,1)**1.7*150,0)
Image.fromarray(np.clip(X,0,255).astype('uint8'),'RGBA').save(R+'/eclipse.png',optimize=True)
