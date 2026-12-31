"""Genera las animaciones de cada sombra según sus huesos."""
import json,re,math
import os; S=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','arte'); M=json.load(open(S+'/modelos.json'))
A={}; L='query.life_time'; D='query.modified_distance_moved'; V='query.modified_move_speed'
VUELA={'phantom','bee','vex','allay','ghast','happy_ghast','blaze','wither','ender_dragon','parrot','bat','breeze'}
NADA={'cod','salmon','tropicalfish','pufferfish','dolphin','squid','glow_squid','tadpole','guardian','elder_guardian','nautilus','zombie_nautilus','axolotl','turtle'}
f=lambda v:round(v,3)
def arbol(m): 
    N={b['name']:b for b in m['bones']}
    return N
def tam(m):
    lo,hi=1e9,-1e9
    for b in m['bones']:
        for c in b['cubes']:
            if any(c.get('rotation',[0])):
                y,z=c['pivot'][1],c['pivot'][2]; z0,z1=c['origin'][2],c['origin'][2]+c['size'][2]; y0,y1=c['origin'][1],c['origin'][1]+c['size'][1]
                if abs(c['rotation'][0])>45: q=[y+(z0-z),y+(z1-z),y-(z0-z),y-(z1-z)][:2]; lo=min(lo,*q);hi=max(hi,*q);continue
            lo=min(lo,c['origin'][1]);hi=max(hi,c['origin'][1]+c['size'][1])
    return lo,hi
