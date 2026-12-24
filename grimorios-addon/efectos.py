"""Modelos 3D animados de los hechizos. 16 unidades = 1 bloque. El frente mira a -Z.
Cada funcion devuelve huesos + animacion; el tiempo es q.life_time (segundos desde que aparece)."""
from PIL import Image, ImageDraw
import math, random
from arte import mez, estrella, simbolo
T="q.life_time"
PAL={ # acento, material
"fuego":((255,220,90),(74,42,34)),"agua":((175,238,255),(28,88,190)),"tierra":((245,200,100),(122,92,64)),"viento":((228,255,242),(58,158,118)),
"tormenta":((150,130,255),(72,74,104)),"luz":((255,205,90),(250,240,215)),"antimagia":((120,130,165),(24,24,28)),"gravedad":((255,140,250),(42,24,70)),
"sangre":((255,125,135),(96,10,22)),"hueso":((165,225,190),(234,224,198))}
N,C,O,A,M,K,B,G=range(8)     # nucleo, color, oscuro, acento, material, negro, blanco, vetas
IMG=dict(circ=(0,8,24,24),onda=(24,8,24,24),tajo=(0,32,24,24),llama=(24,32,12,24),grieta=(36,32,24,24))
def textura_fx(g):
    k,_,n,col,*_r=g; ac,mat=PAL[k]; P=8; rng=random.Random("fx"+k); im=Image.new("RGBA",(512,512),(0,0,0,0)); px=im.load()
    tono=[(mez(col,(255,255,255),.72),15),(col,45),(mez(col,(0,0,0),.5),110),(ac,35),(mat,255),((8,6,12),255),((255,255,255),10),(col,60)]
    for i,(c,a) in enumerate(tono):
        for y in range(64):
            for x in range(64):
                bx,by=x//8,y//8; r=random.Random(f"{k}{i}{bx}{by}").uniform(-.16,.16)+rng.uniform(-.04,.04)
                e=min(x,y,63-x,63-y); f=1+r+(-.22 if e<4 and i in(M,O,C) else 0)+(.25*math.sin((x+y)*.3) if i==G else 0)
                px[i*64+x,y]=tuple(max(1,min(255,int(v*f))) for v in c)+(a,)
    def pega(nom,dib,a=40):
        u,v,w,h=[q*P for q in IMG[nom]]; t=Image.new("RGBA",(w*2,h*2),(0,0,0,0)); dib(ImageDraw.Draw(t),w*2,h*2); t=t.resize((w,h),Image.LANCZOS); q=t.load()
        for y in range(h):
            for x in range(w): px[u+x,v+y]=q[x,y][:3]+(a,) if q[x,y][3]>120 and sum(q[x,y][:3]) else (0,0,0,0)
    cl=mez(col,(255,255,255),.3)+(255,); ac2=ac+(255,)
    def circ(d,w,h):
        c=w/2; o=lambda r,ww,f=cl:d.ellipse((c-r,c-r,c+r,c+r),outline=f,width=ww)
        o(188,9); o(168,4,ac2); o(128,6); o(60,5,ac2)
        for i in range(24):
            q=i*math.pi/12; x,y=c+148*math.cos(q),c+148*math.sin(q)
            if i%2: d.regular_polygon((x,y,11),4,rotation=-i*15,fill=ac2)
            else: d.line((c+138*math.cos(q),c+138*math.sin(q),c+160*math.cos(q+.09),c+160*math.sin(q+.09)),fill=cl,width=6); d.line((c+158*math.cos(q),c+158*math.sin(q),c+140*math.cos(q+.12),c+140*math.sin(q+.12)),fill=cl,width=5)
        for s in(0,math.pi/n):
            p=[(c+126*math.sin(s+j*2*math.pi/n),c-126*math.cos(s+j*2*math.pi/n)) for j in range(n)]; d.line(p+[p[0]],fill=cl if s else ac2,width=6)
        estrella(d,c,c,52,n,fill=cl)
    def onda(d,w,h):
        c=w/2
        for i in range(72):
            q=i*math.pi/36; r1=150+rng.randint(-14,10); r2=184+rng.randint(-10,6); d.line((c+r1*math.cos(q),c+r1*math.sin(q),c+r2*math.cos(q),c+r2*math.sin(q)),fill=cl if i%3 else ac2,width=13)
        d.ellipse((c-176,c-176,c+176,c+176),outline=(255,255,255,255),width=5)
    def tajo(d,w,h):
        for j,(f,ex) in enumerate(((mez(col,(0,0,0),.35)+(255,),0),(cl,16),((255,255,255,255),34))):
            p=[]; 
            for i in range(41): q=math.radians(-80+i*4); p.append((w*.42+w*.52*math.cos(q)-ex*.3,h/2+h*.47*math.sin(q)*(1-ex/200)))
            for i in range(40,-1,-1): q=math.radians(-80+i*4); p.append((w*.42+w*(.22+ex/300+(.02*(i%3) if k in("antimagia","sangre") else 0))*math.cos(q),h/2+h*.47*math.sin(q)*(1-ex/200)))
            d.polygon(p,fill=f)
    def llama(d,w,h):
        for s,f in((1,mez(col,(0,0,0),.25)+(255,)),(.74,cl),(.42,ac2)):
            p=[(w/2+w*.46*s*x,h-(h*.98*y*s)) for x,y in((-1,.0),(-.9,.25),(-1,.45),(-.55,.42),(-.5,.7),(-.1,.62),(.1,1),(.35,.66),(.6,.74),(.65,.4),(1,.45),(.85,.2),(1,0))]; d.polygon(p,fill=f)
    def grieta(d,w,h):
        for i in range(9):
            q=i*math.pi*2/9+rng.uniform(-.2,.2); x=y=w/2; W=15
            for j in range(6):
                q+=rng.uniform(-.5,.5); a,b=x+31*math.cos(q),y+31*math.sin(q); d.line((x,y,a,b),fill=cl if W>5 else ac2,width=int(W)); x,y=a,b; W=max(3,W-2.3)
    for nom,f in(("circ",circ),("onda",onda),("tajo",tajo),("llama",llama),("grieta",grieta)): pega(nom,f)
    return im

fr=lambda x:f"({x})" if isinstance(x,str) else str(float(x))
def E(a,b): return f"math.hermite_blend(math.clamp(({T} - {a}) / {round(b-a,3)}, 0.0, 1.0))"     # sube de 0 a 1 entre a y b
def fase(f,d=0): return f"math.mod({T} * {f} + {round(d,3)}, 1.0)"                                   # ciclo 0..1
def onda(v,d=0): return f"math.sin({T} * {v} + {round(d,1)})"
class Fx:
    def __init__(s): s.h=[{"name":"raiz","pivot":[0,0,0],"cubes":[]}]; s.i={"raiz":s.h[0]}; s.an={"raiz":{"rotation":["q.property('grim:inclina')","q.property('grim:giro')",0]}}; s.rng=random.Random(7)
    def b(s,n,p="raiz",piv=(0,0,0),r=None,rot=None,pos=None,esc=None):
        h={"name":n,"parent":p,"pivot":[round(x,3) for x in piv],"cubes":[]}
        if r: h["rotation"]=[round(x,2) for x in r]
        s.h.append(h); s.i[n]=h; a={}
        if rot: a["rotation"]=list(rot)
        if pos: a["position"]=list(pos)
        if esc is not None: a["scale"]=list(esc) if isinstance(esc,(list,tuple)) else esc
        if a: s.an[n]=a
        return n
    def c(s,b,p,t,sw,r=None):
        q={"origin":[round(p[i]-t[i]/2,3) for i in range(3)],"size":[round(x,3) for x in t],"uv":{f:{"uv":[sw*8+1,1],"uv_size":[6,6]} for f in("north","south","east","west","up","down")}}
        if r: q["rotation"]=[round(x,2) for x in r]; q["pivot"]=[round(x,3) for x in p]
        s.i[b]["cubes"].append(q)
    def pl(s,b,p,w,h,img,eje="y",r=None):
        u,v,a,c=IMG[img]; F={"y":("up","down"),"z":("north","south"),"x":("east","west")}[eje]; t={"y":(w,.02,h),"z":(w,h,.02),"x":(.02,h,w)}[eje]
        q={"origin":[round(p[i]-t[i]/2,3) for i in range(3)],"size":list(t),"uv":{F[0]:{"uv":[u,v],"uv_size":[a,c]},F[1]:{"uv":[u+a,v],"uv_size":[-a,c]}}}
        if r: q["rotation"]=list(r); q["pivot"]=list(p)
        s.i[b]["cubes"].append(q)
    def bola(s,b,p,r,sw,sw2=None):
        n=7 if r>4 else 5          # esfera por capas
        for i in range(n):
            y=-1+(2*i+1)/n; q=math.sqrt(1-y*y*.92)*r; k=sw2 if sw2 is not None and i%2 else sw
            for g in(0,45): s.c(b,(p[0],p[1]+y*r,p[2]),(q*1.72,2*r/n*1.04,q*1.72),k,(0,g,0))
    def pua(s,b,p,L,w,sw,punta=None,eje=1,sg=1,nt=4):
        for j in range(nt):       # pua escalonada
            l=L/nt; f=1-j/nt*.86; q=list(p); q[eje]+=sg*(l*j+l/2); t=[w*f]*3; t[eje]=l*1.04; s.c(b,q,t,punta if punta is not None and j==nt-1 else sw,[0,0,0] if j%2==0 else ([0,45,0] if eje==1 else [0,0,45]))
    def aro(s,b,R,n,t,sw,eje="y",z=0,alt=None):
        for i in range(n):
            q=2*math.pi*i/n; g=math.degrees(q); w=sw if alt is None or i%2 else alt
            if eje=="y": s.c(b,(R*math.cos(q),z,R*math.sin(q)),(t[0],t[1],t[2]),w,(0,-g,0))
            else: s.c(b,(R*math.cos(q),R*math.sin(q),z),(t[0],t[2],t[1]),w,(0,0,-g))
