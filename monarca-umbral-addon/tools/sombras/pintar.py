"""Convierte cada mob en su sombra: huesos con la pose aplicada + textura original (mármol negro, bordes y ojos brillantes)."""
from formas import *
import numpy as np, random, zlib
from PIL import Image
OUT=ARTE; os.makedirs(OUT+'/tex',exist_ok=True)
OCULTA=re.compile(r'^(rightarm_x|hat[234]?|jacket|.*sleeve|.*pants|helmet|brim|saddle|reins.*|bridle|bit[lr]|bag[lr]|chest[12]|muleear.*|waist_|held_item|rightitem|leftitem|eggbelly|body_rolled_up|croaking_body|tongue|head_sleeping|crown|arms_x|mushrooms|inventory|leash.*)$')
MOSTRAR={'witch':r'hat','mule':'muleear','donkey':'muleear','wandering_trader':r'^brim_','bogged':'mushrooms'}
# Ojos: [x, y, ancho, alto] del ojo izquierdo en la cara frontal de la cabeza (el derecho se refleja)
OJOS={'zombie_villager_v2':(1,6,2,1),'zombie_pigman':(1,3,2,1),'piglin':(1,3,2,1),'piglin_brute':(1,3,2,1),'phantom':(0,1,2,1),'spider':(1,3.5,2,1.3),'cave_spider':(1,3.5,2,1.3),'silverfish':(0,0,1,1),'endermite':(.4,1,1,1),'bee':(.4,1,1.8,2.4),'creeper':(1,2,2,2),'enderman':(0,4,3,1),'witch':(1,6,2,1),'shulker':(3,6.5,3,1.3),'sulfur_cube':(4,8,3.4,1.6),'creaking':(1.5,5,2,1),'warden':(3,6,3.4,1.4),'pillager':(1,6,2,1),'vindicator':(1,6,2,1),'evocation_illager':(1,6,2,1),'villager_v2':(1,6,2,1),'wandering_trader':(1,6,2,1),'vex':(.4,2.6,1.6,.9),'ravager':(3,12.6,3,1.4),'ghast':(2.6,5,4,1.6),'happy_ghast':(2.6,7,4,1.6),'strider':(1,10,3,1.4),'iron_golem':(1,5,2,1),'snow_golem':(1,2.4,2,1.4),'cow':(0,3,2,1),'mooshroom':(0,3,2,1),'pig':(0,3,2,1),'sheep':(.2,2.6,1.8,1),'chicken':(0,1,1.2,1),'rabbit':(.3,1.2,1.4,1),'horse':(.2,1,1.8,1),'mule':(.2,1,1.8,1),'donkey':(.2,1,1.8,1),'skeleton_horse':(.2,1,1.8,1),'zombie_horse':(.2,1,1.8,1),'goat':(.2,2,1.6,1),'llama':(1,1,2,1),'trader_llama':(1,1,2,1),'camel':(.4,1,2,1.2),'camel_husk':(.4,1,2,1.2),'sniffer':(.8,4,3,1.5),'wolf':(0,2,2,1),'cat':(0,1,1.5,1),'ocelot':(0,1,1.5,1),'fox':(0,3,2,1),'panda':(1.6,3.6,2.4,1.4),'polar_bear':(1,3,2,1),'parrot':(0,.6,.8,.8),'bat':(0,1,1.3,1),'armadillo':(0,1,1.1,1),'allay':(.4,2,1.5,1),'tadpole':(0,0,1,1),'pufferfish':(0,0,1,1),'cod':(0,1,.8,1),'salmon':(0,1,.8,1),'tropicalfish':(0,.5,.8,.9),'squid':(2,6,2.4,1.6),'glow_squid':(2,6,2.4,1.6),'dolphin':(.2,3.6,2,1),'turtle':(.2,2,1.7,1),'axolotl':(0,2,1.4,1),'zoglin':(1,1.6,3,1.2),'hoglin':(1,1.6,3,1.2),'frog':(0,0,1.6,1),'wither':(1,3.8,2,1)}
SOLIDO={'guardian':r'^eye$','elder_guardian':r'^eye$','slime':r'^eye[01]$','breeze':r'^eyes$','sulfur_cube':r'^eyex$','frog':r'^(left|right)_eye$','x':'x'}
CABEZA=re.compile(r'^(head[123]?|cube|body_front)$')
CAB_ALT={'silverfish':'bodypart_0','endermite':'section_0','bee':'body','ghast':'body','happy_ghast':'body','strider':'body','tadpole':'body','allay':'look_at','cod':'head','tropicalfish':'body','pufferfish':'body','squid':'body','glow_squid':'body','guardian':'nada','elder_guardian':'nada','slime':'nada','breeze':'nada','shulker':'lid','sulfur_cube':'sulfur_cube'}
rng=np.random.default_rng(7); N=512
def fbm(sem,base=4,oc=6):
    r=np.random.default_rng(sem);o=np.zeros((N,N));a=1;tot=0
    for k in range(oc):
        n=base*2**k; 
        if n>N: break
        g=r.random((n,n)); g=np.pad(g,((0,1),(0,1)),'wrap'); x=np.arange(N)*n/N; i=x.astype(int);f=x-i;f=f*f*(3-2*f)
        top=g[i][:,i]*(1-f)+g[i][:,i+1]*f; bot=g[i+1][:,i]*(1-f)+g[i+1][:,i+1]*f
        o+=a*(top*(1-f[:,None])+bot*f[:,None]);tot+=a;a*=.55
    return o/tot
