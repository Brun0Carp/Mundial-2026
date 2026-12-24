#!/usr/bin/env python3
"""Arma los paquetes y el archivo Grimorios.mcaddon.  Uso: python3 generar.py"""
import json, shutil, uuid, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
from datos import G
from arte import textura, geometria, estrella, simbolo
import efectos
from vista import render, pose
A=Path(__file__).parent; OUT=A/"build"; BP=OUT/"Grimorios_BP"; RP=OUT/"Grimorios_RP"
VERSION="0.4"            # la que ve el jugador
VER=[1,4,0]              # interna: siempre debe subir (0.5 -> [1,5,0]) para que Minecraft reemplace la anterior
MIN=[1,21,90]
shutil.rmtree(OUT,ignore_errors=True)
def J(p,o): p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps(o,ensure_ascii=False,indent=1),"utf-8")
U=lambda k:str(uuid.uuid5(uuid.NAMESPACE_URL,"grimorios-estelares/"+k))
RAREZA={3:"common",4:"rare",5:"epic"}; TONO=dict(fuego="§6",agua="§9",tierra="§6",viento="§a",tormenta="§e",luz="§e",antimagia="§8",gravedad="§5",sangre="§4",hueso="§f")

# --- manifiestos ---
J(BP/"manifest.json",{"format_version":2,"header":{"name":f"Grimorios Estelares v{VERSION}","description":"10 grimorios 3D con 40 hechizos (comportamiento)","uuid":U("bp"),"version":VER,"min_engine_version":MIN},
 "modules":[{"type":"data","uuid":U("bpd"),"version":VER},{"type":"script","language":"javascript","entry":"scripts/main.js","uuid":U("bps"),"version":VER}],
 "dependencies":[{"uuid":U("rp"),"version":VER},{"module_name":"@minecraft/server","version":"2.0.0"},{"module_name":"@minecraft/server-ui","version":"2.0.0"}]})
J(RP/"manifest.json",{"format_version":2,"header":{"name":f"Grimorios Estelares v{VERSION} (recursos)","description":"Modelos, texturas y animaciones","uuid":U("rp"),"version":VER,"min_engine_version":MIN},
 "modules":[{"type":"resources","uuid":U("rpd"),"version":VER}],
 "dependencies":[{"uuid":U("bp"),"version":VER}]})
# --- objetos ---
def item(i,rareza,stack,nombre):
    J(BP/f"items/{i}.json",{"format_version":"1.21.90","minecraft:item":{"description":{"identifier":f"grim:{i}","menu_category":{"category":"equipment"}},
      "components":{"minecraft:icon":f"grim_{i}","minecraft:max_stack_size":stack,"minecraft:display_name":{"value":nombre},"minecraft:rarity":rareza}}})
textos={"entity.grim:libro.name":"Grimorio"}; iconos={}
libros={}
(RP/"textures/entity").mkdir(parents=True); (RP/"textures/items").mkdir(parents=True); (RP/"textures/particle").mkdir(parents=True)
geos={g[0]:geometria(g) for g in G}
def icono(tex,n):
    # el icono solo lleva el libro, sin los fragmentos que flotan
    g={**geos[n],"bones":[b for b in geos[n]["bones"] if b["name"]!="orbita" and "glifo" not in b["name"]]}
    im=render(g,tex,pose(0,giro=16),W=300,H=300,dist=34,fondo=(0,0,0,0),S=1); im=im.crop(im.getbbox())
    s=max(im.size); q=Image.new("RGBA",(s,s)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); return q.resize((32,32),Image.BOX)