F={}
def fx(k):
    def d(f): F[k]=f; return f
    return d
def suelo(x,R,vel=40,ini=0,img="circ",y=.4,n="sello"):
    x.b(n,rot=(0,f"{T} * {vel}",0),esc=E(ini,ini+.35)); x.pl(n,(0,y,0),R*2,R*2,img)
def choque(x,R,ini=0,dur=.6,y=1,n="choque"):
    x.b(n,esc=[f"{E(ini,ini+dur)} * {fr(R/12)}","1.0",f"{E(ini,ini+dur)} * {fr(R/12)}"]); x.pl(n,(0,y,0),24,24,"onda")
def rayo_z(x,anchos,anillos,sw,extra=None):
    """Haz: se estira hacia -Z segun grim:largo (en bloques), con anillos que avanzan."""
    L="q.property('grim:largo')"
    x.b("haz",rot=(0,0,f"{T} * 500.0"),esc=[f"1.0 + {onda(1400)} * 0.12",f"1.0 + {onda(1400,90)} * 0.12",f"{L} * {E(0,.12)}"])
    for w,s in anchos: x.c("haz",(0,0,-8),(w,w,16),s); x.c("haz",(0,0,-8),(w*.95,w*.95,15.6),s,(0,0,45))
    for i in range(anillos):
        f=fase(2.2,i/anillos); x.b(f"an{i}",pos=(0,0,f"-16.0 * {L} * {f}"),rot=(0,0,f"{T} * {300 if i%2 else -300}"),esc=f"0.5 + {f}"); x.aro(f"an{i}",5,8,(1,3.2,1),sw,"z",0,N)
    x.b("boca",rot=(0,0,f"{T} * -200.0"),esc=f"{E(0,.15)} * (1.0 + {onda(900)} * 0.08)"); x.pl("boca",(0,0,-2),26,26,"circ","z"); x.bola("boca",(0,0,0),3.4,N)
def alas(x,plumas,sw,sw2,punta,img=False):
    for s,n in((1,"der"),(-1,"izq")):
        x.b(n,piv=(s*2,20,4),rot=(0,f"{s} * (-18.0 + {onda(420)} * 26.0)",f"{s} * (8.0 + {onda(420,60)} * 12.0)"),esc=E(0,.3)); pa=n
        x.c(n,(s*5,22,4.4),(8,2.4,1.8),sw,(0,0,s*28)); x.c(n,(s*11,25,4.8),(7,1.8,1.4),sw,(0,0,s*14))
        for i in range(plumas):
            f=i/(plumas-1); L=19-abs(f-.55)*14; ax=s*(3+f*13); ay=22+f*5
            m=x.b(f"{n}{i}",n,(ax,ay,5),(0,0,s*(-172+f*110)),rot=(0,0,f"{s} * {onda(420,-30-i*14)} * {round(3+f*6,1)}"))
            x.c(m,(ax,ay+L*.3,5+i*.12),(3,L*.6,.6),sw if i%2 else sw2); x.c(m,(ax,ay+L*.7,5+i*.12),(2.1,L*.4,.5),sw2); x.c(m,(ax,ay+L*.98,5+i*.12),(1.1,L*.3,.4),punta); x.c(m,(ax,ay+L*.5,4.6+i*.12),(.5,L*.9,.5),punta)
def lluvia_modelo(x,R,n,sw,sw2,img="circ"):
    """Circulo en el cielo del que cae una sucesion de armas."""
    x.b("cielo",rot=(0,f"{T} * 60.0",0),esc=E(0,.4)); x.pl("cielo",(0,112,0),R*2.2,R*2.2,img); x.aro("cielo",R*1.1,18,(2,3,R*.3),sw2,"y",112,N)
    x.b("cielo2",rot=(0,f"{T} * -90.0",0),esc=E(.15,.5)); x.pl("cielo2",(0,104,0),R*1.3,R*1.3,"circ"); suelo(x,R,-30)
    for i in range(n):
        a=x.rng.uniform(0,6.28); r=R*math.sqrt(x.rng.random())*.9; f=fase(1.15,i/n); p=(r*math.cos(a),0,r*math.sin(a))
        x.b(f"g{i}",piv=p,pos=(0,f"110.0 - 110.0 * math.min(1.0, {f} * 1.7)",0),esc=f"{E(.3,.5)} * math.min(1.0, {f} * 6.0) * math.clamp((1.0 - {f}) * 5.0, 0.0, 1.0)"); yield f"g{i}",p

# ----------------- FUEGO -----------------
@fx("fuego1")
def _(x):
    x.b("n",rot=(f"{T} * 220",f"{T} * 340",0),esc=f"1.0 + {onda(900)} * 0.1"); x.bola("n",(0,0,0),4,N,A)
    for i in range(10):   # placas de brasa que orbitan
        a=i*2.4; y=math.cos(math.pi*(i+.5)/10); r=math.sqrt(1-y*y); x.b(f"p{i}",rot=(0,f"{T} * -260",f"{onda(200,i*40)} * 12")); x.c(f"p{i}",(6.4*r*math.cos(a),6.4*y,6.4*r*math.sin(a)),(3.4,2.6,3.4),M if i%2 else C,(40*y,math.degrees(-a),20))
    for i in range(9):    # cola de llamas
        f=fase(2.6,i/9); a=i*40; m=x.b(f"c{i}",r=(0,0,a),pos=(0,0,f"{f} * 24.0"),esc=f"(1.1 - {f})",rot=(0,0,f"{T} * 200")); x.pl(m,(0,4,4),8,14,"llama","x",(-70,0,0)); x.c(m,(0,5,4),(2,2,5),A)
    x.b("s",rot=(0,0,f"{T} * -400")); x.pl("s",(0,0,-6),18,18,"onda","z")
@fx("fuego2")
def _(x):
    suelo(x,58); choque(x,96,0,.7); choque(x,70,.35,.7,2,"ch2")
    for q,(R,n,ini) in enumerate(((24,9,0),(50,14,.18),(78,18,.36))):
        for i in range(n):
            a=2*math.pi*i/n+q*.3; p=(R*math.cos(a),0,R*math.sin(a)); m=x.b(f"f{q}_{i}",piv=p,r=(0,math.degrees(-a),0),esc=["1.0",f"{E(ini,ini+.18)} * (1.0 - {E(ini+.45,ini+.95)}) * (1.0 + {onda(1100,i*70)} * 0.22)","1.0"])
            h=20+x.rng.random()*12; x.pl(m,(p[0],h/2,p[2]),12,h,"llama","z"); x.pl(m,(p[0],h/2,p[2]),12,h,"llama","x"); x.pua(m,(p[0],0,p[2]),h*.45,4,C,N)
@fx("fuego3")
def _(x): 
    rayo_z(x,((2,B),(3.6,N),(5.4,A)),7,C); x.b("corona",rot=(0,0,f"{T} * 140"),esc=E(0,.2))
    for i in range(10): a=i*36; m=x.b(f"k{i}","corona",r=(0,0,a)); x.pua(m,(0,12,-1),11+4*(i%2),2.6,A if i%2 else C,B)
