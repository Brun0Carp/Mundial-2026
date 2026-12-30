"""Lee las formas base oficiales de Mojang para creadores (bedrock-samples) y las normaliza."""
import json,re,glob,os,sys
RAIZ=os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..')); ARTE=RAIZ+'/arte'
NEW=os.environ['MUESTRAS_NUEVAS']; OLD=os.environ['MUESTRAS_1_21_90'] # carpetas resource_pack de github.com/Mojang/bedrock-samples
def load(p):
    t=open(p,encoding='utf-8-sig').read(); o=[];i=0;q=False
    while i<len(t):
        c=t[i]
        if q:
            o.append(c)
            if c=='\\': o.append(t[i+1]); i+=1
            elif c=='"': q=False
        elif c=='"': q=True;o.append(c)
        elif t[i:i+2]=='//':
            while i<len(t) and t[i]!='\n': i+=1
            continue
        elif t[i:i+2]=='/*': i=t.index('*/',i)+2; continue
        else: o.append(c)
        i+=1
    return json.loads(re.sub(r',(\s*[}\]])',r'\1',''.join(o)))
def geos(R):
    G={}
    for f in glob.glob(R+'/models/**/*.json',recursive=True):
        d=load(f)
        for k,v in d.items():
            if k.startswith('geometry.'):
                n,_,p=k.partition(':'); G[n]={'parent':p or None,'bones':v.get('bones',[]),'tw':v.get('texturewidth'),'th':v.get('textureheight')}
        for g in d.get('minecraft:geometry',[]):
            e=g['description']; n,_,p=e['identifier'].partition(':'); G[n]={'parent':p or None,'bones':g.get('bones',[]),'tw':e.get('texture_width'),'th':e.get('texture_height'),'nf':1}
    return G
def ents(R):
    E={}
    for f in glob.glob(R+'/entity/*.json'):
        d=load(f)['minecraft:client_entity']; e=d['description']; k=e['identifier'].split(':')[1]
        v=e.get('min_engine_version','0'); 
        if k not in E or [int(x) for x in v.split('.')]>[int(x) for x in E[k].get('min_engine_version','0').split('.')]: E[k]=e
    return E
def anims(R,sub='animations',key='animations'):
    A={}
    for f in glob.glob(R+'/'+sub+'/**/*.json',recursive=True): A.update(load(f).get(key,{}))
    return A

A,B=ents(NEW),ents(OLD);g,h=geos(NEW),geos(OLD);an,ao=anims(NEW),anims(OLD)
import subprocess,math,copy
MOB=json.loads(subprocess.check_output(['node','--input-type=module','-e','import {MOBS} from "'+RAIZ+'/BP/scripts/mobs.js";console.log(JSON.stringify(MOBS))']))
SUB={'frostbite':'zombie','parched':'skeleton','camel_husk':'camel','villager_v2':'evocation_illager','wandering_trader':'evocation_illager'}
PROPIO=['ender_dragon','sheep','snow_golem','enderman','guardian','elder_guardian','blaze']
GEO={'pufferfish':'geometry.pufferfish.large.v1.8'}
ACOSTAR={'cat','ocelot','polar_bear','fox','llama','trader_llama'}
def res(G,n):
    ch=[];x=n
    while x: ch.append(x);x=G[x]['parent']
    B={};tw=th=None
    for x in reversed(ch):
        tw=G[x]['tw'] or tw;th=G[x]['th'] or th
        for b in G[x]['bones']:
            k=b['name'].lower()
            if k in B: 
                nb=dict(B[k]);
                for a,v in b.items(): nb[a]=v if a!='cubes' or b.get('reset') else (nb.get('cubes',[])+v if False else v)
                B[k]=nb
            else: B[k]=dict(b)
    nf=any(G[x].get('nf') for x in ch)
    out=[]
    for k,b in B.items():
        out.append(dict(name=b['name'],parent=(b.get('parent') or '').lower() or None,pivot=b.get('pivot',[0,0,0]),rot=b.get('rotation') or [0,0,0],bind=b.get('bind_pose_rotation') or [0,0,0],mirror=b.get('mirror',False),hide=b.get('neverRender',False),inflate=b.get('inflate',0),cubes=b.get('cubes',[])))
    return out,int(tw or 64),int(th or (32 if not nf else 64))