for i,g in enumerate(G):
    k,nom,n,col,*_=g; tex=textura(g); tex.save(RP/f"textures/entity/grim_{k}.png",optimize=True)
    ic=icono(tex,k); ic.putalpha(ic.getchannel("A").point(lambda v:255 if v>110 else 0)); ic.save(RP/f"textures/items/grim_{k}.png")
    efectos.textura_fx(g).save(RP/f"textures/entity/grim_fx_{k}.png",optimize=True)
    for j,sm in enumerate(g[6],1):    # iconos del menu
        im=Image.new("RGBA",(208,208),(0,0,0,0)); ImageDraw.Draw(im).rounded_rectangle((2,2,205,205),30,fill=tuple(c//5+14 for c in col)+(255,),outline=col+(255,),width=6); q=simbolo(sm,tuple((c+255)//2 for c in col)).resize((180,180)); im.paste(q,(14,14),q)
        (RP/"textures/ui/grim").mkdir(parents=True,exist_ok=True); im.resize((64,64),Image.LANCZOS).save(RP/f"textures/ui/grim/{k}{j}.png")
    item(k,RAREZA[n],1,nom); iconos[f"grim_{k}"]={"textures":f"textures/items/grim_{k}"};
    libros[k]={"i":i,"nombre":nom,"estrella":n,"color":[round(c/255,2) for c in col],"tono":TONO[k]}
gs=("grimorios","",4,(120,230,255),(96,44,128),(240,196,84),["orbe"]*4)   # libro cerrado
geos["grimorios"]=geometria(gs); ic=icono(textura(gs),"grimorios"); ic.putalpha(ic.getchannel("A").point(lambda v:255 if v>110 else 0))
ic.save(RP/"textures/items/grim_grimorios.png"); iconos["grim_grimorios"]={"textures":"textures/items/grim_grimorios"}; item("grimorios","uncommon",16,"Grimorios")
J(RP/"textures/item_texture.json",{"resource_pack_name":"grimorios","texture_name":"atlas.items","texture_data":iconos})
J(BP/"recipes/grimorios.json",{"format_version":"1.20.10","minecraft:recipe_shaped":{"description":{"identifier":"grim:grimorios"},"tags":["crafting_table"],"unlock":[{"item":"minecraft:book"}],
  "pattern":["ALA","LBL","ADA"],"key":{"A":{"item":"minecraft:amethyst_shard"},"L":{"item":"minecraft:lapis_lazuli"},"B":{"item":"minecraft:book"},"D":{"item":"minecraft:diamond"}},"result":{"item":"grim:grimorios"}}})
# --- entidad del libro flotante ---
prop=lambda t,df,**k:{"type":t,"default":df,"client_sync":True,**k}
J(BP/"entities/libro.json",{"format_version":"1.21.90","minecraft:entity":{"description":{"identifier":"grim:libro","is_spawnable":False,"is_summonable":True,
  "properties":{"grim:elemento":prop("int",0,range=[0,9]),"grim:pagina":prop("int",1,range=[1,4]),"grim:abierto":prop("bool",False),"grim:lanza":prop("bool",False),"grim:inclina":prop("float",0.0,range=[-90.0,90.0]),"grim:tam":prop("float",1.0,range=[0.1,3.0])}},
  "components":{"minecraft:type_family":{"family":["grimorio","inanimate"]},"minecraft:collision_box":{"width":0.01,"height":0.01},"minecraft:health":{"value":1,"max":1},
   "minecraft:physics":{"has_gravity":False,"has_collision":False},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:damage_sensor":{"triggers":[{"cause":"all","deals_damage":"no"}]},
   "minecraft:knockback_resistance":{"value":1.0},"minecraft:fire_immune":{},"minecraft:breathable":{"breathes_water":True,"breathes_air":True}}}})
P="q.property('grim:%s')"
sig=lambda v,meta,vel:f"v.{v} = math.lerp(v.{v}, {meta}, math.min(1.0, q.delta_time * {vel}));"
J(RP/"entity/libro.entity.json",{"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"grim:libro","materials":{"default":"entity_emissive_alpha"},
  "textures":{g[0]:f"textures/entity/grim_{g[0]}" for g in G},"geometry":{f"g_{g[0]}":f"geometry.grim.libro_{g[0]}" for g in G},"animations":{"vida":"animation.grim.libro"},
  "scripts":{"scale":"v.tam * (0.3 + 0.7 * v.abrir)","initialize":["v.abrir = 0.0;","v.h1 = 0.0;","v.h2 = 0.0;","v.h3 = 0.0;","v.poder = 0.0;","v.incl = 0.0;","v.tam = 1.0;"]+[f"v.g{i} = 0.0;" for i in(1,2,3,4)]+["v.listo = 1.0;"],
   "pre_animation":[sig("abrir",P%"abierto"+" ? 1.0 : 0.0",6)]+[sig(f"h{i}",f"({P%'pagina'} > {i}) ? 1.0 : 0.0",5+i) for i in(1,2,3)]+[sig("poder",P%"lanza"+" ? 1.0 : 0.0",14),sig("incl",P%"inclina",12),sig("tam",P%"tam",8)]+[sig(f"g{i}",f"({P%'pagina'} == {i}) ? 1.0 : 0.0",7) for i in(1,2,3,4)],
   "animate":["vida"]},"render_controllers":["controller.render.grim.libro"]}}})