HUMO=fbm(3,8); W1,W2=fbm(5,8),fbm(6,8); yy,xx=np.mgrid[0:N,0:N]
V=fbm(9,16,3)[(yy+W1*90).astype(int)%N,(xx+W2*90).astype(int)%N]; VENA=1-np.abs(V-.5)*2 # crestas
lerp=lambda a,b,t:a+(b-a)*t
c=lambda s:np.array([int(s[i:i+2],16) for i in (0,2,4)],float)
def cara(im,r,E,sem,tipo):
    x,y,w,h=r; 
    if w<0:x,w=x+w,-w
    if h<0:y,h=y+h,-h
    X,Y,X2,Y2=[int(round(v*E)) for v in (x,y,x+w,y+h)]; X=max(0,X);Y=max(0,Y);X2=min(im.shape[1],X2);Y2=min(im.shape[0],Y2)
    if X2-X<1 or Y2-Y<1: return
    r2=random.Random(sem); ox,oy=r2.randrange(N),r2.randrange(N); k=4/E*1.6
    a=np.arange(Y2-Y);b=np.arange(X2-X); I=((a*k+oy).astype(int)%N)[:,None];J=((b*k+ox).astype(int)%N)[None,:]
    n=np.clip((HUMO[I,J]-.32)*2.4,0,1)**1.6; col=lerp(c('05070b'),c('232c3b'),n[...,None]); v=VENA[I,J]; al=np.full(n.shape,255.)
    m=np.clip((v-.9)/.1,0,1)*(.25+n); col=lerp(col,c('4c7399'),np.clip(m,0,.7)[...,None])
    d=np.minimum(np.minimum(a[:,None],a[::-1][:,None]),np.minimum(b[None,:],b[::-1][None,:]))
    chico=min(w,h)<=1.6; med=min(w,h)<=3
    if tipo=='luz': col[:]=c('d9f1ff');al[:]=12; col[d==0]=c('6db9f5')
    else:
        t=.45 if chico else .75 if med else 1
        q=d==0; col[q]=lerp(c('1a2636'),c('86c9ff'),t);al[q]=255-243*t
        q=d==1
        if not chico: col[q]=lerp(col[q],c('3d6f9f'),.55*t);al[q]=170
        if not med: q=d==2; col[q]=lerp(col[q],c('2c4f74'),.35)
    im[Y:Y2,X:X2,:3]=col; im[Y:Y2,X:X2,3]=al
