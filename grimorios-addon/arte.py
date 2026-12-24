"""Texturas (dibujadas por codigo) y modelo 3D del libro."""
from PIL import Image, ImageDraw, ImageFilter
import math, random
K=8            # pixeles por unidad UV
UV=64
def mez(a,b,t): return tuple(int(a[i]*(1-t)+b[i]*t) for i in range(3))
def estrella(d,cx,cy,r,n,**k):
    q=.42 if n==5 else .3
    d.polygon([(cx+(r if i%2==0 else r*q)*math.sin(math.pi*i/n),cy-(r if i%2==0 else r*q)*math.cos(math.pi*i/n)) for i in range(2*n)],**k)

def simbolo(t,col,S=208):
    im=Image.new("RGBA",(S,S),(0,0,0,0)); d=ImageDraw.Draw(im); c=S/2; w=9
    C=col+(255,)
    P=lambda a,r:(c+r*math.cos(math.radians(a)),c+r*math.sin(math.radians(a)))
    circ=lambda x,y,r,**k:d.ellipse((x-r,y-r,x+r,y+r),**k)
    L=lambda *p,ww=w:d.line([(x*S,y*S) for x,y in p],fill=C,width=ww,joint="curve")
    F=lambda *p:d.polygon([(x*S,y*S) for x,y in p],fill=C)
    # circulo magico exterior con marcas
    circ(c,c,100,outline=C,width=5); circ(c,c,86,outline=C,width=3)
    for i in range(24):
        a=i*15; d.line([P(a,86),P(a,100 if i%3 else 92)],fill=C,width=3)
    if t=="orbe":
        circ(c,c,30,fill=C); circ(c,c,44,outline=C,width=6)
        for a in range(0,360,60): d.line([P(a,50),P(a+25,72)],fill=C,width=w)
    elif t=="anillo":
        circ(c,c,58,outline=C,width=12); circ(c,c,14,fill=C)
        for a in range(0,360,45): d.polygon([P(a-9,34),P(a+9,34),P(a,52)],fill=C)
    elif t=="rayo":
        F((.47,.14),(.53,.14),(.57,.72),(.5,.86),(.43,.72)); L((.3,.34),(.7,.34)); L((.35,.62),(.65,.62))
    elif t=="alas":
        for s in(1,-1):
            for j in range(4): L((.5+s*.04,.68),(.5+s*(.2+.05*j),.6-.1*j),(.5+s*(.36-.03*j),.42-.07*j+.06))
        L((.5,.3),(.5,.78))
    elif t=="corazon":
        F((.5,.78),(.2,.46),(.24,.3),(.38,.26),(.5,.38),(.62,.26),(.76,.3),(.8,.46))
    elif t=="burbuja":
        circ(c,c,60,outline=C,width=10); d.arc((c-42,c-42,c+42,c+42),190,260,fill=C,width=9); circ(c+16,c+18,12,fill=C)
    elif t=="ola":
        for j in range(3): L(*[(.18+.032*i,.36+.15*j+.06*math.sin(i*.63+j)) for i in range(21)],ww=13)
    elif t=="roca": F((.3,.72),(.22,.48),(.38,.26),(.64,.24),(.8,.46),(.7,.74))
    elif t=="muro":
        for r in range(4):
            for q in range(3):
                x=.22+.19*q+(.05 if r%2 else 0); y=.28+.12*r; F((x,y),(x+.16,y),(x+.16,y+.09),(x,y+.09))
    elif t=="grieta": L((.2,.4),(.36,.52),(.46,.36),(.56,.64),(.68,.46),(.8,.6),ww=14); L((.46,.36),(.42,.2)); L((.56,.64),(.52,.82))
    elif t=="escudo":
        F((.5,.18),(.76,.28),(.72,.6),(.5,.84),(.28,.6),(.24,.28))
        d.line([(c,S*.27),(c,S*.72)],fill=(0,0,0,0),width=10)
    elif t=="hoja": F((.18,.7),(.46,.28),(.84,.22),(.58,.44)); F((.3,.82),(.56,.56),(.8,.5),(.62,.66))
    elif t=="flecha":
        for j in range(3): x=.2+.19*j; L((x,.3),(x+.2,.5),(x,.7),ww=14)
    elif t=="vortice":
        for s in range(3): d.line([P(s*120+i*9,8+i*2.4) for i in range(27)],fill=C,width=10,joint="curve")
    elif t=="trueno": F((.58,.14),(.3,.54),(.47,.54),(.4,.86),(.72,.42),(.54,.42))
    elif t=="cadena":
        L((.2,.3),(.42,.44),(.36,.56),(.6,.52),(.54,.68),(.8,.74),ww=12)
        for x,y in((.2,.3),(.6,.52),(.8,.74)): circ(x*S,y*S,14,fill=C)
    elif t=="lluvia":
        for x,y in((.3,.2),(.5,.16),(.7,.2),(.4,.48),(.6,.48)): F((x-.035,y),(x+.035,y),(x,y+.3))
    elif t=="sol":
        circ(c,c,26,fill=C)
        for a in range(0,360,30): d.polygon([P(a-7,36),P(a+7,36),P(a,72)],fill=C)
    elif t=="cruz": L((.27,.27),(.73,.73),ww=20); L((.73,.27),(.27,.73),ww=20)
    elif t=="ojo":
        F((.16,.5),(.34,.33),(.5,.28),(.66,.33),(.84,.5),(.66,.67),(.5,.72),(.34,.67)); circ(c,c,24,fill=(0,0,0,0)); circ(c,c,10,fill=C)
    elif t=="peso":
        F((.36,.2),(.64,.2),(.64,.48),(.8,.48),(.5,.72),(.2,.48),(.36,.48)); L((.22,.8),(.78,.8),ww=12)
    elif t=="negro":
        circ(c,c,34,fill=C); d.ellipse((c-76,c-20,c+76,c+20),outline=C,width=8); circ(c,c,24,fill=(0,0,0,0))
    elif t=="garras":
        for j in range(4): x=.26+.15*j; F((x,.22),(x+.07,.3),(x-.02,.82))
    elif t=="pua":
        for x,h in((.28,.4),(.42,.2),(.58,.26),(.72,.44)): F((x-.07,.78),(x+.07,.78),(x,h))
    elif t=="jaula":
        d.arc((c-58,c-66,c+58,c+50),180,360,fill=C,width=9); L((.2,.76),(.8,.76))
        for j in range(5): x=.24+.13*j; L((x,.42 if j in(0,4) else .27),(x,.76),ww=8)
    return im

