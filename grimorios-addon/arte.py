"""Texturas (dibujadas por codigo) y modelo 3D del libro."""
from PIL import Image, ImageDraw, ImageFilter
import math, random
K=8            # pixeles por unidad UV
UV=64
UVH=64   # alto de la textura en unidades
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
    panel(44,25,4,4,mez(metal,(0,0,0),.45),16); panel(48,25,4,4,mez(col,(255,255,255),.55),8,False)
    # alfa bajo = brilla en la oscuridad (material emisivo)
    def brillo(u,v,w,h,a): A.paste(Image.merge("RGBA",(*A.crop((int(u*K),int(v*K),int((u+w)*K),int((v+h)*K))).convert("RGB").split(),Image.new("L",(int(w*K),int(h*K)),a))),(int(u*K),int(v*K)))
    brillo(0,0,36,24,120); brillo(0,25,20,13,215); brillo(24,25,4,4,190); brillo(28,25,4,4,40); brillo(32,25,4,4,170); brillo(36,25,4,4,90); brillo(48,25,4,4,20)
    for i,sm in enumerate(sims):
        gl=simbolo(sm,mez(col,(255,255,255),.25)).resize((96,96),Image.LANCZOS); px=gl.load()
        for y in range(96):
            for x in range(96):
                c=px[x,y]; px[x,y]=(c[0],c[1],c[2],40) if c[3]>110 else (0,0,0,0)
        A.paste(gl,(i*96,40*K))
    return A

METAL,GEMA,CANTO,CINTA,OSCURO,LUZ=(24,25),(28,25),(32,25),(36,25),(44,25),(48,25)
CARAS=("north","south","east","west","up","down")
def cubo(o,s,sw,rot=None,piv=None,**esp):
    f={c:{"uv":list(sw),"uv_size":[4,4]} for c in CARAS}
    for c,(u,v,w,h) in esp.items(): f[c]={"uv":[u,v],"uv_size":[w,h]}
    r={"origin":[round(x,3) for x in o],"size":[round(x,3) for x in s],"uv":f}
    if rot: r["rotation"]=[round(x,2) for x in rot]; r["pivot"]=[round(x,3) for x in piv]
    return r
PZ=-1.25   # plano de giro (centro del libro cerrado)