def rects(c,b):
    u=c.get('uv',[0,0]);w,h,d=[math.floor(x) for x in c['size']]
    if isinstance(u,dict): return {f:(*v['uv'],*v.get('uv_size',[0,0])) for f,v in u.items()}
    x,y=u
    return dict(up=(x+d,y,w,d),down=(x+d+w,y,w,d),east=(x,y+d,d,h),north=(x+d,y+d,w,h),west=(x+d+w,y+d,d,h),south=(x+2*d+w,y+d,w,h))
def ev(x,bind=0,Qv={}):
    if isinstance(x,(int,float)): return x
    s=re.sub(r'(variable|v)\.[a-z_0-9.]+','0',x.lower()).replace('this','('+str(bind)+')');s=re.sub(r'\b(q|query)\.',r'query.',s);s=re.sub(r'(query|variable|v|temp|t)\.[a-z_0-9]+(\([^)]*\))?',lambda m:str(Qv.get(m[0],0)),s)
    s=s.replace('math.clamp','CL').replace('math.','M_').replace('!','not ').replace('&&',' and ').replace('||',' or ')
    s=re.sub(r'(.+?)\?(.+?):(.+)',r'((\2) if (\1) else (\3))',s)
    r=math.radians
    return float(eval(s,{'M_sin':lambda a:math.sin(r(a)),'M_cos':lambda a:math.cos(r(a)),'M_abs':abs,'M_pi':math.pi,'M_mod':math.fmod,'M_min':min,'M_max':max,'M_lerp':lambda a,b,t:a+(b-a)*t,'M_floor':math.floor,'M_pow':pow,'M_sqrt':math.sqrt,'M_exp':math.exp,'CL':lambda v,a,b:max(a,min(b,v))}))
POSE={'phantom':['animation.phantom.base_pose'],'zombie_villager_v2':[],'spider':['animation.spider.default_leg_pose'],'cave_spider':['animation.spider.default_leg_pose'],'guardian':['animation.guardian.setup','animation.guardian.spikes'],'elder_guardian':['animation.guardian.setup','animation.guardian.spikes'],'wither':['animation.wither_boss.move'],'blaze':['animation.blaze.move'],'fox':['animation.fox.setup'],'snow_golem':['animation.snowgolem.move.v1.8'],'witch':['animation.villager.general'],'villager_v2':['animation.villager.general'],'wandering_trader':['animation.villager.general'],'evocation_illager':['animation.evoker.general'],'vindicator':[],'parrot':['animation.parrot.base'],'squid':['animation.squid.move'],'wolf':['animation.wolf.setup'],'cow':['animation.cow.setup'],'mooshroom':['animation.mooshroom.setup'],'pig':['animation.pig.setup'],'sheep':['animation.sheep.setup'],'llama':['animation.llama.setup'],'trader_llama':['animation.llama.setup'],'rabbit':['animation.rabbit.move'],'chicken':[],'bat':[],'ghast':['animation.ghast.move'],'silverfish':['animation.silverfish.move'],'endermite':['animation.endermite.move'],'bee':['animation.bee.flying'],'turtle':['animation.turtle.general']}
def mob(i,G=None):
    k=SUB.get(i,i); G=G or (h if k in B else g); e=B.get(k) or A[k]; gn=GEO.get(i) or e['geometry'].get('default') or list(e['geometry'].values())[0]
    bones,tw,th=res(G,gn)
    D={b['name'].lower():b for b in bones}
    for b in bones: b['dr']=[0,0,0];b['dp']=[0,0,0]
    for a in POSE.get(i,[]):
        A2=ao.get(a) or ao.get(a+'.v1.0')
        for bn,m in A2['bones'].items():
            b=D.get(bn.lower()); v=m.get('rotation')
            if not b or v is None or isinstance(v,dict): continue
            if any(b['rot']) or any(b['bind']) or any(cu.get('rotation') for cu in b['cubes']): continue
            v=v if isinstance(v,list) else [v]*3
            b['dr']=[round(ev(x),3) for x in v]
    if i in ACOSTAR: D['body']['bind']=[90,0,0]
    return dict(geo=gn,tw=tw,th=th,bones=bones,ent=k)