def pagina(col,rng):
    w,h=9*K,12*K; im=Image.new("RGB",(w*4,h*4)); p=im.load()
    for y in range(h*4):
        for x in range(w*4):
            e=min(x,y,w*4-1-x,h*4-1-y)/(w*4); t=max(0,.12-e)*2.6+rng.random()*.05
            p[x,y]=mez((240,226,190),(140,98,52),min(1,t))
    ImageDraw.Draw(im).rectangle((14,14,w*4-15,h*4-15),outline=mez(col,(90,60,30),.6),width=4)
    return im

def textura(g):
    gid,_,n,col,cuero,metal,sims=g; rng=random.Random(gid)
    A=Image.new("RGBA",(UV*K,UV*K),(0,0,0,255)); tinta=mez(col,(45,25,20),.45)
    for i,s in enumerate(sims):
        im=pagina(col,rng); sm=simbolo(s,tinta)
        halo=Image.new("RGBA",sm.size,col+(0,)); halo.putalpha(sm.getchannel("A").filter(ImageFilter.GaussianBlur(9)).point(lambda v:int(v*.6)))
        im.paste(halo,(40,70),halo); im.paste(sm,(40,70),sm)
        d=ImageDraw.Draw(im)
        for j in range(4): estrella(d,96+32*j,330,13 if j==i else 7,n,fill=tinta if j==i else mez(tinta,(230,215,180),.5))
        A.paste(im.resize((72,96),Image.LANCZOS),(i*72,0))
        im=pagina(col,rng); d=ImageDraw.Draw(im)
        estrella(d,144,58,30,n,fill=tinta); d.line((40,100,248,100),fill=tinta,width=5)
        for r in range(9):           # escritura inventada
            x=36
            while x<240:
                a=rng.randint(10,26); y=126+r*25
                d.line([(x+q*a/4,y+rng.randint(-6,6)) for q in range(5)],fill=mez(tinta,(70,50,40),.4),width=4); x+=a+9
        A.paste(im.resize((72,96),Image.LANCZOS),(i*72,96))
    d=ImageDraw.Draw(A)
    def panel(u,v,w,h,base,amp=14,borde=True):
        for y in range(int(v*K),int((v+h)*K)):
            for x in range(int(u*K),int((u+w)*K)):
                r=rng.randint(-amp,amp); e=min(x-u*K,y-v*K,(u+w)*K-1-x,(v+h)*K-1-y)
                q=.72 if borde and e<3 else 1
                A.putpixel((x,y),tuple(max(0,min(255,int((c+r)*q))) for c in base)+(255,))
    panel(0,25,10,13,cuero); panel(10,25,10,13,mez(cuero,(0,0,0),.3))
    cx,cy=5*K,31.5*K
    d.ellipse((cx-31,cy-31,cx+31,cy+31),outline=metal,width=2); d.ellipse((cx-26,cy-26,cx+26,cy+26),outline=mez(metal,cuero,.4),width=1)
    for s in(-1,1): d.line((cx-22,cy+s*40,cx+22,cy+s*40),fill=metal,width=2)
    if n==5:                        # grietas en los libros prohibidos
        for _ in range(6):
            x,y=rng.randint(6,74),rng.randint(206,296)
            for _ in range(5):
                a,b=max(3,min(76,x+rng.randint(-9,9))),max(203,min(300,y+rng.randint(-9,9))); d.line((x,y,a,b),fill=mez(col,cuero,.35),width=1); x,y=a,b
    panel(24,25,4,4,metal,20); panel(28,25,4,4,col,18)
    for x in range(32*K,36*K):
        c=(228,212,172) if x%3 else (176,152,108); d.line((x,25*K,x,29*K-1),fill=c)
    panel(36,25,4,4,col,10,False); panel(40,25,4,13,mez(cuero,(0,0,0),.15))
    return A