INFO={}
for i,m in M.items():
    N=arbol(m); B={}; K={}; U={}; AT={}
    R=lambda n,x=0,y=0,z=0:B.setdefault(n,{}).__setitem__('rotation',[x,y,z])
    lo,hi=tam(m); low=lambda n:n.lower()
    leg=[n for n in N if re.search(r'leg|foot|haunch',low(n)) and not re.search('legr2',low(n))]
    tops=[n for n in leg if not (N[n]['parent'] in leg)]
    arm=[n for n in N if re.fullmatch(r'(right|left)_?arm|arm[01]',low(n)) and N[n]['cubes'] is not None]
    if i in('axolotl','turtle','frog'): tops=[n for n in N if re.search(r'leg|_arm',low(n))]; arm=[]
    head=[n for n in N if re.fullmatch(r'head|head1',low(n))]
    spider=i in('spider','cave_spider'); bip=len(tops)==2 and arm
    largo=max([N[n]['pivot'][1] for n in tops],default=0)
    def lado(n): p=N[n]['pivot']; x=p[0] or (N[n]['cubes'] and N[n]['cubes'][0]['origin'][0]+N[n]['cubes'][0]['size'][0]/2) or 0; return x
    zs=[N[n]['pivot'][2] for n in tops]; zm=(min(zs)+max(zs))/2 if zs else 0
    if spider:
        for k in range(8):
            n=f'leg{k}'; s=-1 if lado(n)<0 else 1; ph=(k//2)*90+(0 if s<0 else 180)
            R(n,0,f'math.cos({D} * 76.0 + {ph}) * 20.0 * {V}',f'{-s} * math.abs(math.sin({D} * 76.0 + {ph})) * -20.0 * {V}')
    else:
        amp=(45 if bip else 40) if largo>7 else 55
        for n in tops:
            fr=N[n]['pivot'][2]<zm-1; ph=0 if (lado(n)>0)!=fr else 180
            if len(tops)==6: ph={0:0,1:120,2:240}[0 if N[n]['pivot'][2]<zm-3 else 2 if N[n]['pivot'][2]>zm+3 else 1]+(180 if lado(n)>0 else 0)
            R(n,f'math.cos({D} * {38.17 if largo>7 else 60} + {ph}) * {amp}.0 * {V}')
    for n in arm:
        s=-1 if lado(n)<0 else 1; ph=180 if s>0 else 0; big=i in('iron_golem','warden')
        R(n,f'math.cos({D} * 38.17 + {ph}) * 35.0 * {V} + math.sin({L} * 77 + {ph}) * 2.0' ,0,f'{-s} * (3.0 + math.cos({L} * 103) * 2.5)' if not big else 0)
        if i=='snow_golem': R(n,0,f'math.sin({L} * 90 + {ph}) * 8.0',f'{s*18} + math.sin({L} * 120 + {ph}) * 6.0')
        AT[n]={'rotation':['math.sin(variable.attack_time * 180.0) * -105.0','math.sin(variable.attack_time * 180.0) * %d.0'%(20*s),0]}
    for n in head:
        R(n,'math.clamp(query.target_x_rotation, -35, 35)','math.clamp(query.target_y_rotation, -50, 50)')
        AT.setdefault(n,{'rotation':['math.sin(variable.attack_time * 180.0) * %d.0'%(14 if arm else 28),0,0],**({} if arm else {'position':[0,0,'math.sin(variable.attack_time * 180.0) * -3.0']})})
    for n in N:
        l=low(n); s=-1 if lado(n)<0 else 1
        if re.search('wing',l) and i not in('chicken',):
            sp,am=(1400,45) if i in('bee','bat','vex','allay','parrot') else (180,16)
            pos=N[n]['parent'] and 'wing' in N[n]['parent'].lower()
            if i=='vex' or i=='allay': R(n,0,f'{s} * (20.0 + math.sin({L} * 900) * 25.0)')
            elif i=='parrot': R(n,0,0,f'{-s} * (12.0 + math.sin({L} * 300) * 10.0)')
            elif i=='bat': R(n,0,f'{s} * math.sin({L} * 1000{" - 50" if pos else ""}) * 35.0')
            else: R(n,0,0,f'{s} * math.sin({L} * {sp}{" - 60" if pos else ""}) * {am}.0')
        elif re.search('tentac',l): k=int(re.findall(r'\d+',l)[0]); R(n,f'math.sin({L} * 150 + {k*50%360}) * 12.0 + {6 if "ghast" in i else 0}',0,f'math.cos({L} * 120 + {k*70%360}) * 6.0')
        elif re.search('^tail|tailfin|tail_fin|body_back',l) and n not in B:
            if i in NADA: R(n,0 if i!='dolphin' else f'math.sin({L} * 360) * 12.0',f'math.sin({L} * 420 {"- 50" if l[-1] in "2n" else "+ 0"}) * 18.0' if i!='dolphin' else 0)
            else: R(n,f'math.cos({L} * 100) * 3.0',f'math.sin({L} * 160) * 8.0')
        elif re.search('fin$|gills',l): R(n,0,f'math.sin({L} * 300 + {90 if s>0 else 0}) * 12.0',0)
        elif re.fullmatch(r'spin\d',l): k=int(l[-1]); R(n,0,f'{L} * {[200,-260,320][k]}'); B[n]['position']=[0,f'math.sin({L} * 120 + {k*70}) * 1.3',0]
        elif i=='breeze' and l.startswith('tornado'): R(n,0,f'{L} * {260 if "mid" in l else -340 if "top" in l else 420}')
        elif i=='breeze' and l=='rods': R(n,0,f'{L} * 300')
        elif re.fullmatch(r'(body)?part_\d|bodylayer_\d|section_\d',l) and l[-1]!='2': k=int(l[-1]); R(n,0,f'math.sin({L} * 500 + {k*45}) * 6.0'); B[n]['position']=[f'math.sin({L} * 500 + {k*45}) * 0.4',0,0]
        elif re.fullmatch(r'ear.*|(left|right)_?ear',l): R(n,f'math.sin({L} * 90) * 3.0')
        elif re.fullmatch('pua.*',l): B[n]={'scale':[1,f'1.0 + math.sin({L} * 90) * 0.12',1]}
        elif l=='lid' : B[n]={'position':[0,f'1.0 + math.sin({L} * 80) * 1.0',0]}
    # respiración y flote
    bod=next((n for n in N if low(n) in('body','upperbody','upperbodypart1')),None)
    if i in VUELA or i in('guardian','elder_guardian'): B.setdefault('root',{})['position']=[0,f'math.sin({L} * 120) * 1.0',0]
    if i in('slime','magma_cube','sulfur_cube'): B['root']={'scale':[f'1.0 - math.sin({L} * 200) * 0.05',f'1.0 + math.sin({L} * 200) * 0.08',f'1.0 - math.sin({L} * 200) * 0.05']}
    if not arm and not head: AT['root']={'position':[0,'math.sin(variable.attack_time * 180.0) * 2.0','math.sin(variable.attack_time * 180.0) * -5.0']}
    if len(arm)==0 and tops and not spider: AT['root']={'position':[0,0,'math.sin(variable.attack_time * 180.0) * -3.0']}
    # ── Surgir: 1.5 s. Primero los brazos, luego el cuerpo; la cabeza se alza al final. ──
    H=hi+3; a={'root':{'position':{'0.0':[0,f(-H),0],'0.35':[0,f(-H),0],'0.65':[0,f(-H*.72),0],'0.95':[0,f(-H*.38),0],'1.1':[0,f(-H*.33),0],'1.4':[0,.6,0],'1.55':[0,0,0]}}}
    for n in arm:
        s=-1 if lado(n)<0 else 1; a[n]={'rotation':{'0.0':[-178,0,s*6],'0.65':[-172,0,s*14],'0.95':[-95,s*-14,s*10],'1.1':[-60,s*-20,s*14],'1.4':[-12,0,0],'1.55':[0,0,0]}}
    for n in head: a[n]={'rotation':{'0.0':[38,0,0],'1.0':[38,0,0],'1.4':[-8,0,0],'1.55':[0,0,0]}}
    if not arm: a['root']['rotation']={'0.0':[-32,0,0],'0.65':[-28,0,0],'1.1':[-10,0,0],'1.4':[0,0,0]}
    if i in('warden','wither','ender_dragon','elder_guardian'): # Surgir de jefe: 4 s. Una mano, la otra, trepa, se yergue y ruge.
        j={'root':{'position':{'0.0':[0,f(-H-6),0],'0.9':[0,f(-H-6),0],'1.35':[0,f(-H*.66),0],'2.0':[0,f(-H*.6),0],'2.45':[0,f(-H*.36),0],'2.65':[0,f(-H*.38),0],'3.05':[0,f(-H*.06),0],'3.25':[0,0,0],'3.4':[0,1,0],'3.9':[0,1,0],'4.1':[0,0,0]},'rotation':{'0.0':[0,0,0],'1.35':[6,0,-6],'2.0':[10,0,6],'2.45':[20,0,-4],'2.65':[20,0,3],'3.05':[12,0,0],'3.3':[-4,0,0],'3.9':[-4,0,0],'4.1':[0,0,0]}}}
        for n in arm:
            s=-1 if lado(n)<0 else 1; d=0 if s>0 else .5; k=lambda t:f'{t+d:.2f}'
            j[n]={'rotation':{'0.0':[-176,0,s*8],k(1.0):[-176,0,s*8],k(1.3):[-172,0,s*16],k(1.5):[-88,s*-16,s*16],'2.45':[-62,s*-20,s*22],'2.65':[-66,s*-20,s*22],'3.05':[-26,0,s*-14],'3.3':[-24,0,s*-52],'3.9':[-28,0,s*-58],'4.1':[0,0,0]}}
        for n in ('head','head1','head2','head3'):
            if n in N: j[n]={'rotation':{'0.0':[40,0,0],'2.65':[36,0,0],'3.05':[24,0,0],'3.35':[-34,0,0],'3.5':[-28,0,5],'3.65':[-34,0,-5],'3.8':[-28,0,4],'3.9':[-32,0,0],'4.1':[0,0,0]}}
        if i=='ender_dragon':
            for n,s in(('wing_l',1),('wing_r',-1)): j[n]={'rotation':{'0.0':[0,0,s*-78],'2.0':[0,0,s*-78],'2.45':[0,0,s*-30],'2.75':[0,0,s*-62],'3.3':[0,0,s*-38],'3.55':[0,0,s*16],'3.9':[0,0,s*-20],'4.1':[0,0,0]}}
            for n,s in(('wing_l2',1),('wing_r2',-1)): j[n]={'rotation':{'0.0':[0,0,s*130],'2.0':[0,0,s*130],'3.0':[0,0,s*90],'3.4':[0,0,s*8],'4.1':[0,0,0]}}
        A['animation.umbral.surgir_jefe.'+i]={'loop':'hold_on_last_frame','animation_length':4.1,'bones':j}
    # ── Hundirse: 0.7 s ──
    h2={'root':{'position':{'0.0':[0,0,0],'0.15':[0,.8,0],'0.7':[0,f(-H),0]}}}
    for n in head: h2[n]={'rotation':{'0.0':[0,0,0],'0.3':[30,0,0]}}
    # ── Reverencia ──
    r={}; def_=lambda n,x=0,y=0,z=0:r.setdefault(n,{}).__setitem__('rotation',{'0.0':[0,0,0],'0.45':[f(x),f(y),f(z)]}); baja=0
    if bip:
        lar=largo; q=52; baja=lar*(1-math.cos(math.radians(q)))
        if lar<8: q=66; baja=lar*(1-math.cos(math.radians(q)))
        for n in tops: def_(n,-q if lado(n)<0 else q+14,0,0)
        for n in arm: 
            s=-1 if lado(n)<0 else 1; def_(n,-42 if s<0 else 16,0,-s*-0 + (8 if s<0 else -10))
        for n in head: def_(n,24)
    elif len(tops)==4:
        q=42; baja=largo*(1-math.cos(math.radians(q)))*.95
        for n in tops: def_(n,-q if N[n]['pivot'][2]<zm else q)
        for n in head: def_(n,24)
    elif spider: 
        baja=3.0
        for n in head: def_(n,20)
        for k in range(8): n=f'leg{k}'; def_(n,0,0,(-1 if lado(n)<0 else 1)*-16)
    else:
        baja=0 if lo>1 else 1
        for n in head: def_(n,30)
        if not head: def_('root',16)
    r.setdefault('root',{})['position']={'0.0':[0,0,0],'0.45':[0,f(-baja),0]}
    P='animation.umbral.'
    A[P+'base.'+i]={'loop':True,'bones':B}; A[P+'ataque.'+i]={'loop':True,'bones':AT}
    A[P+'surgir.'+i]={'loop':'hold_on_last_frame','animation_length':1.55,'bones':a}; A[P+'hundir.'+i]={'loop':'hold_on_last_frame','animation_length':0.7,'bones':h2}
    A[P+'reverencia.'+i]={'loop':'hold_on_last_frame','animation_length':0.45,'bones':r}
    INFO[i]={'alto':f(hi),'bajo':f(lo),'legs':len(tops),'arms':len(arm),'head':head,'vac':[n for n in N if n not in B and n not in('root',bod)][:6]}
json.dump(A,open(S+'/anim.json','w')); json.dump(INFO,open(S+'/info.json','w'))
print(' '.join(f"{k}:{v['alto']:g}/{v['legs']}{v['arms']}{len(v['head'])}" for k,v in INFO.items()))
