"""Vista previa del modelo sin abrir Minecraft (z-buffer en numpy)."""
import numpy as np, math
from PIL import Image
from arte import UV
def R(r):
    x,y,z=[math.radians(v) for v in(-r[0],r[1],-r[2])]
    X=np.array([[1,0,0],[0,math.cos(x),-math.sin(x)],[0,math.sin(x),math.cos(x)]]);Y=np.array([[math.cos(y),0,math.sin(y)],[0,1,0],[-math.sin(y),0,math.cos(y)]]);Z=np.array([[math.cos(z),-math.sin(z),0],[math.sin(z),math.cos(z),0],[0,0,1]])
    return Z@Y@X
def pose(ab=1,h=(0,0,0),incl=0,giro=0):
    d={"base":([-incl-10,giro,0],[0,0,0]),"libro":([0,-90*(1-ab),0],[0,0,0]),"izquierda":([0,-90*(1-ab),0],[0,0,0]),"derecha":([0,90*(1-ab),0],[0,0,0]),"lomo":([0,0,0],[0,0,-1.85*(1-ab)])}
    for i,v in enumerate(h,1): d[f"hoja{i}"]=([0,180*v*ab,0],[0,0,0]); d[f"punta{i}"]=([0,-40*math.sin(math.pi*v),0],[0,0,0])
    return d
def render(geo,tex,po,W=480,H=400,dist=34,fondo=(70,90,110,255),S=2):
    W*=S;H*=S; T=np.array(tex.convert("RGBA")); im=np.zeros((H,W,4),np.uint8); im[:]=fondo; zb=np.full((H,W),1e9); M={}
    f=W*1.1; luz=np.array([-.35,.6,-.72])
    for b in geo["bones"]:
        r,t=po.get(b["name"],([0,0,0],[0,0,0])); p=np.array(b["pivot"],float); m=R(r); tr=p-m@p+np.array(t)
        if b.get("parent"): pm,pt=M[b["parent"]]; m,tr=pm@m,pm@tr+pt
        M[b["name"]]=(m,tr)
        for c in b.get("cubes",[]):
            o=np.array(c["origin"]);s=np.array(c["size"]);x0,y0,z0=o;x1,y1,z1=o+s
            # esquinas: arriba-izq, arriba-der, abajo-izq vistas desde fuera (x+ = derecha mirando de frente)
            Q={"north":((x0,y1,z0),(x1,y1,z0),(x0,y0,z0)),"south":((x1,y1,z1),(x0,y1,z1),(x1,y0,z1)),"east":((x0,y1,z1),(x0,y1,z0),(x0,y0,z1)),"west":((x1,y1,z0),(x1,y1,z1),(x1,y0,z0)),"up":((x0,y1,z1),(x1,y1,z1),(x0,y1,z0)),"down":((x0,y0,z0),(x1,y0,z0),(x0,y0,z1))}
            cr=R(c.get("rotation",[0,0,0]));cp=np.array(c.get("pivot",[0,0,0]),float)
            for k,q in Q.items():
                a,bb,cc=[m@(cr@(np.array(v)-cp)+cp)+tr for v in q]; U,V=bb-a,cc-a
                uv=c["uv"][k]; n=np.cross(U,V); nn=np.linalg.norm(n)
                if nn<1e-9: continue
                n/=nn; cam=np.array([0,0,-dist])
                if n@(a-cam)>0: n=-n; tras=True
                else: tras=False
                P=[a,bb,cc,bb+V]; pr=[(W/2+f*v[0]/(v[2]+dist),H/2-f*v[1]/(v[2]+dist)) for v in P]
                xs=[p[0] for p in pr];ys=[p[1] for p in pr]; xa,xb=max(0,int(min(xs))),min(W,int(max(xs))+2);ya,yb=max(0,int(min(ys))),min(H,int(max(ys))+2)
                if xa>=xb or ya>=yb: continue
                gx,gy=np.meshgrid(np.arange(xa,xb)+.5,np.arange(ya,yb)+.5)
                D=np.stack([(gx-W/2)/f,-(gy-H/2)/f,np.ones_like(gx)],-1); den=D@n
                den=np.where(abs(den)<1e-9,1e-9,den); t=((a-cam)@n)/den; h=D*t[...,None]+cam-a
                G=np.linalg.inv(np.array([[U@U,U@V],[U@V,V@V]])); hu,hv=h@U,h@V; u=G[0,0]*hu+G[0,1]*hv; v=G[1,0]*hu+G[1,1]*hv
                ok=(u>=0)&(u<=1)&(v>=0)&(v<=1)&(t>0)&(t<zb[ya:yb,xa:xb])
                kx=T.shape[1]/UV
                tx=np.clip((uv["uv"][0]+np.clip(u,0,.999)*uv["uv_size"][0])*kx,0,T.shape[1]-1).astype(int);ty=np.clip((uv["uv"][1]+np.clip(v,0,.999)*uv["uv_size"][1])*kx,0,T.shape[0]-1).astype(int)
                col=T[ty,tx].astype(float); col[...,:3]*=.55+.5*max(0,n@luz)
                sub=im[ya:yb,xa:xb]; sub[ok]=np.clip(col,0,255)[ok].astype(np.uint8); zz=zb[ya:yb,xa:xb]; zz[ok]=t[ok]
    return Image.fromarray(im).resize((W//S,H//S),Image.LANCZOS)