METAL,GEMA,CANTO,CINTA=(24,25),(28,25),(32,25),(36,25)
CARAS=("north","south","east","west","up","down")
def cubo(o,s,sw,rot=None,piv=None,**esp):
    f={c:{"uv":list(sw),"uv_size":[4,4]} for c in CARAS}
    for c,(u,v,w,h) in esp.items(): f[c]={"uv":[u,v],"uv_size":[w,h]}
    r={"origin":[round(x,3) for x in o],"size":s,"uv":f}
    if rot: r["rotation"]=rot; r["pivot"]=piv
    return r
PZ=-1.25   # plano de giro (centro del libro cerrado)
def geometria(n):
    def tapa(s):     # s=1 derecha, -1 izquierda
        x=0 if s>0 else -9.6; cx=x+4.8; c=[]
        c.append(cubo([x,-6.5,0],[9.6,13,.6],METAL,south=(0,25,10,13),north=(10,25,10,13),east=(40,25,1,13),west=(40,25,1,13),up=(40,25,4,1),down=(40,25,4,1)))
        c.append(cubo([0 if s>0 else -9,-6,-1],[9,12,1],CANTO,north=(0,12,9,12) if s<0 else (27,12,9,12)))
        for ex in(0,1):
            for ey in(0,1):   # cantoneras en relieve
                c.append(cubo([x-.1+ex*7.6,-6.6+ey*11,-.05],[2.2,2.2,.95],METAL))
        for y in(-6.35,6.05): c.append(cubo([x+2.1,y,.5],[5.4,.3,.3],METAL))
        for X in(x+.15,x+9.15): c.append(cubo([X,-4.4,.5],[.3,8.8,.3],METAL))
        for i in range(n):    # estrella en relieve: n puntas en dos niveles
            a=360/n*i
            c.append(cubo([cx-.55,0,.5],[1.1,2.2,.55],METAL,[0,0,a],[cx,0,.8]))
            c.append(cubo([cx-.3,1.9,.5],[.6,1.5,.4],METAL,[0,0,a],[cx,0,.8]))
            c.append(cubo([cx-.18,.6,.95],[.36,1.9,.25],GEMA,[0,0,a],[cx,0,.8]))
        c.append(cubo([cx-.7,-.7,.6],[1.4,1.4,.9],GEMA,[0,0,45],[cx,0,.8]))
        return c
    B=[{"name":"base","pivot":[0,0,0]},{"name":"libro","parent":"base","pivot":[0,0,PZ]}]
    lomo=[cubo([-1.9,-6.5,.6],[3.8,13,.5],METAL,south=(40,25,4,13),north=(40,25,4,13))]
    for y in(-5,-1.8,1.2,4.4): lomo.append(cubo([-2,y,.9],[4,.6,.45],METAL))
    lomo.append(cubo([-.35,-9,-.2],[.7,3,.12],CINTA))
    B.append({"name":"lomo","parent":"libro","pivot":[0,0,PZ],"cubes":lomo})
    B.append({"name":"izquierda","parent":"libro","pivot":[0,0,PZ],"cubes":tapa(-1)})
    B.append({"name":"derecha","parent":"libro","pivot":[0,0,PZ],"cubes":tapa(1)})
    for i in(1,2,3):          # hojas sueltas, dobladas en dos tramos
        z=PZ+(i-2)*.09-.01
        fr=(9*(i-1),12); at=(9*i,0)
        mk=lambda x,uf,ub:cubo([x,-5.9,z],[4.45,11.8,.02],CANTO,north=(fr[0]+uf,fr[1],4.5,12),south=(at[0]+ub,at[1],4.5,12))
        B.append({"name":f"hoja{i}","parent":"derecha","pivot":[0,0,PZ],"cubes":[mk(0,0,4.5)]})
        B.append({"name":f"punta{i}","parent":f"hoja{i}","pivot":[4.45,0,z],"cubes":[mk(4.45,4.5,0)]})
    B.append({"name":"orbita","parent":"base","pivot":[0,0,0],"cubes":[cubo([12*math.cos(a)-.35,12*math.sin(a)*.8-.35,1],[.7,.7,.7],GEMA,[45,0,45],[12*math.cos(a),12*math.sin(a)*.8,1.35]) for a in [math.radians(20+k*360/n) for k in range(n)]]})
    # las paginas fijas: izquierda muestra la pag. 1, derecha la 4
    for b in B:
        if b["name"]=="izquierda": b["cubes"][1]["uv"]["north"]={"uv":[0,0],"uv_size":[9,12]}
    return {"description":{"identifier":f"geometry.grim.libro{n}","texture_width":UV,"texture_height":UV,"visible_bounds_width":4,"visible_bounds_height":4,"visible_bounds_offset":[0,0,0]},"bones":B}