def adornos(k):
    """Piezas propias de cada elemento: (x desde el lomo, y, z, ancho, alto, fondo, giro, color)."""
    r=[]; a=lambda *p:r.append(p)
    if k=="fuego":
        for x,h in((1.6,1.2),(3.2,2.4),(4.8,3.4),(6.4,2.2),(8,3)):
            a(x,6.4+h/2,.3,1.1,h,.7,-8,METAL); a(x+.25,6.4+h,.3,.7,h*.8,.5,14,GEMA); a(x+.05,6.4+h*1.45,.3,.35,h*.5,.35,-12,LUZ)
        for y in(-4,0,4): a(9.9,y,.3,1.2,1.6,.6,35,GEMA)
    elif k=="agua":
        for i in range(5):
            x=1.2+i*1.9; a(x,6.9,.3,1.7,.6,.8,18,METAL); a(x+.5,7.5,.3,1.1,.5,.6,55,GEMA); a(x+1,7.4,.3,.5,.5,.4,45,LUZ)
        for i in range(5): a(9.8+.35*(i%2),-4.8+i*2.4,.3,.6,2.1,.6,14 if i%2 else -14,GEMA)
    elif k=="tierra":
        for x,y,h,g in((8.8,6.6,3.4,-25),(7.6,6.9,2.2,-8),(9.8,5.2,2.4,-55),(9.4,-6.4,2.6,-140),(1.6,6.8,1.8,12)):
            a(x,y,.3,1.5,h,1.3,g,OSCURO); a(x,y,.3,.9,h+.9,.8,g,METAL); a(x,y,.3,.45,h+1.5,.45,g+4,GEMA)
        for i in range(4): a(2.4+i*1.5,-6.9,.3,1.2,.7+.3*(i%2),1,0,OSCURO)
    elif k=="viento":
        for i in range(6): a(10.2+.35*i-(i*i*.06),-3.4+i*1.9,.3,3.4,.8,.35,28+i*7,METAL); a(10.6+.35*i-(i*i*.06),-3+i*1.9,.3,2.6,.35,.55,28+i*7,GEMA)
        for i in range(3): a(3+i*2,6.9+.2*i,.3,2.2,.5,.4,20,GEMA)
    elif k=="tormenta":
        for y0 in(-4.5,1.6):
            for i,(dx,dy,g) in enumerate(((0,3.2,35),(.6,2.1,-55),(1.1,.9,35))): a(9.9+dx,y0+dy,.3,.7,2.5 if g>0 else 1.4,.6,g,GEMA if i%2==0 else LUZ)
        for i in range(4): a(1.8+i*2,7+(i%2)*.8,.3,.55,2.4,.5,40 if i%2 else -40,METAL); a(1.8+i*2,7+(i%2)*.8,.55,.25,2.2,.3,40 if i%2 else -40,LUZ)
    elif k=="luz":
        for i in range(7):
            g=-35+i*24; q=math.radians(g); L=2.2+(i%2)*1.4
            a(8.6+math.sin(q)*(1.6+L/2),5.6+math.cos(q)*(1.6+L/2),.3,.6,L,.5,g,METAL if i%2 else GEMA)
        a(8.6,5.6,.3,2.2,2.2,.9,0,METAL); a(8.6,5.6,.3,2.2,2.2,.9,45,METAL); a(8.6,5.6,.3,1.2,1.2,1.3,22,LUZ)
        for i in range(3): a(2.2+i*1.7,6.8,.3,.9,.9,.6,45,GEMA)
    elif k=="antimagia":
        for x,y,h,g in((9.9,4.6,3.2,-70),(10.2,2,2.2,-95),(10,-1,2.8,-80),(9.8,-4.4,3.4,-115),(7.4,7.2,2.6,-15),(5,7,1.8,10),(2.4,7.2,2.4,-6)):
            a(x,y,.3,1.2,h,.6,g,OSCURO); a(x,y,.55,.3,h*1.1,.35,g+5,LUZ)
        for i in range(7): a(1.8+i*1.2,-3.4+i*1.1,.95,1.1,.55 if i%2 else .9,.5,42,METAL)
    elif k=="gravedad":
        for i in range(9):
            q=math.radians(-60+i*17); a(5.2+6.6*math.cos(q),7.4*math.sin(q),.3,.7,2.1,.5,60-i*17,METAL if i%2 else OSCURO)
        for x,y,w in((11.8,5.4,1.1),(12.4,2.6,.7),(12.2,-3.2,.9),(7,8.6,.8),(3.2,7.8,.6)): a(x,y,.3,w,w,w,30,GEMA); a(x,y,.3,w*.5,w*.5,w*1.3,30,LUZ)
    elif k=="sangre":
        for i in range(5): y=-4.6+i*2.4; a(10,y,.3,1.8,.9,.7,32,OSCURO); a(10.9,y+.8,.3,1.4,.55,.5,62,GEMA); a(11.2,y+1.6,.3,.8,.3,.3,88,LUZ)
        for x,h in((1.8,1.6),(3.2,2.6),(4.6,1.4),(6,3),(7.4,2)): a(x,-6.6-h/2,.3,.6,h,.5,0,GEMA); a(x,-6.6-h,.3,.9,.9,.7,45,GEMA)
        for i in range(4): a(2+i*2,7,.3,.8,2,.6,-18+i*12,METAL)
    elif k=="hueso":
        for i in range(5):
            y=-4.8+i*2.4; a(9.9,y,.1,1.4,.8,1,0,METAL); a(10.6,y+.1,-.7,.8,.7,1.6,0,METAL); a(10.1,y+.2,-1.7,1.2,.55,.7,0,METAL); a(9.3,y+.2,-1.95,.7,.35,.4,0,LUZ)
        for i in range(4): a(1.6+i*2.1,7,.3,1.5,.9,1,0,METAL); a(1.6+i*2.1,7.8,.3,.6,1.3,.6,0,METAL); a(1.6+i*2.1,8.5,.3,.3,.7,.3,0,GEMA)
    return r

