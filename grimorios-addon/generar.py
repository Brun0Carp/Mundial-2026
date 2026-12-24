#!/usr/bin/env python3
"""Arma los paquetes y el archivo Grimorios.mcaddon.  Uso: python3 generar.py"""
import json, shutil, uuid, zipfile
from pathlib import Path
from PIL import Image, ImageDraw
from datos import G
from arte import textura, geometria, estrella
from vista import render, pose
A=Path(__file__).parent; OUT=A/"build"; BP=OUT/"Grimorios_BP"; RP=OUT/"Grimorios_RP"
VER=[1,0,0]; MIN=[1,21,90]
shutil.rmtree(OUT,ignore_errors=True)
def J(p,o): p.parent.mkdir(parents=True,exist_ok=True); p.write_text(json.dumps(o,ensure_ascii=False,indent=1),"utf-8")
U=lambda k:str(uuid.uuid5(uuid.NAMESPACE_URL,"grimorios-estelares/"+k))
RAREZA={3:"common",4:"rare",5:"epic"}; TONO=dict(fuego="§6",agua="§9",tierra="§6",viento="§a",tormenta="§e",luz="§e",antimagia="§8",gravedad="§5",sangre="§4",hueso="§f")

# --- manifiestos ---
J(BP/"manifest.json",{"format_version":2,"header":{"name":"Grimorios Estelares","description":"10 grimorios 3D con 40 hechizos (comportamiento)","uuid":U("bp"),"version":VER,"min_engine_version":MIN},
 "modules":[{"type":"data","uuid":U("bpd"),"version":VER},{"type":"script","language":"javascript","entry":"scripts/main.js","uuid":U("bps"),"version":VER}],
 "dependencies":[{"uuid":U("rp"),"version":VER},{"module_name":"@minecraft/server","version":"2.0.0"}]})
J(RP/"manifest.json",{"format_version":2,"header":{"name":"Grimorios Estelares (recursos)","description":"Modelos, texturas y animaciones","uuid":U("rp"),"version":VER,"min_engine_version":MIN},
 "modules":[{"type":"resources","uuid":U("rpd"),"version":VER}]})
# --- objetos ---
def item(i,rareza,stack):
    J(BP/f"items/{i}.json",{"format_version":"1.21.90","minecraft:item":{"description":{"identifier":f"grim:{i}","menu_category":{"category":"equipment"}},
      "components":{"minecraft:icon":f"grim_{i}","minecraft:max_stack_size":stack,"minecraft:display_name":{"value":f"grim.item.{i}"},"minecraft:rarity":rareza}}})