@fx("fuego4")
def _(x):
    alas(x,8,C,A,N)
    for i in range(12): f=fase(.9,i/12); a=i*2.4; x.b(f"z{i}",pos=(f"{round(14*math.cos(a),1)} * (0.5 + {f})",f"{f} * 34.0",f"{round(12*math.sin(a),1)}"),rot=(f"{T} * 300",f"{T} * 200",0),esc=f"1.0 - {f}"); x.c(f"z{i}",(0,2,0),(1.8,1.8,1.8),A if i%2 else C)
    suelo(x,20)
# ----------------- AGUA -----------------
@fx("agua1")
def _(x):   # serpiente de agua
    cab=x.b("cab",pos=(f"{onda(520)} * 2.0",f"{onda(430)} * 1.6",0),rot=(0,f"{onda(520,60)} * 9","0.0")); x.c(cab,(0,0,-5),(7,5,9),C); x.c(cab,(0,1.6,-9),(5,2.4,6),C); x.c(cab,(0,2.8,-4),(5.6,1.6,7),A)
    x.b("mand",cab,(0,-1.5,-3),rot=(f"-16.0 + {onda(700)} * 9.0",0,0)); x.c("mand",(0,-2.4,-8),(4.6,1.4,7),O)
    for s in(1,-1):
        x.c(cab,(s*3,1.6,-6.5),(1.2,1.6,1.8),B); x.c(cab,(s*2.6,5,0),(1.2,1.6,8),A,(28,s*14,0)); x.c(cab,(s*4.2,-.4,0),(1,4,6),A,(0,s*32,0))
        for j in range(3): x.c(cab,(s*1.9,-.4,-11+j*1.8),(.6,1.6,.6),B); 
    for i in range(11):
        r=5.6*(1-i/13); m=x.b(f"s{i}",pos=(f"{onda(520,-i*38)} * {round(2+i*.42,1)}",f"{onda(430,-i*34)} * {round(1.6+i*.3,1)}",0),rot=(0,0,f"{onda(300,-i*30)} * 14"))
        z=3+i*4.4; x.c(m,(0,0,z),(r,r,4.8),C if i%2 else O); x.c(m,(0,0,z),(r*.75,r*1.25,4),A if i%3==0 else C); x.c(m,(0,r*.8,z),(.8,r*.8,2.4),A,(35,0,0)); 
    for i in range(6): f=fase(2,i/6); a=i*60; x.b(f"g{i}",r=(0,0,a),pos=(0,f"{f} * 6",f"{f} * 30"),esc=f"1.0 - {f}"); x.c(f"g{i}",(0,6,2),(1.6,1.6,1.6),B)
@fx("agua2")
def _(x):   # manantial
    suelo(x,70,25); x.b("s2",rot=(0,f"{T} * -50",0),esc=E(.1,.6)); x.pl("s2",(0,1.4,0),80,80,"circ")
    x.b("col",esc=[f"1.0 + {onda(600)} * 0.08",f"{E(.1,.6)} * (1.0 + {onda(260)} * 0.06)",f"1.0 + {onda(600,90)} * 0.08"],rot=(0,f"{T} * 120",0))
    for j in range(6): x.c("col",(0,3+j*5.4,0),(9-j,5.8,9-j),C if j%2 else O,(0,j*22,0)); x.c("col",(0,3+j*5.4,0),(6-j*.6,5.9,6-j*.6),N,(0,45+j*22,0))
    for i in range(10):   # petalos de agua que caen en arco
        a=i*36; m=x.b(f"p{i}",piv=(0,32,0),r=(0,a,0),rot=(f"{onda(220,i*36)} * 6",0,0),esc=E(.25+.02*i,.8))
        for j in range(7): q=j/6; x.c(m,(0,32+9*math.sin(q*math.pi*.9)-q*q*22,-3-q*24),(4.6-q*3,2.2,5),(A,C,O)[j%3] if j<5 else B,(-50+q*120,0,0))
    for i in range(16): f=fase(.6,i/16); a=i*2.4; r=18+i%4*13; x.b(f"g{i}",pos=(0,f"{f} * 44",0),esc=f"math.sin({f} * 180) * {E(0,.5)}"); x.c(f"g{i}",(r*math.cos(a),1,r*math.sin(a)),(2.2,3.4,2.2),B if i%3==0 else A,(0,45,0))
@fx("agua3")
def _(x):   # burbuja con celosia
    for q,(rx,rz,v) in enumerate(((0,0,60),(60,0,-75),(-60,0,85),(0,90,-50))): x.b(f"a{q}",piv=(0,16,0),r=(rx,0,rz),rot=(0,f"{T} * {v}",0),esc=f"{E(0,.35)} * (1.0 + {onda(260,q*60)} * 0.05)"); [x.c(f"a{q}",(22*math.cos(i*math.pi/10),16,22*math.sin(i*math.pi/10)),(1.2,2 if i%2 else 3.6,7.2),C if i%2 else A,(0,-i*18,0)) for i in range(20)]
    for i in range(14): f=fase(.8,i/14); a=i*2.4; r=8+i%3*4; x.b(f"g{i}",pos=(0,f"{f} * 32",0),esc=f"math.sin({f} * 180)"); x.bola(f"g{i}",(r*math.cos(a),0,r*math.sin(a)),1.3+i%3*.5,N,A)
    suelo(x,26,90)
@fx("agua4")
def _(x):   # ola que rompe, avanza a -Z
    for i in range(13):
        u=(i-6)/6; X=u*44; h=1-u*u*.45; m=x.b(f"o{i}",piv=(X,0,0),pos=(0,f"{onda(420,i*32)} * 2.0",f"{round(u*u*12,1)} + {onda(300,i*40)} * 2"),esc=[1,f"{E(0,.3)} * {round(h,2)}",1])
        for j in range(8):
            q=j/7; z=10-22*q*q; y=3+30*math.sin(q*1.75); x.c(m,(X,y,z),(7.6,5.6,6.4-q*2),(O,O,C,C,C,A,A,B)[j],(q*95,0,0))
        x.c(m,(X,31,-17),(4,3,3),B,(30,45,0)); x.c(m,(X,2,-6),(7,3,8),B,(0,i*20,0)); x.c(m,(X+2,14,-1),(1.2,18,1.6),A,(-12,0,0))
    for i in range(14): f=fase(1.6,i/14); X=(i-6.5)*6; x.b(f"e{i}",pos=(0,f"math.sin({f} * 180) * 16",f"{f} * -22"),rot=(f"{T} * 300",0,0),esc=f"1.0 - {f}"); x.c(f"e{i}",(X,28,-14),(2.4,2.4,2.4),B if i%2 else A)
# ----------------- TIERRA -----------------
@fx("tierra1")
def _(x):
    x.b("r",rot=(f"{T} * -260",f"{T} * 90",0)); x.bola("r",(0,0,0),7,M,M)
    for i in range(16): a=i*2.4; y=1-2*(i+.5)/16; r=math.sqrt(1-y*y); x.c("r",(6.6*r*math.cos(a),6.6*y,6.6*r*math.sin(a)),(4,3+i%3,4),(M,M,O,C)[i%4],(i*37,i*61,i*23))
    for i in range(8): a=i*2.4; y=1-2*(i+.5)/8; r=math.sqrt(1-y*y); x.c("r",(7.9*r*math.cos(a),7.9*y,7.9*r*math.sin(a)),(1.2,5,1.2),A,(i*50,i*31,40))
    for i in range(9): x.b(f"d{i}",r=(20*(i%3)-20,i*40,0),rot=(0,f"{T} * {200+30*(i%4)}",0)); x.c(f"d{i}",(12+i%3*2,0,0),(2.4,2,2.8),M if i%2 else O,(i*40,20,i*30))
    for i in range(6): f=fase(2,i/6); x.b(f"c{i}",r=(0,0,i*60),pos=(0,0,f"{f} * 26"),rot=(0,0,f"{T} * 90"),esc=f"1.1 - {f}"); x.c(f"c{i}",(0,5,6),(3.4,3.4,3.4),A if i%2 else M,(30,45,0))