DESHACE=re.compile(r'leg|foot|haunch|^(right|left)_?arm|^arm[01]|sleeve|tail|tentac|wing|fin$|spin|pua|tornado|rods|ribcage|tendril|gills|bristle|bodypart3|spike')
RUIDO=fbm(21,20,4); RUIDO=(RUIDO-RUIDO.min())/(RUIDO.max()-RUIDO.min()); RUIDO=np.argsort(np.argsort(RUIDO.ravel())).reshape(N,N)/(N*N) # repartido: umbral = proporción de huecos
def deshacer(im,r,E,sem,f0,f1,lado,marco):
    """Abre huecos por los que se ve el humo interior. f0/f1: proporción de huecos arriba y abajo. marco: conserva el contorno."""
    x,y,w,h=r;X,Y,X2,Y2=[int(round(v*E)) for v in(x,y,x+w,y+h)]
    if X2-X<2 or Y2-Y<2: return
    r2=random.Random(sem+5);ox,oy=r2.randrange(N),r2.randrange(N);k=4/E*2
    ya,xa=np.arange(Y2-Y),np.arange(X2-X); n=RUIDO[((ya//2*2*k+oy).astype(int)%N)[:,None],((xa//2*2*k+ox).astype(int)%N)[None,:]]
    v=np.linspace(0,1,Y2-Y)[:,None] if lado else .5; s0=np.broadcast_to(f0+(f1-f0)*v**1.4,n.shape).copy(); t=im[Y:Y2,X:X2]
    d=np.minimum(np.minimum(ya[:,None],ya[::-1][:,None]),np.minimum(xa[None,:],xa[::-1][None,:])); borde=d<(2 if min(w,h)>3 else 1)
    s0[borde]=np.maximum(0,(s0[borde]-marco)*1.5)
    q=(n<s0+.03)&~borde; t[q,:3]=[26,54,84]; t[n<s0]=0
def ojos(im,r,E,o):
    x,y,w,h=r; ex,ey,ew,eh=o
    X,Y,X2,Y2=[int(round(v*E)) for v in (x,y,x+w,y+h)]
    gy,gx=np.mgrid[Y:Y2,X:X2]; gx=(gx+.5)/E-x;gy=(gy+.5)/E-y
    for cx in (ex+ew/2,w-ex-ew/2):
        dx=np.maximum(0,np.abs(gx-cx)-ew/2);dy=np.maximum(0,np.abs(gy-(ey+eh/2))-eh/2);d=np.hypot(dx,dy)
        t=im[Y:Y2,X:X2]; ha=np.exp(-(d/min(.75,w*.09))**2)*.8; t[...,:3]=lerp(t[...,:3],c('2f86d6'),ha[...,None]);t[...,3]=np.minimum(t[...,3],255-230*ha)
        q=d<=1e-6; borde=(np.abs(gx-cx)>ew/2-.26)|(np.abs(gy-(ey+eh/2))>eh/2-.26); t[q&borde,:3]=c('9fdcff');t[q&~borde,:3]=c('ffffff');t[q,3]=8
def rects2(cu,b): return {k:v for k,v in rects(cu,b).items()}
def pintar(i,m):
    E=max(1,min(4,512//max(m['tw'],m['th']))); im=np.zeros((m['th']*E,m['tw']*E,4)); ys=[v for b in m['bones'] for cu in b['cubes'] for v in(cu['origin'][1],cu['origin'][1]+cu['size'][1])]; LO,HI=min(ys),max(ys)
    for b in m['bones']:
        for cu in b['cubes']:
            t='luz' if (SOLIDO.get(i) and re.search(SOLIDO[i],b['name'].lower())) or cu.get('luz') else 's'
            y0,y1=cu['origin'][1],cu['origin'][1]+cu['size'][1]; recto=not cu.get('rotation'); mi=DESHACE.search(b['name'].lower())
            alt=lambda q:float(np.clip(1-(q-LO)/((HI-LO)*.34),0,1)) if recto else 0 # cerca del suelo
            for f,r in rects(cu,b).items():
                sem=zlib.crc32(f"{i}{b['name']}{f}{r}".encode()); cara(im,r,E,sem,t)
                if t=='luz' or min(cu['size'])<=1.2 and not mi: continue
                a0,a1=alt(y1),alt(y0); base=.4
                if mi: a0,a1=max(a0,.45),1
                g=lambda q:base+(.93-base)*q
                if f in('up','down'): e=g(a0 if f=='up' else a1); deshacer(im,r,E,sem,e,e,0,.55)
                else: deshacer(im,r,E,sem,g(a0),g(a1),1,.55)
    o=OJOS.get(i,(1,4,2,1)); alt=CAB_ALT.get(i); m['ojos']=[]
    for b in m['bones']:
        for cu in b['cubes']:
            if (cu.get('luz') or (SOLIDO.get(i) and re.search(SOLIDO[i],b['name'].lower()))) and cu['origin'][2]<0: m['ojos'].append([b['name'],[cu['origin'][0]+cu['size'][0]/2,cu['origin'][1]+cu['size'][1]/2,cu['origin'][2]],cu['size'][0]])
    for b in m['bones']:
        nn=b['name'].lower()
        if i=='magma_cube' and nn in('bodycube_2','bodycube_3') and b['cubes']: ojos(im,rects(b['cubes'][0],b)['north'],E,(1,0,2.2,1)); c0=b['cubes'][0]['origin']; m['ojos']+=[] if nn=='bodycube_3' else [[b['name'],[sx*1.9,c0[1]+.5,c0[2]-.2],2.2] for sx in(-1,1)]; continue
        if m.get('manual') or (alt and nn!=alt) or (not alt and not CABEZA.match(nn)) or not b['cubes']: continue
        q=[cu for cu in b['cubes'] if cu['size'][0]>=2] or b['cubes']; cu=b['cubes'][0] if i=='creaking' else max(q,key=lambda z:z['size'][0]*z['size'][1]); R=rects(cu,b)
        if i in('ghast','happy_ghast'): o=tuple(v*R['north'][2]/16 for v in OJOS[i])
        q=(.6,2.4,1.8,1) if i=='wither' and nn!='head1' else o; ojos(im,R['north'],E,q)
        for sx in(1,-1): m['ojos'].append([b['name'],[cu['origin'][0]+cu['size'][0]/2-sx*(cu['size'][0]/2-q[0]-q[2]/2),cu['origin'][1]+cu['size'][1]-q[1]-q[3]/2,cu['origin'][2]-.2],q[2]])
        if i=='creeper':
            x,y,_,_=R['north']
            for (a,bq,w,hh) in ((3,4,2,1),(2,5,4,2),(2,7,1,1),(5,7,1,1)): X=[int(v*E) for v in (x+a,y+bq,x+a+w,y+bq+hh)]; im[X[1]:X[3],X[0]:X[2]]=[1,2,4,255]
        if min(R['north'][2:])<=3 or i in LADO:
            for f in('east','west'):
                x,y,w,hh=R[f]; s=min(1.4,max(.8,w*.25)); px=w*.35 if f=='east' else w*.65-s
                ojo1(im,(x,y,w,hh),E,(px,hh*.28,s,max(.8,min(1.2,hh*.25))))
    Image.fromarray(np.clip(im,0,255).astype('uint8'),'RGBA').save(f'{OUT}/tex/{i}.png',optimize=True)
LADO=('horse','mule','donkey','goat','skeleton_horse','zombie_horse','chicken','sniffer','dolphin','cod','salmon','tropicalfish')
def ojo1(im,r,E,o):
    x,y,w,hh=r; ex,ey,ew,eh=o; X,Y,X2,Y2=[int(round(v*E)) for v in(x,y,x+w,y+hh)]; gy,gx=np.mgrid[Y:Y2,X:X2];gx=(gx+.5)/E-x;gy=(gy+.5)/E-y
    d=np.hypot(np.maximum(0,np.abs(gx-ex-ew/2)-ew/2),np.maximum(0,np.abs(gy-ey-eh/2)-eh/2)); t=im[Y:Y2,X:X2]; ha=np.exp(-(d/min(.6,w*.09))**2)*.8; t[...,:3]=lerp(t[...,:3],c('2f86d6'),ha[...,None]);t[...,3]=np.minimum(t[...,3],255-230*ha); q=d<=1e-6; t[q]=[225,245,255,8]
def OCU(i,n):
    n=n.lower()
    if i=='warden' and 'tendril' in n: return True # sus cuernos los reemplazan
    if i in('villager_v2','wandering_trader') and n in('leftarm','rightarm'): return True
    if i in MOSTRAR and re.search(MOSTRAR[i],n): return False
    return bool(OCULTA.match(n))
# modelos propios: cada cara recibe su lugar en la lámina
PROP=json.loads(subprocess.check_output(['node','--input-type=module','-e','import {MODELS,FIT} from "'+RAIZ+'/tools/models.mjs";console.log(JSON.stringify({m:MODELS,f:FIT}))']))
def H_(n,par,pv,*q): return dict(name=n,parent=par,pivot=pv,cubes=[dict(o=a[0],s=a[1],m=a[2] if len(a)>2 else 'd') for a in q])
MANUAL={'sheep':[H_('root',None,[0,0,0]),H_('body','root',[0,18,0],([-5.7,10.3,-9.7],[11.4,9.4,19.4])),H_('head','root',[0,18,-8],([-3,16,-14],[6,6,8]),([-3.6,17.4,-12.6],[7.2,5.2,7.2]),([-2.8,18.4,-14.06],[1.8,1,.2],'e'),([1,18.4,-14.06],[1.8,1,.2],'e')),
 *[H_(f'leg{k}','root',[x,12,z],([x-2,0,z-2],[4,12,4]),([x-2.5,6,z-2.5],[5,6,5])) for k,(x,z) in enumerate([(3,7),(-3,7),(3,-5),(-3,-5)])]],
 'snow_golem':[H_('root',None,[0,0,0]),H_('piece2','root',[0,0,0],([-6,0,-6],[12,12,12])),H_('body','piece2',[0,11,0],([-5,11,-5],[10,10,10])),H_('head','body',[0,20,0],([-4,20,-4],[8,8,8]),([-3,23.6,-4.08],[2,1.5,.2],'e'),([1,23.6,-4.08],[2,1.5,.2],'e')),H_('rightarm','body',[-4,18,0],([-16,17,-1],[12,2,2])),H_('leftarm','body',[4,18,0],([4,17,-1],[12,2,2]))]}
def ord_(): 
    q=[H_('root',None,[0,0,0]),H_('body','root',[0,42,0],([-4,30,-2],[8,12,4])),H_('head','body',[0,42,0],([-4,42,-4],[8,8,8]),([-4,45,-4.08],[3,1,.2],'e'),([1,45,-4.08],[3,1,.2],'e'))]
    for n,x,t in(('rightarm',-5,0),('leftarm',5,0),('rightleg',-2,1),('leftleg',2,1)): q.append(H_(n,'root' if t else 'body',[x,30 if t else 40,0],([x-1,0 if t else 12,-1],[2,30,2])))
    return q
def guard():
    q=[H_('root',None,[0,0,0]),H_('body','root',[0,8,0],([-6,2,-8],[12,12,16]),([-8,2,-6],[2,12,12]),([6,2,-6],[2,12,12]),([-6,14,-6],[12,2,12]),([-6,0,-6],[12,2,12])),H_('eye','body',[0,8,-8],([-1.5,6.5,-8.4],[3,3,1],'e'),([-3,9.6,-8.1],[6,.7,.3]),([-3,5.7,-8.1],[6,.7,.3])),
     H_('tail','body',[0,8,8],([-2,6,8],[4,4,8])),H_('tail2','tail',[0,8,16],([-1.5,6.5,16],[3,3,7])),H_('tail3','tail2',[0,8,23],([-1,7,23],[2,2,6]),([0,3.5,26],[.6,9,9]))]
    for k,(p,r) in enumerate([([0,16,7],[-45,0,0]),([0,16,-7],[45,0,0]),([7,16,0],[0,0,-45]),([-7,16,0],[0,0,45]),([0,0,7],[-135,0,0]),([0,0,-7],[135,0,0]),([7,0,0],[0,0,-135]),([-7,0,0],[0,0,135]),([7,8,-7],[90,45,0]),([-7,8,-7],[90,-45,0]),([7,8,7],[-90,-45,0]),([-7,8,7],[-90,45,0])]):
        b=H_(f'pua{k}','body',p,([p[0]-1,p[1]-1,p[2]-1],[2,8,2])); b['rot']=r; q.append(b)
    return q
def blz():
    q=[H_('root',None,[0,0,0]),H_('head','root',[0,24,0],([-4,20,-4],[8,8,8]),([-3,23.4,-4.08],[2,1.2,.2],'e'),([1,23.4,-4.08],[2,1.2,.2],'e'))]
    for a,(r,y) in enumerate(((9,16),(7,9),(5,1))):
        c=[]
        for k in range(4): t=(k*90+a*30)*math.pi/180; c.append(([math.cos(t)*r-1,y+(k%2),math.sin(t)*r-1],[2,8,2]))
        q.append(H_(f'spin{a}','root',[0,16,0],*c))
    return q
MANUAL.update(enderman=ord_(),guardian=guard(),elder_guardian=guard(),blaze=blz())
def propio(i):
    M=MANUAL.get(i) or PROP['m'][i]; o=[]
    for b in M:
        r=b.get('rot') or [(b.get('rotation') or [0,0,0])[0],-(b.get('rotation') or [0,0,0])[1],-(b.get('rotation') or [0,0,0])[2]]
        o.append(dict(name=b['name'],parent=b.get('parent') or None,pivot=b['pivot'],rot=r,cubes=[dict(origin=q['o'],size=q['s'],inflate=0,luz=q['m']=='e') for q in b['cubes']]))
    return dict(bones=o,manual=1)
def hornear(i):
    m=mob(i); o=[]
    for b in m['bones']:
        n=b['name'].lower(); oc=OCU(i,b['name']) or b['hide']
        o.append(dict(name=n,parent=b['parent'],pivot=b['pivot'],rot=[x+y for x,y in zip(b['rot'],b['dr'])],cubes=[] if oc else [dict(origin=c['origin'],size=c['size'],inflate=c.get('inflate',b['inflate']) or 0,**({'rotation':c['rotation'],'pivot':c.get('pivot') or [x+y/2 for x,y in zip(c['origin'],c['size'])]} if any(c.get('rotation',[0])) else {})) for c in b['cubes']]))
    for b,s0 in zip(o,m['bones']): # la pose inicial gira solo los cubos, no a los huesos hijos
        if any(s0['bind']):
            for c in b['cubes']: c['rotation']=s0['bind']; c['pivot']=b['pivot']
    if i in('cat','ocelot'):
        for b in o:
            if b['name']=='tail1': b['rot']=[50,0,0]
            if b['name']=='tail2': b['rot']=[45,0,0]; b['pivot']=[0,1,8]; b['cubes'][0]['origin']=[-.5,-7,8]
    if i=='rabbit':
        for b in o:
            if b['name'].startswith('ear') or b['name']=='nose': b['parent']='head'
    K={b['name'] for b in o}
    for b in o:
        if b['parent'] not in K: b['parent']=None
    # raíz común: mueve el cuerpo entero al surgir, arrodillarse o hundirse
    ro=[b for b in o if not b['parent']]
    if len(ro)>1 or ro[0]['name']!='root' or ro[0]['cubes']:
        for b in o:
            if b['name']=='root': b['name']='root0'
            if b['parent']=='root': b['parent']='root0'
            if not b['parent']: b['parent']='root'
        o.insert(0,dict(name='root',parent=None,pivot=[0,0,0],rot=[0,0,0],cubes=[]))
    return dict(bones=o)
def empacar(m):
    F=[]
    for b in m['bones']:
        for q in b['cubes']:
            w,hh,d=q['size']; q['uv']={}
            for f,(a,z) in dict(north=(w,hh),south=(w,hh),east=(d,hh),west=(d,hh),up=(w,d),down=(w,d)).items():
                if min(a,z)<=0: continue
                F.append((q,f,max(1,math.ceil(a)),max(1,math.ceil(z))))
    F.sort(key=lambda t:(-t[3],-t[2])); ar=sum(a*z for *_,a,z in F); W=64
    while W*W<ar*1.1: W*=2
    while 1:
        x=y=r=0; M={}
        for q,f,a,z in F:
            if x+a>W: x=0;y+=r;r=0
            M[id(q),f]=(x,y);x+=a;r=max(r,z)
        if y+r<=W: break
        W*=2
    H=W//2 if y+r<=W//2 else W
    for q,f,a,z in F: q['uv'][f]={'uv':list(M[id(q),f]),'uv_size':[a,z]}
    m['tw'],m['th']=W,H
if __name__=='__main__':
    T={}
    for i in MOB:
        m=propio(i) if i in PROPIO else hornear(i); empacar(m); pintar(i,m)
        for b in m['bones']:
            for cu in b['cubes']: cu['r']=rects(cu,b); cu['inf']=cu['inflate']
            b['dr']=b['dp']=[0,0,0]
        T[i]=m
    json.dump(T,open(OUT+'/modelos.json','w')); print(len(T),sum(os.path.getsize(f) for f in glob.glob(OUT+'/tex/*.png'))//1024,'KB')