aire="(1.0 + math.sin(q.life_time * 95.0) * 0.3 + v.poder * 4.0)"
bones={"base":{"rotation":["-v.incl - 14.0 + math.sin(q.life_time * 70.0) * 1.5","(1.0 - v.abrir) * 200.0","math.sin(q.life_time * 50.0) * 1.2"],"position":[0,"math.sin(q.life_time * 110.0) * 0.5","-v.poder * 3.0"]},
 "libro":{"rotation":[0,"-90.0 * (1.0 - v.abrir)",0]},"izquierda":{"rotation":[0,"-90.0 * (1.0 - v.abrir) - v.poder * 6.0",0]},"derecha":{"rotation":[0,"90.0 * (1.0 - v.abrir) + v.poder * 6.0",0]},
 "lomo":{"position":[0,0,"-1.85 * (1.0 - v.abrir)"]},"orbita":{"rotation":[0,0,"q.life_time * 40.0 + v.poder * 60.0"],"scale":"v.abrir * (1.0 + v.poder * 0.3)"}}
for i in(1,2,3):
    # las hojas se levantan un poco solas (siempre en orden, sin cruzarse) y se doblan al pasar
    bones[f"hoja{i}"]={"rotation":[0,f"(180.0 * v.h{i} + ({4-i}.0 * (1.0 - v.h{i}) - {i}.0 * v.h{i}) * {aire}) * v.abrir",0]}
    dobla=f"(math.sin(180.0 * v.h{i}) * -26.0 - (1.0 - 2.0 * v.h{i}) * 0.9) * v.abrir"
    bones[f"medio{i}"]={"rotation":[0,dobla,0]}; bones[f"punta{i}"]={"rotation":[0,dobla,0]}
for i in(1,2,3,4):    # el simbolo del hechizo elegido se proyecta sobre la pagina
    bones[f"glifo{i}"]={"rotation":[0,"math.sin(q.life_time * 80.0) * 14.0",f"math.sin(q.life_time * 45.0) * 10.0 + v.poder * 180.0 + (1.0 - v.g{i}) * 120.0"],"position":["v.poder * 4.6",0,"math.sin(q.life_time * 120.0) * 0.4 - v.poder * 4.0"],"scale":f"v.g{i} * v.abrir * (0.85 + v.poder * 1.3)"}
J(RP/"animations/libro.animation.json",{"format_version":"1.8.0","animations":{"animation.grim.libro":{"loop":True,"bones":bones}}})
J(RP/"models/entity/libro.geo.json",{"format_version":"1.12.0","minecraft:geometry":[geos[g[0]] for g in G]+[{"description":{"identifier":"geometry.grim.vacio","texture_width":16,"texture_height":16},"bones":[{"name":"vacio","pivot":[0,0,0]}]}]})
J(RP/"render_controllers/libro.json",{"format_version":"1.8.0","render_controllers":{"controller.render.grim.libro":{
  "arrays":{"textures":{"Array.tex":[f"Texture.{g[0]}" for g in G]},"geometries":{"Array.geo":[f"Geometry.g_{g[0]}" for g in G]}},
  "geometry":"Array.geo["+P%"elemento"+"]","materials":[{"*":"Material.default"}],"textures":["Array.tex["+P%"elemento"+"]"]},
  "controller.render.grim.vacio":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]}}})