@fx("tierra2")
def _(x):   # base de la muralla: puas y runas (los bloques reales van detras)
    x.b("s",esc=E(0,.4)); x.pl("s",(0,.5,0),96,34,"grieta")
    for i in range(17):
        X=(i-8)*5.2; h=24+x.rng.random()*26; m=x.b(f"p{i}",piv=(X,0,-9),r=(-14-x.rng.random()*14,0,(8-i)*2.4),pos=(0,f"-46.0 * (1.0 - {E(.02*abs(i-8),.02*abs(i-8)+.22)})",0),esc=E(.02*abs(i-8),.02*abs(i-8)+.08)); x.pua(m,(X,0,-9),h,6.5,M,O,nt=5); x.c(m,(X,h*.3,-12.2),(1,h*.45,.8),A); x.c(m,(X+2,h*.2,-10),(2.4,h*.3,3),C,(0,20,8))
    for i in range(5): X=(i-2)*17; x.b(f"r{i}",piv=(X,34,-14),rot=(0,0,f"{T} * {60 if i%2 else -60}"),pos=(0,f"{onda(180,i*50)} * 2",0),esc=E(.3+.05*i,.7)); x.pl(f"r{i}",(X,34,-14),17,17,"circ","z")
@fx("tierra3")
def _(x):
    x.b("g",esc=E(0,.5)); x.pl("g",(0,.7,0),210,210,"grieta"); x.b("g2",r=(0,40,0),esc=E(.1,.6)); x.pl("g2",(0,1,0),150,150,"grieta"); choque(x,112,0,.7)
    for q,(R,n) in enumerate(((26,7),(54,12),(84,16))):
        for i in range(n):
            a=2*math.pi*i/n+q*.25; R2=R+x.rng.uniform(-5,5); p=(R2*math.cos(a),0,R2*math.sin(a)); ini=.1+q*.16; h=20+q*6+x.rng.random()*14
            j=x.b(f"d{q}_{i}",piv=p,r=(0,90-math.degrees(a)*-1-180 if False else math.degrees(a)+90,0)); m=x.b(f"p{q}_{i}",j,p,(22+x.rng.random()*14,0,0),pos=(0,f"-44.0 * (1.0 - {E(ini,ini+.12)} + {E(ini+.8,ini+1.3)})",0),esc=E(ini-.02,ini+.05)); x.pua(m,p,h,8,M,O); x.c(m,(p[0]+2.2,h*.3,p[2]),(1.4,h*.5,5),A)
    for i in range(14): a=i*.449; r=30+i%4*17; x.b(f"e{i}",pos=(0,f"math.sin(math.clamp(({T} - 0.15) * 180, 0, 180)) * {30+i%5*7}",0),rot=(f"{T} * 300",f"{T} * 180",0) if False else None); x.c(f"e{i}",(r*math.cos(a),-4,r*math.sin(a)),(4,3.4,4.4),M if i%2 else O,(i*30,i*50,0))
@fx("tierra4")
def _(x):   # armadura de placas
    suelo(x,22)
    for q,(y,n,v,R) in enumerate(((4,6,70,13),(12.5,7,-90,14),(20,6,80,12.5))):
        x.b(f"a{q}",rot=(0,f"{T} * {v}",0),pos=(0,f"{onda(160,q*90)} * 1.5",0),esc=[f"2.4 - 1.4 * {E(.1*q,.1*q+.35)}",1,f"2.4 - 1.4 * {E(.1*q,.1*q+.35)}"])
        for i in range(n):
            m=x.b(f"p{q}_{i}",f"a{q}",r=(0,i*360/n,0)); x.c(m,(0,y,-R),(9.4,8.4,1.8),M); x.c(m,(0,y,-R-.8),(6.8,6,1.2),O); x.c(m,(0,y,-R-1.4),(3.2,3.2,1),A,(0,0,45)); [x.c(m,(sx*3.9,y+sy*3.4,-R-.9),(1.3,1.3,1),C) for sx in(1,-1) for sy in(1,-1)]; x.c(m,(0,y+4.8,-R),(4,2.2,1.6),M)
# ----------------- VIENTO -----------------
def cuchillas(x,n,W,v,dientes=False):
    for i in range(n):
        m=x.b(f"t{i}",r=(0,0,(i-(n-1)/2)*(70 if n>1 else 0)+(24 if n==1 else 0)),rot=(0,0,f"{onda(500,i*90)} * 8"),pos=(0,0,f"{onda(700,i*120)} * 1.5"))
        x.b(f"h{i}",m,r=(0,90,0)); x.pl(f"h{i}",(-2,0,0),W,W*1.5,"tajo","z"); x.pl(f"h{i}",(-1,0,1),W*.86,W*1.3,"tajo","z"); x.pl(f"h{i}",(-1,0,-1),W*.86,W*1.3,"tajo","z")
        for j in range(13):    # filo solido
            q=math.radians(-72+j*12); R=W*.5; y=W*.72*math.sin(q); z=-R*math.cos(q)-1; x.c(m,(0,y,z+W*.08),(1.6,W*.17,2.8),(B if j%2 else N) if not dientes else (K if j%2 else M),(math.degrees(q),0,0)); 
            if dientes: x.pua(m,(0,y,z+W*.02),4+j%3*2,2,B if j%2 else C,eje=2,sg=-1,nt=3)
    for i in range(7): f=fase(2.4,i/7); x.b(f"e{i}",r=(0,0,i*51),pos=(0,0,f"{f} * 28"),esc=f"1.0 - {f}"); x.c(f"e{i}",(0,W*.3,2),(.7,.7,10),A if i%2 else C)
@fx("viento1")
def _(x): cuchillas(x,2,22,1)
@fx("viento2")
def _(x):   # tunel de aire
    for i in range(6):
        f=fase(2,i/6); x.b(f"a{i}",pos=(0,16,f"-20.0 + {f} * 62"),rot=(0,0,f"{T} * {420 if i%2 else -420}"),esc=f"(0.4 + {f} * 1.1) * math.clamp((1.0 - {f}) * 4.0, 0.0, 1.0)")
        for j in range(9): g=j*40; q=math.radians(g); x.c(f"a{i}",(13*math.cos(q),13*math.sin(q),0),(1.4,8,1.8),(A,C,N)[j%3],(0,0,-g))
    for i in range(10): f=fase(3,i/10); a=i*36; x.b(f"l{i}",r=(0,0,0),pos=(0,16,f"-24 + {f} * 60"),esc=[1,1,f"math.sin({f}*180)"]); q=math.radians(a); x.c(f"l{i}",(9*math.cos(q),9*math.sin(q),0),(.8,.8,18),B if i%2 else A)
@fx("viento3")
def _(x):   # tornado
    suelo(x,60,200); choque(x,80,0,.8)
    for i in range(16):
        q=i/15; R=5+q*q*42; y=2+i*6.6; x.b(f"n{i}",rot=(0,f"{T} * {round(620-q*330)}",0),pos=(f"{onda(170,i*24)} * {round(2+q*9,1)}",0,f"{onda(170,90+i*24)} * {round(2+q*9,1)}"),esc=E(q*.45,q*.45+.3))
        n=7+i//2
        for j in range(n):
            if j%4==3: continue
            a=2*math.pi*j/n; x.c(f"n{i}",(R*math.cos(a),y,R*math.sin(a)),(1.8+q*1.4,3.4+q*2.4,R*6.0/n),(C,A,O,N)[(i+j)%4],(0,-math.degrees(a),12))
    for i in range(12): x.b(f"d{i}",rot=(0,f"{T} * {380-i*12} + {i*77}",0),pos=(0,f"{fase(.45,i/12)} * 92",0)); x.c(f"d{i}",(12+i*3,4,0),(3,2.4,3.4),M if i%2 else B,(i*40,0,i*25))
@fx("viento4")
def _(x):   # alas en los pies y plumas
    suelo(x,20,120)
    for s in(1,-1):
        for i in range(5): m=x.b(f"p{s+1}{i}",piv=(s*5,4,3),r=(0,s*-30,s*(-100+i*24)),rot=(0,0,f"{s} * {onda(700,-i*30)} * 14"),esc=E(0,.3)); x.c(m,(s*5,9+i,3+i*.2),(2.2,9+i*1.4,.6),A if i%2 else N); x.c(m,(s*5,14+i*1.6,3+i*.2),(1.2,5,.5),C)
    for i in range(10): f=fase(.5,i/10); a=i*36; q=math.radians(a); x.b(f"v{i}",rot=(0,f"{T} * 110",0),pos=(0,f"{f} * 36",0),esc=f"math.sin({f} * 180)"); m=x.b(f"w{i}",f"v{i}",piv=(15*math.cos(q),0,15*math.sin(q)),r=(20,a,35)); x.c(m,(15*math.cos(q),0,15*math.sin(q)),(2.6,8,.5),B if i%2 else A); x.c(m,(15*math.cos(q),0,15*math.sin(q)),(.6,11,.8),C)