textos={"grim.item.sellado":"Grimorio Sellado","entity.grim:libro.name":"Grimorio"}; iconos={}
libros={}
(RP/"textures/entity").mkdir(parents=True); (RP/"textures/items").mkdir(parents=True); (RP/"textures/particle").mkdir(parents=True)
geos={n:geometria(n) for n in(3,4,5)}
def icono(tex,n):
    # el icono solo lleva el libro, sin los fragmentos que flotan
    g={**geos[n],"bones":[b for b in geos[n]["bones"] if b["name"]!="orbita"]}
    im=render(g,tex,pose(0,giro=16),W=300,H=300,dist=34,fondo=(0,0,0,0),S=1); im=im.crop(im.getbbox())
    s=max(im.size); q=Image.new("RGBA",(s,s)); q.paste(im,((s-im.width)//2,(s-im.height)//2)); return q.resize((32,32),Image.BOX)
for i,g in enumerate(G):
    k,nom,n,col,*_=g; tex=textura(g); tex.save(RP/f"textures/entity/grim_{k}.png",optimize=True)
    ic=icono(tex,n); ic.putalpha(ic.getchannel("A").point(lambda v:255 if v>110 else 0)); ic.save(RP/f"textures/items/grim_{k}.png")
    item(k,RAREZA[n],1); iconos[f"grim_{k}"]={"textures":f"textures/items/grim_{k}"}; textos[f"grim.item.{k}"]=nom
    libros[k]={"i":i,"nombre":nom,"estrella":n,"color":[round(c/255,2) for c in col],"tono":TONO[k]}
gs=("sellado","",4,(120,230,255),(60,60,84),(150,150,170),["orbe"]*4)
ic=icono(textura(gs),4); d=ImageDraw.Draw(ic); ic.putalpha(ic.getchannel("A").point(lambda v:255 if v>110 else 0))
d.line((6,15,26,17),fill=(150,150,165,255),width=2); d.line((15,3,17,28),fill=(110,110,125,255),width=2); d.rectangle((13,13,19,19),fill=(235,190,70,255),outline=(120,80,20,255))
ic.save(RP/"textures/items/grim_sellado.png"); iconos["grim_sellado"]={"textures":"textures/items/grim_sellado"}; item("sellado","uncommon",16)
J(RP/"textures/item_texture.json",{"resource_pack_name":"grimorios","texture_name":"atlas.items","texture_data":iconos})
J(BP/"recipes/sellado.json",{"format_version":"1.20.10","minecraft:recipe_shaped":{"description":{"identifier":"grim:sellado"},"tags":["crafting_table"],"unlock":[{"item":"minecraft:book"}],
  "pattern":["ALA","LBL","ADA"],"key":{"A":{"item":"minecraft:amethyst_shard"},"L":{"item":"minecraft:lapis_lazuli"},"B":{"item":"minecraft:book"},"D":{"item":"minecraft:diamond"}},"result":{"item":"grim:sellado"}}})
# --- entidad del libro flotante ---
prop=lambda t,df,**k:{"type":t,"default":df,"client_sync":True,**k}
J(BP/"entities/libro.json",{"format_version":"1.21.90","minecraft:entity":{"description":{"identifier":"grim:libro","is_spawnable":False,"is_summonable":True,
  "properties":{"grim:elemento":prop("int",0,range=[0,9]),"grim:pagina":prop("int",1,range=[1,4]),"grim:abierto":prop("bool",False),"grim:lanza":prop("bool",False),"grim:inclina":prop("float",0.0,range=[-90.0,90.0])}},
  "components":{"minecraft:type_family":{"family":["grimorio","inanimate"]},"minecraft:collision_box":{"width":0.01,"height":0.01},"minecraft:health":{"value":1,"max":1},
   "minecraft:physics":{"has_gravity":False,"has_collision":False},"minecraft:pushable":{"is_pushable":False,"is_pushable_by_piston":False},"minecraft:damage_sensor":{"triggers":[{"cause":"all","deals_damage":"no"}]},
   "minecraft:knockback_resistance":{"value":1.0},"minecraft:fire_immune":{},"minecraft:breathable":{"breathes_water":True,"breathes_air":True}}}})
P="q.property('grim:%s')"
sig=lambda v,meta,vel:f"v.{v} = math.lerp(v.{v}, {meta}, math.min(1.0, q.delta_time * {vel}));"
J(RP/"entity/libro.entity.json",{"format_version":"1.10.0","minecraft:client_entity":{"description":{"identifier":"grim:libro","materials":{"default":"entity_alphatest"},
  "textures":{g[0]:f"textures/entity/grim_{g[0]}" for g in G},"geometry":{f"g{n}":f"geometry.grim.libro{n}" for n in geos},"animations":{"vida":"animation.grim.libro"},
  "scripts":{"scale":"0.5 * (0.35 + 0.65 * v.abrir)","initialize":["v.abrir = 0.0;","v.h1 = 0.0;","v.h2 = 0.0;","v.h3 = 0.0;","v.poder = 0.0;","v.incl = 0.0;"],
   "pre_animation":[sig("abrir",P%"abierto"+" ? 1.0 : 0.0",6)]+[sig(f"h{i}",f"({P%'pagina'} > {i}) ? 1.0 : 0.0",5+i) for i in(1,2,3)]+[sig("poder",P%"lanza"+" ? 1.0 : 0.0",14),sig("incl",P%"inclina",12)],
   "animate":["vida"]},"render_controllers":["controller.render.grim.libro"]}}})
aire="(1.0 + math.sin(q.life_time * 95.0) * 0.3 + v.poder * 4.0)"
bones={"base":{"rotation":["-v.incl - 14.0 + math.sin(q.life_time * 70.0) * 1.5","(1.0 - v.abrir) * 200.0","math.sin(q.life_time * 50.0) * 1.2"],"position":[0,"math.sin(q.life_time * 110.0) * 0.5","-v.poder * 3.0"]},
 "libro":{"rotation":[0,"-90.0 * (1.0 - v.abrir)",0]},"izquierda":{"rotation":[0,"-90.0 * (1.0 - v.abrir) - v.poder * 6.0",0]},"derecha":{"rotation":[0,"90.0 * (1.0 - v.abrir) + v.poder * 6.0",0]},
 "lomo":{"position":[0,0,"-1.85 * (1.0 - v.abrir)"]},"orbita":{"rotation":[0,0,"q.life_time * 40.0 + v.poder * 60.0"],"scale":"v.abrir * (1.0 + v.poder * 0.3)"}}
for i in(1,2,3):
    # las hojas se levantan un poco solas (siempre en orden, sin cruzarse) y se doblan al pasar
    bones[f"hoja{i}"]={"rotation":[0,f"(180.0 * v.h{i} + ({4-i}.0 * (1.0 - v.h{i}) - {i}.0 * v.h{i}) * {aire}) * v.abrir",0]}
    bones[f"punta{i}"]={"rotation":[0,f"(math.sin(180.0 * v.h{i}) * -40.0 - (1.0 - 2.0 * v.h{i}) * 1.5) * v.abrir",0]}
J(RP/"animations/libro.animation.json",{"format_version":"1.8.0","animations":{"animation.grim.libro":{"loop":True,"bones":bones}}})
J(RP/"models/entity/libro.geo.json",{"format_version":"1.12.0","minecraft:geometry":list(geos.values())+[{"description":{"identifier":"geometry.grim.vacio","texture_width":16,"texture_height":16},"bones":[{"name":"vacio","pivot":[0,0,0]}]}]})
J(RP/"render_controllers/libro.json",{"format_version":"1.8.0","render_controllers":{"controller.render.grim.libro":{
  "arrays":{"textures":{"Array.tex":[f"Texture.{g[0]}" for g in G]},"geometries":{"Array.geo":[f"Geometry.g{g[2]}" for g in G]}},
  "geometry":"Array.geo["+P%"elemento"+"]","materials":[{"*":"Material.default"}],"textures":["Array.tex["+P%"elemento"+"]"]},
  "controller.render.grim.vacio":{"geometry":"Geometry.default","materials":[{"*":"Material.default"}],"textures":["Texture.default"]}}})
# en la mano no se ve el icono plano: el libro sale y flota al frente
for g in G: J(RP/f"attachables/{g[0]}.json",{"format_version":"1.10.0","minecraft:attachable":{"description":{"identifier":f"grim:{g[0]}","materials":{"default":"entity_alphatest"},"textures":{"default":f"textures/entity/grim_{g[0]}"},"geometry":{"default":"geometry.grim.vacio"},"render_controllers":["controller.render.grim.vacio"]}}})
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
(BP/"scripts/libros.js").write_text("// Generado por generar.py a partir de datos.py\nexport const LIBROS = "+json.dumps(libros,ensure_ascii=False,indent=1)+";\n","utf-8")
ico=render(geos[5],textura(G[7]),pose(1,(.35,0,0),15),W=256,H=256,dist=30,fondo=(28,18,48,255)); ico.save(BP/"pack_icon.png"); ico.save(RP/"pack_icon.png")
with zipfile.ZipFile(A/"Grimorios.mcaddon","w",zipfile.ZIP_DEFLATED) as z:
    for f in sorted(OUT.rglob("*")):
        if f.is_file(): z.write(f,f.relative_to(OUT))
print("Listo:",A/"Grimorios.mcaddon")