# en la mano no se ve el icono plano: el libro sale y flota al frente
for g in G: J(RP/f"attachables/{g[0]}.json",{"format_version":"1.10.0","minecraft:attachable":{"description":{"identifier":f"grim:{g[0]}","materials":{"default":"entity_emissive_alpha"},"textures":{"default":f"textures/entity/grim_{g[0]}"},"geometry":{"default":"geometry.grim.vacio"},"render_controllers":["controller.render.grim.vacio"]}}})
# --- hechizos 3D: una entidad por hechizo, mas impacto y sello por elemento ---
def entidad_fx(nom,modelo,elem):
    J(BP/f"entities/fx/{nom}.json",{"format_version":"1.21.90","minecraft:entity":{"description":{"identifier":f"grim:fx_{nom}","is_spawnable":False,"is_summonable":True,
      "properties":{"grim:giro":prop("float",0.0,range=[-180.0,180.0]),"grim:inclina":prop("float",0.0,range=[-90.0,90.0]),"grim:tam":prop("float",1.0,range=[0.1,6.0]),"grim:largo":prop("float",1.0,range=[0.1,48.0]),"grim:fin":prop("bool",False)}},"components":COMP}})
    J(RP/f"entity/fx/{nom}.entity.json",{"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":f"grim:fx_{nom}","materials":{"default":"entity_emissive_alpha"},"textures":{"default":f"textures/entity/grim_fx_{elem}"},
      "geometry":{"default":f"geometry.grim.fx_{modelo}"},"animations":{"vida":f"animation.grim.fx_{modelo}"},"scripts":{"scale":P%"tam"+" * v.s","initialize":["v.s = 0.0;"],"pre_animation":[sig("s",P%"fin"+" ? 0.0 : 1.0",11)],"animate":["vida"]},"render_controllers":["controller.render.grim.vacio"]}}})
COMP=json.loads((BP/"entities/libro.json").read_text())["minecraft:entity"]["components"]
for m,(geo,an) in efectos.construir().items():
    J(RP/f"models/entity/fx/{m}.geo.json",{"format_version":"1.12.0","minecraft:geometry":[geo]}); J(RP/f"animations/fx/{m}.animation.json",{"format_version":"1.8.0","animations":{f"animation.grim.fx_{m}":{"loop":True,"bones":an}}})
    if m in("impacto","sello"):
        for g in G: entidad_fx(f"{m}_{g[0]}",m,g[0])
    else: entidad_fx(m,m,m[:-1])
J(RP/"animations/jugador.animation.json",{"format_version":"1.8.0","animations":{"animation.grim.lanzar":{"animation_length":0.6,"bones":{
  "rightArm":{"rotation":{"0.0":[0,0,0],"0.12":[-130,20,0],"0.25":[-85,-10,0],"0.45":[-85,-10,0],"0.6":[0,0,0]}},"leftArm":{"rotation":{"0.0":[0,0,0],"0.15":[-60,-25,0],"0.45":[-60,-25,0],"0.6":[0,0,0]}}}}}})
# --- particulas ---
im=Image.new("RGBA",(32,32));px=im.load()
for y in range(32):
    for x in range(32):
        r=(((x-15.5)**2+(y-15.5)**2)**.5)/16; px[x,y]=(255,255,255,int(255*max(0,min(1,(1-r)*1.7))))
im.save(RP/"textures/particle/grim_chispa.png")
im=Image.new("RGBA",(512,512),(255,255,255,0));d=ImageDraw.Draw(im);w=(255,255,255,255)
for r,a in((250,10),(222,5),(120,6)): d.ellipse((256-r,256-r,256+r,256+r),outline=w,width=a)
import math
for i in range(36):
    a=i*math.pi/18; q=236; d.ellipse((256+q*math.cos(a)-4,256+q*math.sin(a)-4,256+q*math.cos(a)+4,256+q*math.sin(a)+4),fill=w)