# ----------------- TORMENTA -----------------
def zigzag(x,b,x0,z0,H,seg,w,sw,sem,ram=True):
    r=random.Random(sem); X,Z=x0,z0; y=0; h=H/seg
    for j in range(seg):
        a,c=x0+r.uniform(-1,1)*h*.45,z0+r.uniform(-1,1)*h*.45; dx,dz=a-X,c-Z; L=math.sqrt(dx*dx+dz*dz+h*h); g=math.degrees(math.atan2(math.hypot(dx,dz),h)); yaw=math.degrees(math.atan2(dx,-dz)); f=.55+.45*(j+1)/seg
        for s,k in sw: x.c(b,((X+a)/2,y+h/2,(Z+c)/2),(w*f*s,L*1.05,w*f*s),k,(g*math.cos(math.radians(yaw)),0,g*math.sin(math.radians(yaw))))
        if ram and j%2: x.c(b,(a+h*.25,y+h*.9,c),(w*.35,h*.8,w*.35),A,(0,0,-55 if j%4==1 else 55))
        X,Z,y=a,c,y+h
@fx("tormenta1")
def _(x):
    suelo(x,34,120); choque(x,60,.1,.5); x.b("ci",rot=(0,f"{T} * -140",0),esc=E(0,.15)); x.pl("ci",(0,150,0),90,90,"circ"); x.pl("ci",(0,140,0),56,56,"circ")
    for q in range(3): x.b(f"r{q}",r=(0,q*120,0),esc=[f"{E(.08,.14)} * math.clamp({onda(1900,q*120)} * 2.0 + 0.6, 0.0, 1.0)",E(.05,.12),f"{E(.08,.14)} * math.clamp({onda(1900,q*120)} * 2.0 + 0.6, 0.0, 1.0)"]); zigzag(x,f"r{q}",q*1.5,0,150,10,5 if q==0 else 3,((1,B),(1.7,C)),q+3)
    for i in range(9): m=x.b(f"s{i}",r=(0,i*40,0),pos=(0,0,f"{E(.1,.45)} * -16"),esc=f"1.0 - {E(.3,.7)}"); m2=x.b(f"t{i}",m,(0,2,-8),(-58,0,0)); zigzag(x,m2,0,-8,20,4,1.8,((1,N),),i,False)
@fx("tormenta2")
def _(x):   # arco electrico entre dos puntos (largo)
    L="q.property('grim:largo')"
    for q in range(3):
        x.b(f"h{q}",r=(0,0,q*120),rot=(0,0,f"{T} * {300+q*90}"),esc=[f"0.4 + math.abs({onda(1300,q*70)})",f"0.4 + math.abs({onda(1300,q*70)})",L]); r=random.Random(q); X=Y=0
        for j in range(8):
            a,b=(0,0) if j==7 else (r.uniform(-2.6,2.6),r.uniform(-2.6,2.6)); x.c(f"h{q}",((X+a)/2,(Y+b)/2,-1-j*2),(1+abs(a-X),1.1,2.1),B if q==0 else C); x.c(f"h{q}",(a,(Y+b)/2,-2-j*2),(1.1,1+abs(b-Y),.8),N if q==0 else A); X,Y=a,b
    x.b("fin",pos=(0,0,f"-16 * {L}"),rot=(f"{T}*500",f"{T}*400",0)); x.bola("fin",(0,0,0),3,B,A); [x.pua(x.b(f"k{i}","fin",r=(i*47,i*77,i*31)),(0,2,0),8,1.6,C,B) for i in range(8)]
@fx("tormenta3")
def _(x):
    choque(x,46,0,.4); suelo(x,24,300)
    for i in range(12): m=x.b(f"r{i}",r=(0,i*30,0),pos=(0,0,f"{E(0,.35)} * -18"),esc=f"1.0 - {E(.2,.6)}"); m2=x.b(f"q{i}",m,(0,16,-4),(-90+(i%3)*32,0,0)); zigzag(x,m2,0,-4,0 or 24,5,2.2,((1,B if i%2 else N),(1.6,C)),i,False) if False else [x.c(m2,((-1)**j*1.6,16+3+j*4.6,-4),(1.8,5.4,1.8),B if j%2 else C,(0,0,(-1)**j*38)) for j in range(5)]
    for q in range(3): x.b(f"a{q}",piv=(0,16,0),r=(q*60,0,q*40),rot=(0,f"{T} * 700",0),esc=f"{E(0,.12)} * (1.0 - {E(.35,.7)})"); [x.c(f"a{q}",(14*math.cos(i*.785),16,14*math.sin(i*.785)),(1.4,2.2,7),A if i%2 else B,(0,-i*45,0)) for i in range(8)]
@fx("tormenta4")
def _(x):   # nube de tormenta con circulos y rayos
    suelo(x,100,30); x.b("nube",rot=(0,f"{T} * 14",0),pos=(0,f"{onda(90)} * 2",0),esc=E(0,.6))
    for i in range(38): a=i*2.4; r=92*math.sqrt((i+.5)/38); s=26-r*.13; x.c("nube",(r*math.cos(a),150+(i%3)*5-r*.05,r*math.sin(a)),(s*1.3,s*.75,s*1.1),(M,O,M,K)[i%4],(0,i*33,(i%5-2)*5))
    x.b("c2",rot=(0,f"{T} * -45",0),esc=E(.2,.8)); x.pl("c2",(0,134,0),180,180,"circ"); x.b("c3",rot=(0,f"{T} * 90",0),esc=E(.35,.9)); x.pl("c3",(0,126,0),100,100,"circ")
    for q in range(7):
        a=q*.9; r=24+q%3*26; f=fase(1.3,q/7); e=f"math.clamp(1.0 - {f} * 4.0, 0.0, 1.0) * {E(.4,.6)}"; p=(r*math.cos(a),0,r*math.sin(a)); x.b(f"r{q}",piv=p,esc=[e,1,e]); zigzag(x,f"r{q}",p[0],p[2],142,9,4,((1,B),(1.8,C)),q+20)
# ----------------- LUZ -----------------
@fx("luz1")
def _(x):
    rayo_z(x,((1.4,B),(2.6,N),(3.8,A)),5,A); L="q.property('grim:largo')"
    x.b("punta",pos=(0,0,f"-16 * {L} * {E(0,.12)}"),rot=(0,0,f"{T} * 260")); x.pua("punta",(0,0,4),18,6,N,B,eje=2,sg=-1); [x.pua(x.b(f"q{i}","punta",(0,0,2),(35,0,0) if False else None,None) if False else x.b(f"q{i}","punta",r=(0,0,i*90)),(0,2,2),9,2.4,A,B) for i in range(4)]
    for s in(1,-1):
        for i in range(4): m=x.b(f"w{s+1}{i}",r=(0,0,s*(-50-i*26)),esc=E(.05*i,.05*i+.2)); x.c(m,(0,14+i,2+i),(2.2,12,.8),N if i%2 else A); x.c(m,(0,21+i,2+i),(1.2,6,.6),B)
@fx("luz2")
def _(x):   # sol que estalla
    suelo(x,100,60); choque(x,125,.1,.5); x.b("sol",piv=(0,20,0),rot=(f"{T}*70",f"{T}*160",0),esc=f"{E(0,.18)} * (1.6 - {E(.2,.7)} * 0.8)"); x.bola("sol",(0,20,0),8,B,N)
    for i in range(22): y=1-2*(i+.5)/22; a=i*2.4; m=x.b(f"r{i}","sol",(0,20,0),(math.degrees(math.acos(y)),0,0) if False else (math.degrees(math.asin(y)),math.degrees(a),0),esc=[1,1,f"0.3 + {E(.08,.35)} * {1.2+i%3*.5:.1f}"]); x.pua(m,(0,20,-9),20,3.4,A if i%2 else N,B,eje=2,sg=-1)
    for q in range(2): x.b(f"h{q}",piv=(0,20,0),r=(28 if q else -28,0,20),rot=(0,f"{T} * {200 if q else -200}",0),esc=E(.05,.3)); [x.c(f"h{q}",(23*math.cos(i*math.pi/9),20,23*math.sin(i*math.pi/9)),(1.6,2.4 if i%2 else 5,6.4),A if i%2 else C,(0,-i*20,0)) for i in range(18)]