def geometria(g):
    n,k=g[2],g[0]
    def tapa(s):     # s=1 derecha, -1 izquierda
        x=0 if s>0 else -9.6; cx=x+4.8; c=[]
        c.append(cubo([x,-6.5,0],[9.6,13,.6],METAL,south=(0,25,10,13),north=(10,25,10,13),east=(40,25,1,13),west=(40,25,1,13),up=(40,25,4,1),down=(40,25,4,1)))
        c.append(cubo([0 if s>0 else -9,-6,-1],[9,12,1],CANTO,north=(0,0,9,12) if s<0 else (27,12,9,12)))
        for w,h,z in((9.18,12.16,-.72),(9.1,12.1,-.4)): c.append(cubo([0 if s>0 else -w,-h/2,z],[w,h,.2],CANTO))
        for ex in(0,1):
            for ey in(0,1):   # cantoneras en tres niveles
                px,py=x+1+ex*7.6,-5.5+ey*11
                c.append(cubo([px-1.1,py-1.1,-.05],[2.2,2.2,.9],METAL)); c.append(cubo([px-.7,py-.7,.8],[1.4,1.4,.25],OSCURO)); c.append(cubo([px-.35,py-.35,.95],[.7,.7,.3],GEMA,[0,0,45],[px,py,1]))
        for y in(-6.35,6.05): c.append(cubo([x+2.1,y,.5],[5.4,.3,.35],METAL))
        for X in(x+.15,x+9.15): c.append(cubo([X,-4.4,.5],[.3,8.8,.35],METAL))
        for i in range(12):   # aro en relieve alrededor de la estrella
            q=math.radians(i*30); ax,ay=cx+3.75*math.cos(q),3.75*math.sin(q)
            c.append(cubo([ax-.16,ay-1,.5],[.32,2,.3],METAL if i%2 else OSCURO,[0,0,-i*30],[ax,ay,.6]))
        for yy in(-5.1,5.1):  # filigrana
            for d in(-1.4,0,1.4): c.append(cubo([cx+d-.3,yy-.3,.5],[.6,.6,.3],GEMA if d==0 else METAL,[0,0,45],[cx+d,yy,.6]))
        for i in range(n):    # estrella: n puntas en tres niveles
            a=360/n*i
            c.append(cubo([cx-.75,0,.5],[1.5,1.7,.4],OSCURO,[0,0,a],[cx,0,.8]))
            c.append(cubo([cx-.5,.3,.5],[1,2.1,.65],METAL,[0,0,a],[cx,0,.8]))
            c.append(cubo([cx-.27,2.2,.5],[.54,1.2,.5],METAL,[0,0,a],[cx,0,.8]))
            c.append(cubo([cx-.17,.6,1.05],[.34,2.2,.22],GEMA,[0,0,a],[cx,0,.8]))
        c.append(cubo([cx-.75,-.75,.6],[1.5,1.5,.85],METAL,[0,0,45],[cx,0,.8])); c.append(cubo([cx-.5,-.5,.8],[1,1,1],GEMA,[0,0,45],[cx,0,.8])); c.append(cubo([cx-.25,-.25,1],[.5,.5,1],LUZ))
        for X,Y,Z,w,h,f,gi,sw in adornos(k):
            X,gi=X*s,gi*s; c.append(cubo([X-w/2,Y-h/2,Z-f/2],[w,h,f],sw,[0,0,gi],[X,Y,Z]))
        return c
    B=[{"name":"base","pivot":[0,0,0]},{"name":"libro","parent":"base","pivot":[0,0,PZ]}]
    lomo=[cubo([-1.9,-6.5,.6],[3.8,13,.5],METAL,south=(40,25,4,13),north=(40,25,4,13))]
    for y in(-5,-1.8,1.2,4.4): lomo.append(cubo([-2,y,.9],[4,.6,.45],METAL)); lomo.append(cubo([-1.2,y+.12,1.2],[2.4,.36,.35],OSCURO)); lomo.append(cubo([-.25,y+.05,1.35],[.5,.5,.35],GEMA))
    for y in(-6.8,6.4): lomo.append(cubo([-2.05,y,.45],[4.1,.45,.85],METAL))
    lomo+= [cubo([-.35,-8.6,-.2],[.7,2.8,.12],CINTA),cubo([-.55,-9.4,-.24],[1.1,.9,.2],METAL,[0,0,45],[0,-8.95,-.14]),cubo([-.25,-10.6,-.2],[.5,1.4,.12],GEMA)]
    B.append({"name":"lomo","parent":"libro","pivot":[0,0,PZ],"cubes":lomo})
    B.append({"name":"izquierda","parent":"libro","pivot":[0,0,PZ],"cubes":tapa(-1)})
    B.append({"name":"derecha","parent":"libro","pivot":[0,0,PZ],"cubes":tapa(1)})
    for i in(1,2,3):          # hojas sueltas, dobladas en tres tramos
        z=PZ+(i-2)*.09-.01; padre="derecha"
        for j,nom in enumerate(("hoja","medio","punta")):
            q=cubo([3*j,-5.9,z],[3,11.8,.02],CANTO,north=(9*(i-1)+3*j,12,3,12),south=(9*i+6-3*j,0,3,12))
            B.append({"name":f"{nom}{i}","parent":padre,"pivot":[3*j,0,PZ if j==0 else z],"cubes":[q]}); padre=f"{nom}{i}"
    for i in range(4):        # simbolo del hechizo flotando sobre la pagina
        p=cubo([-7.6,-3,PZ-2],[6,6,.02],METAL); p["uv"]={"north":{"uv":[12*i,40],"uv_size":[12,12]},"south":{"uv":[12*i+12,40],"uv_size":[-12,12]}}
        B.append({"name":f"glifo{i+1}","parent":"libro","pivot":[-4.6,0,PZ-2],"cubes":[p]})
    orb=[]
    for q in range(n*2):
        a=math.radians(20+q*180/n); X,Y=13.5*math.cos(a),10.5*math.sin(a); w=.9 if q%2 else .55
        orb.append(cubo([X-w/2,Y-w,.6],[w,w*2,w],GEMA,[0,0,70-q*180/n],[X,Y,1])); orb.append(cubo([X-w*.25,Y-w*1.4,.8],[w*.5,w*2.8,w*.5],LUZ,[0,0,70-q*180/n],[X,Y,1]))
    B.append({"name":"orbita","parent":"base","pivot":[0,0,0],"cubes":orb})
    return {"description":{"identifier":f"geometry.grim.libro_{k}","texture_width":UV,"texture_height":UVH,"visible_bounds_width":6,"visible_bounds_height":6,"visible_bounds_offset":[0,0,0]},"bones":B}