for o in(0,math.pi/4):
    p=[(256+218*math.cos(o+j*math.pi/2),256+218*math.sin(o+j*math.pi/2)) for j in range(4)]; d.line(p+[p[0]],fill=w,width=6)
estrella(d,256,256,100,4,fill=w)
im.resize((128,128),Image.LANCZOS).save(RP/"textures/particle/grim_circulo.png")
def part(i,tex,N,vida,tam,cam,extra={},alfa="1.0"):
    J(RP/f"particles/{i}.json",{"format_version":"1.10.0","particle_effect":{"description":{"identifier":f"grim:{i}","basic_render_parameters":{"material":"particles_blend","texture":f"textures/particle/{tex}"}},
     "components":{"minecraft:emitter_rate_instant":{"num_particles":1},"minecraft:emitter_lifetime_once":{"active_time":vida},"minecraft:emitter_shape_point":{},"minecraft:particle_lifetime_expression":{"max_lifetime":vida},
      "minecraft:particle_appearance_billboard":{"size":[tam,tam],"facing_camera_mode":cam,"uv":{"texture_width":N,"texture_height":N,"uv":[0,0],"uv_size":[N,N]}},
      "minecraft:particle_appearance_tinting":{"color":["variable.color.r","variable.color.g","variable.color.b",alfa]},**extra}}})
ap="(1.0 - variable.particle_age / variable.particle_lifetime)"
part("chispa","grim_chispa",32,.6,f"variable.tam * {ap}","lookat_xyz",{"minecraft:emitter_shape_sphere":{"radius":0.05,"direction":"outwards"},"minecraft:particle_initial_speed":0.5,"minecraft:particle_motion_dynamic":{"linear_acceleration":[0,0.4,0]}},"0.95")
f=RP/"particles/chispa.json"; o=json.loads(f.read_text()); del o["particle_effect"]["components"]["minecraft:emitter_shape_point"]; J(f,o)
cre="variable.tam * math.min(1.0, 0.2 + variable.particle_age * 5.0)"
part("circulo","grim_circulo",128,.7,cre,"lookat_xyz",{"minecraft:particle_initial_spin":{"rotation":0,"rotation_rate":160}},ap)
part("sello","grim_circulo",128,1.6,cre,"emitter_transform_xz",{"minecraft:particle_initial_spin":{"rotation":0,"rotation_rate":60}},ap)
# --- textos, scripts, iconos y archivo final ---
for R in(BP,RP):
    J(R/"texts/languages.json",["es_MX","es_ES","en_US"])
    for l in("es_MX","es_ES","en_US"): (R/f"texts/{l}.lang").write_text("".join(f"{a}={b}\n" for a,b in textos.items()),"utf-8")
shutil.copytree(A/"scripts",BP/"scripts")
(BP/"scripts/libros.js").write_text("// Generado por generar.py a partir de datos.py\nexport const VERSION = "+json.dumps(VERSION)+";\nexport const LIBROS = "+json.dumps(libros,ensure_ascii=False,indent=1)+";\n","utf-8")
ico=render(geos["gravedad"],textura(G[7]),{**pose(1,(.35,0,0),15),**{f"glifo{i}":([0]*3,[0]*3,[0]*3) for i in(2,3,4)}},W=256,H=256,dist=38,fondo=(28,18,48,255)); ico.save(BP/"pack_icon.png"); ico.save(RP/"pack_icon.png")
SALIDA=A/f"Grimorios_v{VERSION}.mcaddon"
for v in A.glob("Grimorios*.mcaddon"): v.unlink()   # solo queda la version actual
with zipfile.ZipFile(SALIDA,"w",zipfile.ZIP_DEFLATED) as z:
    for f in sorted(OUT.rglob("*")):
        if f.is_file(): z.write(f,f.relative_to(OUT))
print("Listo:",SALIDA)