@fx("luz3")
def _(x):   # halo y columna que baja
    suelo(x,90,30); x.b("hal",rot=(0,f"{T} * 70",0),pos=(0,f"40 - 40 * {E(0,.5)} + {onda(120)} * 1.5",0),esc=E(0,.4)); x.aro("hal",13,16,(1.8,2.2,5.2),A,"y",42,N)
    for i in range(8): q=math.radians(i*45); m=x.b(f"k{i}","hal",r=(0,i*45,0)); x.pua(m,(0,42,-14),7,2.2,N,B)
    for i in range(12): m=x.b(f"c{i}",r=(0,i*30,0),rot=(0,f"{T} * 25",0),esc=[1,E(.1+.02*i,.7),1]); x.c(m,(0,34,-26),(2.4 if i%2 else 1.2,68 if i%2 else 50,.6),N if i%2 else A)
    for i in range(14): f=fase(.4,i/14); a=i*2.4; r=8+i%4*13; p=(r*math.cos(a),0,r*math.sin(a)); x.b(f"p{i}",piv=p,pos=(f"{onda(200,i*50)} * 4",f"70 - {f} * 68",0),rot=(f"{onda(200,i*50)} * 30",f"{T} * 60",30),esc=f"math.sin({f} * 180)"); x.c(f"p{i}",p,(3,9,.5),B); x.c(f"p{i}",p,(.7,12,.8),A)
@fx("luz4")
def _(x):   # espadas de luz
    for b,(a,_,c) in lluvia_modelo(x,80,14,N,A):
        x.c(b,(a,18,c),(4.4,26,1.4),N); x.c(b,(a,18,c),(1.6,28,2.2),B); x.c(b,(a,4,c),(3,5,1.2),B,(0,0,45)); x.c(b,(a,32,c),(14,2.6,2.8),A); [x.c(b,(a+s*7.4,33.6,c),(2,4,2),C,(0,0,s*25)) for s in(1,-1)]; x.c(b,(a,37,c),(2,8,2),C); x.c(b,(a,42,c),(3.4,3.4,3.4),A,(0,0,45))
# ----------------- ANTIMAGIA -----------------
@fx("antimagia1")
def _(x): cuchillas(x,1,34,1,True); x.b("s",rot=(0,0,f"{T} * -500")); x.pl("s",(0,0,4),26,26,"onda","z")
@fx("antimagia2")
def _(x):   # vidrio que se rompe
    suelo(x,100,-80); choque(x,128,.12,.5)
    for i in range(34):
        y=1-2*(i+.5)/34; a=i*2.4; m=x.b(f"v{i}",piv=(0,18,0),r=(math.degrees(math.asin(y)),math.degrees(a),0),pos=None); m2=x.b(f"w{i}",m,(0,18,-20),pos=(0,0,f"{E(.18,.9)} * {-50-i%5*9}"),rot=(f"{E(.18,.9)} * {i*37%300}",0,f"{E(.18,.9)} * {i*53%360}"),esc=f"{E(0,.12)} * (1.0 - {E(.5,.95)})"); x.c(m2,(0,18,-20),(10,9,.9),K if i%3 else M,(0,0,i*25)); x.c(m2,(0,18,-20.4),(7,1,.6),B if i%2 else C,(0,0,i*47)); x.c(m2,(1,18,-20.4),(1,6,.6),A,(0,0,i*47))
    x.b("nu",piv=(0,18,0),rot=(f"{T}*200",f"{T}*300",0),esc=f"{E(0,.1)} * (1.0 - {E(.12,.4)})"); x.bola("nu",(0,18,0),7,B)
@fx("antimagia3")
def _(x):   # ariete de sombra
    x.b("r",piv=(0,16,0),pos=(0,0,f"{onda(900)} * 1.5"),esc=E(0,.12)); 
    for j,(w,z,s) in enumerate(((22,2,M),(18,-5,K),(13,-12,M),(8,-18,K),(4,-23,B))): x.c("r",(0,16,z),(w,w*.8,8),s,(0,0,0 if j%2 else 45)); x.c("r",(0,16,z-.5),(w*.82,w*.82,7.6),K if j<4 else B)
    for s in(1,-1):
        for j in range(8): q=j/7; x.c("r",(s*(9+11*math.sin(q*2.4)),22+9*math.sin(q*3),2-26*q),(5-q*3.6,5-q*3.6,6),M if j%2 else K,(0,s*-28*(1-q*2),0)); x.c("r",(s*(9+11*math.sin(q*2.4)),24.6+9*math.sin(q*3)-q*1.6,2-26*q),(1,1,5),C)
        x.c("r",(s*4.6,18,-17),(3.4,1.2,2.6),B,(0,0,s*-24))
    for i in range(12): f=fase(2.6,i/12); a=i*30; q=math.radians(a); x.b(f"l{i}",pos=(0,0,f"{f} * 40"),esc=[1,1,f"math.sin({f} * 180)"]); x.c(f"l{i}",(14*math.cos(q),16+12*math.sin(q),0),(1.6,1.6,18),K if i%2 else C)
    x.b("s",piv=(0,16,-8),rot=(0,0,f"{T} * 300")); x.pl("s",(0,16,-8),44,44,"onda","z")
@fx("antimagia4")
def _(x):   # corona rota y cadenas que giran
    suelo(x,30,-60); x.b("cor",rot=(0,f"{T} * 50",0),pos=(0,f"{onda(140)} * 1.2",0),esc=E(0,.4))
    for i in range(9): m=x.b(f"k{i}","cor",r=(0,i*40,0)); h=(7,11,5,13,6,10,14,4,9)[i]; x.c(m,(0,40,-9),(5.6,2.6,2),K if i%2 else M); x.pua(m,(0,41,-9),h,3,M,C); x.c(m,(0,40,-10.2),(1.4,1.4,.8),B,(0,0,45))
    for q,(g,v) in enumerate(((22,140),(-26,-170))):
        x.b(f"ca{q}",piv=(0,18,0),r=(g,0,g*.6),rot=(0,f"{T} * {v}",0),esc=E(.2*q,.2*q+.4))
        for i in range(16):
            if i in(6,7): continue
            a=i*math.pi/8; R=19+q*3; x.c(f"ca{q}",(R*math.cos(a),18,R*math.sin(a)),(1.8,4.2,6) if i%2 else (4.2,1.8,6),M if i%2 else O,(0,-math.degrees(a),0)); x.c(f"ca{q}",(R*math.cos(a),18,R*math.sin(a)),(.8,1.4,3),C,(0,-math.degrees(a),0))
    for i in range(10): f=fase(.8,i/10); a=i*36; q=math.radians(a); x.b(f"h{i}",pos=(0,f"{f} * 40",0),rot=(0,f"{T} * -90",0),esc=f"1.0 - {f}"); x.pua(f"h{i}",(13*math.cos(q),0,13*math.sin(q)),9,2.6,K,B if i%2 else M)
# ----------------- GRAVEDAD -----------------
@fx("gravedad1")
def _(x):   # bloque colosal que aplasta
    suelo(x,72,-90); choque(x,96,.42,.5); x.b("gr",esc=E(.4,.6)); x.pl("gr",(0,1,0),130,130,"grieta")
    x.b("blo",pos=(0,f"110 - 110 * math.pow({E(.12,.42)}, 3.0)",0),esc=f"{E(0,.15)} * (1.0 - {E(1.1,1.5)})"); x.c("blo",(0,20,0),(56,22,56),M,(0,45,0)); x.c("blo",(0,20,0),(56,22,56),M); x.c("blo",(0,34,0),(40,8,40),O,(0,22,0)); x.c("blo",(0,41,0),(24,8,24),M); x.c("blo",(0,8,0),(44,4,44),C); x.c("blo",(0,8,0),(44,4,44),A,(0,45,0))
    for i in range(8): m=x.b(f"b{i}","blo",r=(0,i*45,0)); R=28.6 if i%2==0 else 28.6; x.c(m,(0,20,-R),(12,12,1.6),C,(0,0,45)); x.c(m,(0,20,-R-.8),(6,6,1.6),N,(0,0,45)); x.pua(m,(0,9,-24),10,5,O,A,eje=1,sg=-1); x.c(m,(10,20,-R),(1.6,20,1.4),A)
    for q in range(3): f=fase(1.4,q/3); x.b(f"a{q}",pos=(0,f"110 - {f} * 104",0),rot=(0,f"{T} * 200",0),esc=f"0.6 + {f} * 0.6"); x.aro(f"a{q}",44,14,(1.6,2,12),A,"y",0,C)
@fx("gravedad2")
def _(x):   # remolino hacia adentro
    for q in range(4): f=fase(1.1,q/4); x.b(f"a{q}",pos=(0,3+q*7,0),rot=(0,f"{T} * {-260-q*40}",0),esc=f"(1.0 - {f}) * math.min(1.0, {f} * 5.0)"); x.aro(f"a{q}",90,20,(3,3,16),C,"y",0,A); x.pl(f"a{q}",(0,0,0),150,150,"onda")
    for i in range(18): f=fase(1.2,i/18); a=i*2.4; x.b(f"p{i}",r=(0,math.degrees(a),0),rot=(0,f"{f} * -160",0)); x.b(f"q{i}",f"p{i}",pos=(0,f"{4+i%6*5}",f"-100 + {f} * 92"),rot=(f"{T}*200",f"{T}*260",0),esc=f"math.sin({f} * 180)"); x.c(f"q{i}",(0,0,0),(5,5,5),M); x.c(f"q{i}",(0,0,0),(6,2,2),C); x.c(f"q{i}",(0,0,0),(2,6,2),A)
    x.b("nu",piv=(0,18,0),rot=(f"{T}*90",f"{T}*140",0),esc=f"{E(0,.3)} * (1 + {onda(500)} * .1)"); x.aro("nu",18,12,(1.6,2,7),N,"y",18,C)
@fx("gravedad3")
def _(x):
    suelo(x,84,45); x.b("s2",rot=(0,f"{T} * -70",0),pos=(0,f"{fase(.6)} * 40",0),esc=f"1.0 - {fase(.6)}"); x.pl("s2",(0,1,0),150,150,"circ")
    for i in range(22):
        f=fase(.35+.02*(i%5),i/22); a=i*2.4; r=14+i%6*13; p=(r*math.cos(a),0,r*math.sin(a)); s=4+i%4*2; x.b(f"p{i}",piv=p,pos=(0,f"{f} * 74",0),rot=(f"{T} * {40+i*5}",f"{T} * {70-i*4}",0),esc=f"math.sin({f} * 180)"); x.c(f"p{i}",p,(s,s,s),M); x.c(f"p{i}",p,(s*1.12,s*.3,s*1.12),C); x.c(f"p{i}",p,(s*.3,s*1.12,s*1.12),A); x.c(f"p{i}",p,(s*.6,s*.6,s*1.3),O,(0,45,0))
    for q in range(3): x.b(f"o{q}",piv=(0,18,0),r=(q*60-60,0,q*30),rot=(0,f"{T} * {150-q*110}",0),esc=E(.1*q,.1*q+.4)); [x.c(f"o{q}",((22+q*4)*math.cos(i*math.pi/8),18,(22+q*4)*math.sin(i*math.pi/8)),(1.2,1.6 if i%2 else 3,8),C if i%2 else A,(0,-i*22.5,0)) for i in range(16)]
@fx("gravedad4")
def _(x):   # estrella negra con disco de acrecion
    cr=f"{E(0,.8)} * (1.0 + {onda(300)} * 0.04) * (1.0 - 0.75 * {E(4.4,4.9)})"
    x.b("n",rot=(f"{T}*40",f"{T}*60",0),esc=cr); x.bola("n",(0,0,0),17,K); x.b("bo",esc=cr,rot=(0,0,f"{T}*120")); x.aro("bo",18.2,20,(2,3,6.4),B,"z",0,N)
    x.b("bo2",r=(0,90,0),esc=cr,rot=(0,0,f"{T}*-120")); x.aro("bo2",18.2,20,(2,3,6.4),A,"z",0,N)
    x.b("disco",r=(18,0,12),esc=E(.3,1.1))
    for q,(R,n,v,w) in enumerate(((27,16,-420,6),(36,20,-300,6),(46,24,-210,7),(58,26,-150,6),(70,28,-100,4))):
        x.b(f"d{q}","disco",rot=(0,f"{T} * {v}",0)); [x.c(f"d{q}",(R*math.cos(2*math.pi*i/n),((i*7)%3-1)*.8,R*math.sin(2*math.pi*i/n)),(w,1.2,R*6.4/n),(N,A,C,O)[min(3,q//1 if q<3 else 3)] if (i+q)%4 else B,(0,-i*360/n,0)) for i in range(n) if (i*5+q)%7]
    for i in range(14): f=fase(.8,i/14); x.b(f"p{i}",r=(18,i*26,12),rot=(0,f"{f} * -260",0)); x.b(f"q{i}",f"p{i}",pos=(0,0,f"-96 + {f} * 80"),rot=(f"{T}*200",f"{T}*160",0),esc=f"math.sin({f} * 180)"); x.c(f"q{i}",(0,0,0),(5,5,5),M,(20,30,0)); x.c(f"q{i}",(0,0,0),(5.6,1.4,5.6),C,(20,30,0))
    for s in(1,-1): x.b(f"j{s+1}",r=(18,0,12),rot=(0,f"{T}*300",0),esc=["1.0",f"{E(.8,1.6)} * (1.0 + {onda(700)} * 0.12)","1.0"]); x.pua(f"j{s+1}",(0,s*16,0),62,6,A,B,eje=1,sg=s,nt=6); x.pua(f"j{s+1}",(0,s*16,0),40,8.5,C,A,eje=1,sg=s,nt=4)
# ----------------- SANGRE -----------------
@fx("sangre1")
def _(x):   # lanza solida
    x.b("l",rot=(0,0,f"{T} * 420")); x.c("l",(0,0,6),(2.6,2.6,44),O); x.c("l",(0,0,6),(1.6,1.6,46),C,(0,0,45)); x.pua("l",(0,0,-16),24,8,C,N,eje=2,sg=-1,nt=5)
    for i in range(4): m=x.b(f"f{i}","l",r=(0,0,i*90)); x.pua(m,(0,2,-14),9,3,O,A); x.c(m,(0,6,-20),(1.4,2.4,10),A,(28,0,0)); x.c(m,(0,4,20),(1,6,9),O,(-30,0,0))
    for i in range(18): a=math.radians(i*40); x.c("l",(2.6*math.cos(a),2.6*math.sin(a),-12+i*2.4),(1.6,1.6,2.8),A if i%3 else B,(0,0,i*40))
    for i in range(8): f=fase(2.4,i/8); a=i*45; x.b(f"g{i}",r=(0,0,a),pos=(0,f"{f} * 5",f"{f} * 30"),esc=f"1.0 - {f}"); x.c(f"g{i}",(0,4,18),(1.8,1.8,3.4),C,(0,0,45))
@fx("sangre2")
def _(x):   # zarcillos que brotan bajo el enemigo
    suelo(x,24,90)
    for i in range(7):
        a=i*360/7; pa=x.b(f"z{i}",r=(0,a,0),esc=E(.03*i,.03*i+.25)); y=0
        for j in range(8):
            w=5-j*.55; m=x.b(f"z{i}_{j}",pa,(0,y,-15),(( -8,4,12,20,28,30,30,30)[j],0,0),rot=(f"{onda(260,-j*35+i*50)} * {round(2+j*.8,1)}",0,f"{onda(200,-j*30+i*30)} * 4")); x.c(m,(0,y+2.7,-15),(w,6,w),C if j%2 else O); x.c(m,(0,y+2.7,-15),(w*.5,6.2,w*1.2),A if j%3==0 else C); 
            if j%2: x.c(m,(0,y+3,-15-w*.7),(1,1.2,3.4),N,(-25,0,0))
            pa=m; y+=5.2
        x.pua(pa,(0,y,-15),7,1.8,N,B,nt=3)
@fx("sangre3")
def _(x):   # corazon que late
    suelo(x,26,70); lat=f"{E(0,.3)} * (1.0 + math.pow(math.abs({onda(260)}), 6.0) * 0.22)"; x.b("co",piv=(0,46,0),rot=(0,f"{T} * 60",0),esc=lat)
    for s in(1,-1): x.bola("co",(s*4,49,0),4.8,C,O); x.c("co",(s*3,53.5,0),(2.4,6,2.4),O,(0,0,s*-18)); x.c("co",(s*3.4,50,-4.6),(2,3,1.2),B)
    for j in range(5): x.c("co",(0,46-j*2.2,0),(12-j*2.4,2.6,8-j*1.4),C if j%2 else O)
    x.c("co",(0,56,0),(2.6,7,2.6),A,(0,0,14)); x.c("co",(0,46,-4.3),(1,9,1),A,(0,0,30))
    for q in range(2):
        x.b(f"h{q}",rot=(0,f"{T} * {150 if q else 150} + {q*180}",0),esc=E(.1,.5))
        for i in range(16): a=i*.42; x.c(f"h{q}",(14*math.cos(a),2+i*2.5,14*math.sin(a)),(2.4,2.4,6.4),(C,O,A)[i%3],(0,-math.degrees(a),0))
    for i in range(6): f=fase(1.1,i/6); x.b(f"g{i}",pos=(f"{round(4*math.cos(i),1)}",f"42 - {f} * 42",f"{round(4*math.sin(i),1)}"),esc=f"1.0 - {f} * 0.5"); x.c(f"g{i}",(0,0,0),(1.8,3,1.8),C)
@fx("sangre4")
def _(x):   # marea de cuchillas en espiral
    suelo(x,130,-50); 
    for q in range(3):
        ini=q*.28; g=f"({E(ini,ini+1.0)})"; x.b(f"o{q}",rot=(0,f"{T} * {160 if q%2 else -160}",0),esc=[f"0.12 + {g}",f"math.sin(math.clamp(({T} - {ini}) / 1.35, 0.0, 1.0) * 180.0)",f"0.12 + {g}"])
        n=26
        for i in range(n):
            a=2*math.pi*i/n; R=128-q*34; m=x.b(f"u{q}_{i}",f"o{q}",r=(0,i*360/n,0)); 
            for j in range(5): u=j/4; x.c(m,(0,3+24*math.sin(u*1.5),-R+16*u-22*u*u),(R*.26,7,8-u*3),(O,O,C,C,A)[j],(u*80,0,0))
            if i%2: x.pua(m,(0,24,-R-4),16,5,C,N)
    x.b("nu",esc=E(0,.3),rot=(0,f"{T}*200",0)); [x.c("nu",((9+j%2*4)*math.cos(j*.7),2+j*3,(9+j%2*4)*math.sin(j*.7)),(4,4,7),C if j%2 else O,(0,j*40,20)) for j in range(14)]
# ----------------- HUESO -----------------
def hueso_pua(x,b,p,L,w,eje=1,sg=1):
    x.pua(b,p,L,w,M,B,eje,sg,5); q=list(p)
    for s in(1,-1): t=list(p); t[0]+=s*w*.5; t2=[w*.9]*3; x.c(b,t,t2,M)
    for j in(.18,.38): t=list(p); t[eje]+=sg*L*j; z=[w*1.12]*3; z[eje]=1; x.c(b,t,z,A)
@fx("hueso1")
def _(x):
    x.b("l",rot=(0,0,f"{T} * 600")); hueso_pua(x,"l",(0,0,12),32,6,2,-1)
    for i in range(3): m=x.b(f"e{i}","l",r=(0,0,i*120)); x.pua(m,(0,2,6),8,2.6,M,A); x.c(m,(0,3,-2),(.8,1,14),A)
    for i in range(6): f=fase(2.4,i/6); x.b(f"g{i}",r=(0,0,i*60),pos=(0,0,f"{f} * 24"),rot=(f"{T}*400",0,0),esc=f"1.0 - {f}"); x.c(f"g{i}",(0,4,12),(1.4,3.4,1.4),M if i%2 else A)
@fx("hueso2")
def _(x):   # costillas que se cierran + craneo
    x.b("s",esc=E(0,.4)); x.pl("s",(0,.6,0),60,60,"grieta"); suelo(x,34,60)
    for s in(1,-1):
        for i in range(5):
            z=-16+i*8; ini=.08*i; pa=x.b(f"c{s+1}{i}",piv=(s*22,0,z),rot=(0,0,f"{s} * -62 * (1.0 - {E(ini,ini+.28)})"),esc=E(ini,ini+.12))
            for j in range(9): q=j/8; an=q*2.5; x.c(pa,(s*(22*math.cos(an*.62)+3*math.sin(an)),2+40*math.sin(q*1.62),z),(5.4-q*2.8,7.4,5-q*2.4),M if j%3 else A,(0,0,s*(q*92)))
            x.pua(pa,(s*1.5,42,z),7,2.4,M,B,0,-s,3)
    x.b("cr",piv=(0,50,-20),pos=(0,f"24 - 24 * {E(.35,.6)} + {onda(180)}",0),esc=E(.35,.55)); x.c("cr",(0,52,-18),(14,12,14),M); x.c("cr",(0,55,-17),(11,10,12),M); x.c("cr",(0,46,-20),(9,4,10),M)
    for s in(1,-1): x.c("cr",(s*3.4,52,-24.8),(3.8,4.2,1.2),K); x.c("cr",(s*3.4,52,-25.3),(1.6,1.6,.8),A); x.pua("cr",(s*7,56,-16),9,3,M,A,0,s,4)
    x.c("cr",(0,48.4,-25),(1.8,2.2,1),K); [x.c("cr",(-3.6+i*1.8,44,-24.6),(1.3,2.6,1.2),B) for i in range(5)]
@fx("hueso3")
def _(x):
    for b,(a,_,c) in lluvia_modelo(x,96,14,C,M):
        x.pua(b,(a,34,c),32,7,M,B,1,-1,5); x.c(b,(a,34,c),(9,5,6),M); [x.bola(b,(a+s*4,38,c),3.4,M) for s in(1,-1)]; x.c(b,(a,24,c),(6.6,1.2,6.6),A)
@fx("hueso4")
def _(x):   # coraza de costillas y puas
    suelo(x,24,50)
    for s in(1,-1):
        for i in range(4):
            y=14+i*4.2; m=x.b(f"c{s+1}{i}",piv=(0,y,6),rot=(0,f"{s} * (50 * (1.0 - {E(.08*i,.08*i+.3)}) + {onda(150,i*30)} * 2)",0),esc=E(.08*i,.08*i+.15)); 
            for j in range(8): a=math.radians(80-j*23); x.c(m,(s*9.6*math.cos(a),y-j*.4,8*math.sin(a)),(2,2.4,4.2),M if j%3 else A,(0,-math.degrees(a)*s,0))
    for j in range(7): x.c("raiz",(0,8+j*3.6,8.4),(3,2.8,3),M); x.pua("raiz",(0,8+j*3.6,9.6),5+j%2*2,2,M,A,2,1,3)
    for i in range(6): x.b(f"o{i}",rot=(0,f"{T} * 130 + {i*60}",0),pos=(0,f"{onda(160,i*60)} * 4",0),esc=E(.2,.5)); x.b(f"q{i}",f"o{i}",(0,14,-22),(0,0,20)); hueso_pua(x,f"q{i}",(0,5,-22),17,3.6)
    for s in(1,-1): m=x.b(f"h{s+1}",piv=(s*8,26,0),r=(0,0,s*-50)); x.c(m,(s*8,27,0),(8,4,8),M); [x.pua(m,(s*8,28,z),8+abs(z),3,M,A) for z in(-3,0,3)]
# ----------------- COMUNES (se usan con la textura de cada elemento) -----------------
@fx("impacto")
def _(x):
    choque(x,40,0,.35,1); x.b("v",r=(90,0,0)); x.b("nu",rot=(f"{T}*300",f"{T}*200",0),esc=f"{E(0,.1)} * (1.4 - 1.4 * {E(.12,.45)})"); x.bola("nu",(0,0,0),10,B,N)
    for i in range(24): y=1-2*(i+.5)/24; a=i*2.4; m=x.b(f"p{i}",r=(math.degrees(math.asin(y)),math.degrees(a),0)); m2=x.b(f"q{i}",m,pos=(0,0,f"{E(0,.5)} * {-18-i%4*7}"),esc=f"1.0 - {E(.15,.55)}"); x.pua(m2,(0,0,-3),12,3.6,(C,A,M)[i%3],N,2,-1,3)
@fx("sello")
def _(x):   # circulo magico vertical al lanzar
    x.b("a",rot=(0,0,f"{T} * 160"),esc=f"{E(0,.18)} * (1.0 + {E(.25,.5)} * 0.35)"); x.pl("a",(0,0,0),34,34,"circ","z"); x.aro("a",17.6,20,(1.2,1.2,3.6),C,"z",0,N)
    x.b("b",rot=(0,0,f"{T} * -220"),pos=(0,0,f"{E(.05,.3)} * -7"),esc=E(.05,.25)); x.pl("b",(0,0,0),22,22,"circ","z"); [x.pua(x.b(f"k{i}","b",r=(0,0,i*45)),(0,11,0),5,1.8,A,B) for i in range(8)]
def construir():
    r={}
    for k,f in F.items():
        x=Fx(); f(x)
        for h in x.h:
            if not h["cubes"]: del h["cubes"]
        nom=[h["name"] for h in x.h]; assert len(nom)==len(set(nom)),(k,"huesos repetidos")
        r[k]=({"description":{"identifier":f"geometry.grim.fx_{k}","texture_width":64,"texture_height":64,"visible_bounds_width":30,"visible_bounds_height":26,"visible_bounds_offset":[0,5,0]},"bones":x.h},x.an)
    return r
