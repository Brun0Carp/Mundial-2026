// Cada grimorio tiene 4 paginas; cada pagina es una habilidad con su propio modelo 3D (efectos.py).
// n: nombre, d: descripcion del menu, m: mana, cd: espera en ticks, f: efecto
import { system } from "@minecraft/server";
import { V, chispa, nativa, sonido, objetivos, herir, efecto, empujar, alejar, curar, frente, repetir, mira, suelo, proyectil, estallido, levantar, seguro } from "./magia.js";
import { fx, sacudir } from "./efectos.js";

const arriba = (y) => ({ x: 0, y, z: 0 });
const pecho = (e) => V.mas(e.location, arriba(1));
const flama = "minecraft:basic_flame_particle";
const quemar = (e, s) => seguro(() => e.setOnFire(s, true));
const rayo = (d, p) => seguro(() => d.spawnEntity("minecraft:lightning_bolt", p));
const plano = (v) => { const l = Math.hypot(v.x, v.z) || 1; return { x: v.x / l, y: 0, z: v.z / l }; };
const despues = (t, f) => system.runTimeout(() => seguro(f), t);
const NADIE = "No hay ningún objetivo a la vista";

function impulso(p, fuerza, y, color) {
  const v = plano(p.getViewDirection());
  empujar(p, v.x * fuerza, v.z * fuerza, y); efecto(p, "slow_falling", 2.5);
  repetir(10, 1, () => { chispa(p.dimension, pecho(p), color, 0.3); });
}
/** Rayo continuo que sigue la mirada del jugador. */
function haz(p, modelo, ticks, largo, dano, extra, causa) {
  const d = p.dimension;
  const medir = () => {
    const dir = p.getViewDirection(), a = V.menos(V.mas(p.getHeadLocation(), V.por(dir, 1.7)), arriba(0.35)), t = mira(p, largo);
    const fin = t.entidad ? pecho(t.entidad) : t.pos, v = V.menos(fin, a);
    return { a, dir: V.norm(v), l: Math.max(1, V.largo(v)) };
  };
  let q = medir(); const m = fx(d, modelo, q.a, { dir: q.dir, largo: q.l, vida: ticks });
  repetir(ticks, 1, (i) => {
    q = medir(); m.mover(q.a, q.dir, q.l);
    if (i % 10 !== 2) return;
    sacudir(d, q.a, 0.12, 0.3);
    for (const e of objetivos(p, q.a, q.l + 2, d)) {
      const v = V.menos(pecho(e), q.a), t = v.x * q.dir.x + v.y * q.dir.y + v.z * q.dir.z;
      if (t > -0.5 && t < q.l + 1.5 && V.largo(V.menos(v, V.por(q.dir, t))) < 1.5) { herir(p, e, dano, causa); extra?.(e); }
    }
    fx(d, "impacto_" + modelo.replace(/\d/, ""), V.mas(q.a, V.por(q.dir, q.l)), { tam: 0.8, vida: 9 });
  });
}
/** Armas que caen del cielo sobre una zona. */
function lluvia(p, modelo, r, dano, extra, causa) {
  const d = p.dimension, c = suelo(d, mira(p, 28).pos); fx(d, modelo, c, { vida: 90 });
  repetir(15, 5, (i) => {
    if (i < 2) return;
    const a = Math.random() * 6.28, q = Math.random() * r; sonido(d, "random.bow", V.mas(c, { x: Math.cos(a) * q, y: 0, z: Math.sin(a) * q }), 1.6, 0.6);
    if (i % 2) return;
    sacudir(d, c, 0.08, 0.2);
    for (const e of objetivos(p, c, r, d)) if (Math.random() < 0.6) { herir(p, e, dano, causa); extra?.(e); }
  });
}
/** Onda que crece desde un punto y golpea una vez a cada enemigo. */
function ondaExpansiva(p, o, r, pasos, cada, golpe) {
  const ya = new Set(), d = p.dimension;
  repetir(pasos, cada, (i) => { for (const e of objetivos(p, o, (r * (i + 1)) / pasos, d)) if (!ya.has(e.id)) { ya.add(e.id); golpe(e); } });
}
function atraer(e, c, k, y) {
  const v = V.menos(c, e.location), l = Math.hypot(v.x, v.z);
  if (l > 0.6) empujar(e, (v.x / l) * k, (v.z / l) * k, y); else empujar(e, 0, 0, y);
}

export const HECHIZOS = {
  fuego: [
    { n: "Orbe Ígneo", d: "Meteoro de brasas que explota", m: 15, cd: 10, f(p, c) {
      sonido(p.dimension, "mob.ghast.fireball", p.location);
      proyectil(p, { modelo: "fuego1", el: "fuego", color: c, tam: 1.2, nativa: flama, impacto: 1.6, fin: (q) => { nativa(p.dimension, "minecraft:large_explosion", q); sonido(p.dimension, "random.explode", q, 1.3, 0.7); estallido(p, q, 3.5, 7, c, (e) => quemar(e, 4), "fire"); } });
    } },
    { n: "Anillo de Brasas", d: "Tres anillos de llamas a tu alrededor", m: 25, cd: 30, f(p) {
      const o = p.location, d = p.dimension; fx(d, "fuego2", o, { vida: 28 }); sonido(d, "mob.blaze.shoot", o, 0.7); sacudir(d, o, 0.2);
      ondaExpansiva(p, o, 6, 4, 4, (e) => { herir(p, e, 7, "fire"); quemar(e, 5); alejar(e, o, 1.6); });
    } },
    { n: "Lanza Solar", d: "Rayo continuo que sigue tu mirada", m: 35, cd: 60, f(p) { sonido(p.dimension, "mob.blaze.shoot", p.location, 0.5); haz(p, "fuego3", 32, 24, 6, (e) => quemar(e, 6), "fire"); } },
    { n: "Alas de Ceniza", d: "Alas de fuego: salto, fuerza e inmunidad al fuego", m: 30, cd: 60, f(p, c) { fx(p.dimension, "fuego4", p.location, { sigue: p, vida: 200 }); efecto(p, "fire_resistance", 20); efecto(p, "strength", 10); efecto(p, "slow_falling", 10); efecto(p, "jump_boost", 10, 2); impulso(p, 2.2, 0.9, c); sonido(p.dimension, "mob.enderdragon.flap", p.location); } },
  ],
  agua: [
    { n: "Sierpe de Marea", d: "Serpiente de agua que embiste", m: 12, cd: 12, f(p, c) {
      sonido(p.dimension, "random.splash", p.location, 0.7);
      proyectil(p, { modelo: "agua1", el: "agua", color: c, tam: 1.5, vel: 1, dano: 7, impacto: 1.2, golpe: (e, q, v) => empujar(e, v.x * 2, v.z * 2, 0.4), fin: (q) => { sonido(p.dimension, "random.splash", q, 0.6); estallido(p, q, 2.5, 0, c, (e) => seguro(() => e.extinguishFire())); } });
    } },
    { n: "Manantial Sanador", d: "Fuente que cura a los aliados cercanos", m: 35, cd: 100, f(p) {
      const d = p.dimension, o = p.location, v = plano(p.getViewDirection()); fx(d, "agua2", V.mas(o, V.por(v, 2.5)), { vida: 105 }); sonido(d, "random.splash", o, 1.4);
      repetir(5, 20, () => { for (const e of d.getPlayers({ location: o, maxDistance: 6 })) { curar(e, 2); seguro(() => e.extinguishFire()); } });
    } },
    { n: "Prisión de Burbuja", d: "Encierra y eleva a un enemigo", m: 30, cd: 60, f(p) {
      const { entidad: e } = mira(p, 20); if (!e) return NADIE;
      fx(p.dimension, "agua3", e.location, { sigue: e, vida: 62 }); sonido(p.dimension, "random.splash", e.location, 1.2);
      efecto(e, "levitation", 3); efecto(e, "slowness", 5, 4); efecto(e, "weakness", 5, 1);
      repetir(3, 18, () => { if (!e.isValid) return true; herir(p, e, 3, "drowning"); });
    } },
    { n: "Gran Oleaje", d: "Una ola gigante avanza y arrastra todo", m: 30, cd: 50, f(p) {
      const d = p.dimension, o = p.location, v = plano(p.getViewDirection()), ya = new Set(); sonido(d, "random.splash", o, 0.5, 2);
      const m = fx(d, "agua4", V.mas(o, v), { dir: v, tam: 1.3, vida: 28 });
      repetir(28, 1, (i) => {
        const q = V.mas(o, V.por(v, 1 + i * 0.5)); m.mover(q);
        if (i % 6 === 0) sacudir(d, q, 0.15, 0.3);
        for (const e of objetivos(p, q, 3.8, d)) if (!ya.has(e.id)) { ya.add(e.id); herir(p, e, 7); empujar(e, v.x * 2.8, v.z * 2.8, 0.5); }
      });
    } },
  ],
  tierra: [
    { n: "Meteoro de Roca", d: "Roca giratoria que golpea y empuja", m: 15, cd: 14, f(p, c) {
      sonido(p.dimension, "dig.stone", p.location, 0.6);
      proyectil(p, { modelo: "tierra1", el: "tierra", color: c, tam: 1.2, vel: 1, dano: 8, causa: "entityAttack", impacto: 1.5, golpe: (e, q, v) => empujar(e, v.x * 1.5, v.z * 1.5, 0.3), fin: (q) => sonido(p.dimension, "random.explode", q, 1.6, 0.5) });
    } },
    { n: "Muralla Viva", d: "Levanta un muro con púas de piedra", m: 25, cd: 60, f(p) {
      const v = plano(p.getViewDirection()), o = p.location, q = [];
      for (let j = -2; j <= 2; j++) for (let y = 0; y < 3; y++) q.push({ x: Math.floor(o.x + v.x * 3 - v.z * j), y: Math.floor(o.y) + y, z: Math.floor(o.z + v.z * 3 + v.x * j) });
      fx(p.dimension, "tierra2", V.mas(o, V.por(v, 3)), { dir: v, vida: 200 }); sonido(p.dimension, "dig.gravel", o, 0.6); sacudir(p.dimension, o, 0.25);
      despues(5, () => { levantar(p.dimension, q, "minecraft:packed_mud", 195); for (const e of objetivos(p, V.mas(o, V.por(v, 4.5)), 2.8)) { herir(p, e, 5, "entityAttack"); empujar(e, v.x * 1.4, v.z * 1.4, 0.4); } });
    } },
    { n: "Temblor", d: "El suelo se quiebra y brotan púas", m: 30, cd: 50, f(p) {
      const o = p.location, d = p.dimension; fx(d, "tierra3", o, { vida: 34 }); sonido(d, "random.explode", o, 0.5); sacudir(d, o, 0.5, 0.9);
      ondaExpansiva(p, o, 7, 4, 3, (e) => { herir(p, e, 8, "entityAttack"); empujar(e, 0, 0, 0.8); efecto(e, "slowness", 4, 2); });
    } },
    { n: "Piel de Piedra", d: "Placas de roca que te protegen", m: 35, cd: 200, f(p) { fx(p.dimension, "tierra4", p.location, { sigue: p, vida: 300 }); efecto(p, "resistance", 15, 1); efecto(p, "absorption", 15, 1); sonido(p.dimension, "dig.stone", p.location, 0.5); } },
  ],
  viento: [
    { n: "Hoja de Aire", d: "Cuchillas cruzadas que atraviesan enemigos", m: 10, cd: 8, f(p, c) { sonido(p.dimension, "mob.enderdragon.flap", p.location, 1.8, 0.6); proyectil(p, { modelo: "viento1", el: "viento", color: c, tam: 1.3, vel: 1.7, vida: 20, dano: 5, perfora: true, impacto: 0.7 }); } },
    { n: "Ráfaga", d: "Te lanza hacia delante en un túnel de aire", m: 15, cd: 20, f(p, c) { fx(p.dimension, "viento2", p.location, { sigue: p, dir: plano(p.getViewDirection()), vida: 16 }); impulso(p, 3.2, 0.45, c); sonido(p.dimension, "mob.enderdragon.flap", p.location, 1.4); } },
    { n: "Torbellino", d: "Tornado que atrapa y levanta", m: 35, cd: 90, f(p) {
      const d = p.dimension, o = suelo(d, mira(p, 20).pos); fx(d, "viento3", o, { vida: 85 });
      repetir(9, 10, () => { sonido(d, "mob.enderdragon.flap", o, 0.8, 0.8); for (const e of objetivos(p, o, 6, d)) { atraer(e, o, 0.7, 0.45); herir(p, e, 2); } });
    } },
    { n: "Paso de Pluma", d: "Velocidad, salto y caída suave", m: 20, cd: 100, f(p) { fx(p.dimension, "viento4", p.location, { sigue: p, vida: 100 }); efecto(p, "speed", 20, 2); efecto(p, "jump_boost", 20, 2); efecto(p, "slow_falling", 20); sonido(p.dimension, "random.orb", p.location, 1.4); } },
  ],
  tormenta: [
    { n: "Descarga", d: "Un rayo colosal cae donde miras", m: 25, cd: 25, f(p) {
      const d = p.dimension, q = suelo(d, mira(p, 30).pos); fx(d, "tormenta1", q, { vida: 20 });
      despues(2, () => { rayo(d, q); sacudir(d, q, 0.5, 0.5); for (const e of objetivos(p, q, 3.5, d)) herir(p, e, 11, "lightning"); });
    } },
    { n: "Arco en Cadena", d: "Electricidad que salta entre enemigos", m: 30, cd: 30, f(p) {
      let { entidad: e } = mira(p, 20); if (!e) return NADIE;
      const d = p.dimension, ya = new Set(); let a = frente(p);
      repetir(6, 3, (i) => {
        const b = pecho(e), v = V.menos(b, a); fx(d, "tormenta2", a, { dir: V.norm(v), largo: V.largo(v), vida: 12 }); fx(d, "impacto_tormenta", b, { tam: 0.7, vida: 9 });
        sonido(d, "random.fizz", b, 1.6); herir(p, e, 9 - i, "lightning"); ya.add(e.id); a = b;
        e = objetivos(p, b, 7, d).filter((o) => !ya.has(o.id)).sort((x, y) => V.largo(V.menos(x.location, b)) - V.largo(V.menos(y.location, b)))[0];
        return !e;
      });
    } },
    { n: "Paso Relámpago", d: "Te teletransporta dejando chispas", m: 25, cd: 20, f(p) {
      const a = p.location, d = p.dimension, m = mira(p, 14), q = m.entidad ? V.menos(m.pos, V.por(plano(m.dir), 1.8)) : V.menos(m.pos, V.mas(V.por(m.dir, 0.6), arriba(0.6)));
      if (!p.tryTeleport(q, { checkForBlocks: true })) return "No hay espacio para aparecer ahí";
      fx(d, "tormenta3", a, { vida: 14 }); fx(d, "tormenta3", q, { vida: 14 }); const v = V.menos(q, a); fx(d, "tormenta2", V.mas(a, arriba(1)), { dir: V.norm(v), largo: V.largo(v), vida: 7 });
      sonido(d, "mob.endermen.portal", q, 1.6); efecto(p, "slow_falling", 1.5); sacudir(d, q, 0.2, 0.2);
      for (const e of objetivos(p, q, 3.5)) herir(p, e, 6, "lightning");
    } },
    { n: "Cielo Quebrado", d: "DEFINITIVO: nube de tormenta y rayos", m: 60, cd: 200, f(p) {
      const d = p.dimension, o = suelo(d, mira(p, 28).pos); fx(d, "tormenta4", o, { vida: 95 }); sonido(d, "ambient.weather.thunder", o, 0.7, 2);
      repetir(8, 10, (i) => {
        if (!i) return;
        const a = Math.random() * 6.28, r = Math.random() * 6, q = V.mas(o, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r }); rayo(d, q); sacudir(d, q, 0.35, 0.4);
        for (const e of objetivos(p, q, 4.5, d)) herir(p, e, 8, "lightning");
      });
    } },
  ],
  luz: [
    { n: "Lanza de Aurora", d: "Rayo de luz con punta de cristal", m: 20, cd: 30, f(p) { sonido(p.dimension, "random.orb", p.location, 1.8); haz(p, "luz1", 22, 28, 6); } },
    { n: "Destello", d: "Un sol que estalla y ciega", m: 25, cd: 50, f(p) {
      const o = p.location, d = p.dimension; fx(d, "luz2", o, { vida: 24 }); sonido(d, "random.levelup", o, 1.8); sacudir(d, o, 0.2);
      ondaExpansiva(p, o, 8, 4, 2, (e) => { herir(p, e, 5); efecto(e, "blindness", 6); efecto(e, "slowness", 6, 2); efecto(e, "weakness", 6); });
    } },
    { n: "Gracia", d: "Halo que cura y limpia males", m: 45, cd: 120, f(p) {
      fx(p.dimension, "luz3", p.location, { sigue: p, vida: 80 }); sonido(p.dimension, "beacon.activate", p.location, 1.4);
      for (const e of p.dimension.getPlayers({ location: p.location, maxDistance: 6 })) { curar(e, 10); efecto(e, "regeneration", 6, 1); for (const m of ["poison", "wither", "blindness", "slowness", "weakness"]) seguro(() => e.removeEffect(m)); }
    } },
    { n: "Lluvia Radiante", d: "DEFINITIVO: caen espadas de luz", m: 55, cd: 140, f: (p) => lluvia(p, "luz4", 5.5, 7) },
  ],
  antimagia: [
    { n: "Tajo Nulo", d: "Media luna dentada que atraviesa todo", m: 12, cd: 10, f(p, c) { sonido(p.dimension, "item.trident.throw", p.location, 0.6); proyectil(p, { modelo: "antimagia1", el: "antimagia", color: c, tam: 1.4, vel: 1.5, vida: 24, dano: 12, causa: "override", perfora: true, radio: 1.9, impacto: 1.2 }); } },
    { n: "Disipar", d: "Rompe los efectos mágicos cercanos", m: 20, cd: 60, f(p) {
      const o = p.location, d = p.dimension; fx(d, "antimagia2", o, { vida: 22 }); sonido(d, "random.glass", o, 0.6); sacudir(d, o, 0.25);
      for (const e of [p, ...objetivos(p, o, 8)]) for (const x of seguro(() => e.getEffects()) ?? []) {
        const malo = /poison|wither|slow|weak|blind|dark|hunger|nausea|levit|fatigue|infest|ooz|weav|wind_ch|unluck|bad_|trial/.test(x.typeId) && !/slow_falling/.test(x.typeId);
        if (malo === (e.id === p.id)) seguro(() => e.removeEffect(x.typeId));
      }
      ondaExpansiva(p, o, 8, 4, 2, (e) => herir(p, e, 7, "override"));
    } },
    { n: "Embestida Negra", d: "Cargas dentro de un ariete de sombra", m: 22, cd: 25, f(p, c) {
      fx(p.dimension, "antimagia3", p.location, { sigue: p, dir: plano(p.getViewDirection()), tam: 1.1, vida: 13 });
      impulso(p, 3.6, 0.35, c); sonido(p.dimension, "mob.ravager.roar", p.location, 1.4, 0.6); const ya = new Set();
      repetir(12, 1, () => { for (const e of objetivos(p, p.location, 2.8)) if (!ya.has(e.id)) { ya.add(e.id); herir(p, e, 14, "override"); alejar(e, p.location, 1.8); fx(p.dimension, "impacto_antimagia", pecho(e), { vida: 9 }); sacudir(p.dimension, e.location, 0.3, 0.3); } });
    } },
    { n: "Despertar Vacío", d: "DEFINITIVO: corona y cadenas rotas, gran poder", m: 70, cd: 400, f(p) {
      const d = p.dimension; fx(d, "antimagia2", p.location, { vida: 18, tam: 0.7 }); fx(d, "antimagia4", p.location, { sigue: p, vida: 400 }); sacudir(d, p.location, 0.5, 0.8);
      efecto(p, "strength", 20, 2); efecto(p, "speed", 20, 1); efecto(p, "resistance", 20, 1); efecto(p, "jump_boost", 20, 1); efecto(p, "slow_falling", 20);
      sonido(d, "mob.wither.spawn", p.location, 1.5, 0.5);
    } },
  ],
  gravedad: [
    { n: "Aplastar", d: "Cae un bloque colosal", m: 25, cd: 40, f(p) {
      const d = p.dimension, o = suelo(d, mira(p, 24).pos); fx(d, "gravedad1", o, { vida: 28 }); sonido(d, "beacon.power", o, 0.5);
      despues(8, () => { sonido(d, "random.anvil_land", o, 0.5, 1.5); sacudir(d, o, 0.7, 0.5); for (const e of objetivos(p, o, 5, d)) { herir(p, e, 13); empujar(e, 0, 0, -1.5); efecto(e, "slowness", 5, 5); } });
    } },
    { n: "Atracción", d: "Remolino que atrae a todos hacia ti", m: 20, cd: 40, f(p) {
      const o = p.location; fx(p.dimension, "gravedad2", o, { sigue: p, vida: 24 }); sonido(p.dimension, "mob.endermen.portal", o, 0.5);
      repetir(3, 8, (i) => { for (const e of objetivos(p, p.location, 16)) { atraer(e, p.location, 1.6, 0.25); if (i !== 1) herir(p, e, 3); } });
    } },
    { n: "Ingravidez", d: "Todo flota, tú primero", m: 30, cd: 100, f(p) {
      fx(p.dimension, "gravedad3", p.location, { vida: 80 }); sonido(p.dimension, "beacon.power", p.location, 0.6);
      efecto(p, "levitation", 2, 4); despues(40, () => efecto(p, "slow_falling", 12));
      for (const e of objetivos(p, p.location, 7)) efecto(e, "levitation", 4, 3);
    } },
    { n: "Estrella Negra", d: "DEFINITIVO: devora la zona y colapsa", m: 75, cd: 300, f(p) {
      const d = p.dimension, o = V.mas(mira(p, 22).pos, arriba(3.5)); fx(d, "gravedad4", o, { vida: 98, tam: 1.2 }); sonido(d, "mob.wither.spawn", o, 0.6, 0.6);
      repetir(25, 4, (i) => {
        if (i % 5 === 0) sacudir(d, o, 0.1 + i * 0.012, 0.5);
        if (i % 3 === 0) for (const e of objetivos(p, o, 11, d)) { atraer(e, o, 1.1, 0.25); herir(p, e, 3); }
        if (i === 24) { fx(d, "impacto_gravedad", o, { tam: 4.5, vida: 12 }); nativa(d, "minecraft:huge_explosion_emitter", o); sonido(d, "random.explode", o, 0.5, 2); sacudir(d, o, 1.2, 0.9); for (const e of objetivos(p, o, 9, d)) { herir(p, e, 18); alejar(e, o, 2.5, 0.8); } }
      });
    } },
  ],
  sangre: [
    { n: "Lanza Carmesí", d: "Lanza sólida que te devuelve vida", m: 18, cd: 14, f(p, c) { sonido(p.dimension, "item.trident.throw", p.location, 0.8); proyectil(p, { modelo: "sangre1", el: "sangre", color: c, tam: 1.1, vel: 1.9, vida: 22, dano: 12, impacto: 1.2, golpe: () => curar(p, 3) }); } },
    { n: "Zarcillos", d: "Tentáculos brotan bajo cada enemigo", m: 28, cd: 50, f(p) {
      const l = objetivos(p, p.location, 11).slice(0, 5); if (!l.length) return "No hay enemigos cerca";
      sonido(p.dimension, "mob.evocation_fangs.attack", p.location, 0.7);
      for (const e of l) { fx(p.dimension, "sangre2", e.location, { sigue: e, vida: 50 }); efecto(e, "slowness", 4, 5); efecto(e, "wither", 4, 0); repetir(3, 15, () => { if (!e.isValid) return true; herir(p, e, 4); curar(p, 1); }); }
    } },
    { n: "Pacto Escarlata", d: "Da vida a cambio de maná y poder", m: 10, cd: 200, f(p) {
      const h = p.getComponent("minecraft:health"); if (h.currentValue <= 8) return "No tienes suficiente vida para el pacto";
      h.setCurrentValue(h.currentValue - 6); efecto(p, "strength", 15, 2); efecto(p, "speed", 15, 1); efecto(p, "regeneration", 8, 0);
      fx(p.dimension, "sangre3", p.location, { sigue: p, vida: 100 }); sonido(p.dimension, "mob.wither.hurt", p.location, 1.4, 0.5); return { mana: 50 };
    } },
    { n: "Marea Carmesí", d: "DEFINITIVO: olas de cuchillas en espiral", m: 65, cd: 240, f(p) {
      const d = p.dimension, o = p.location; fx(d, "sangre4", o, { vida: 38 }); sonido(d, "random.splash", o, 0.4, 2);
      for (let k = 0; k < 3; k++) despues(k * 10, () => { sacudir(d, o, 0.35, 0.4); ondaExpansiva(p, o, 9, 5, 2, (e) => { herir(p, e, 6); efecto(e, "slowness", 4, 2); curar(p, 1); }); });
    } },
  ],
  hueso: [
    { n: "Púa Ósea", d: "Tres púas giratorias a la vez", m: 12, cd: 8, f(p, c) {
      sonido(p.dimension, "mob.skeleton.hurt", p.location, 0.7); const v = p.getViewDirection();
      for (const k of [-0.13, 0, 0.13]) proyectil(p, { modelo: "hueso1", el: "hueso", color: c, vel: 1.8, vida: 20, dano: 9, impacto: 0.7, causa: "entityAttack", dir: { x: v.x - v.z * k, y: v.y, z: v.z + v.x * k } });
    } },
    { n: "Jaula de Costillas", d: "Costillas gigantes encierran al objetivo", m: 30, cd: 80, f(p) {
      const { entidad: e } = mira(p, 20); if (!e) return NADIE;
      const o = e.location, d = p.dimension; fx(d, "hueso2", o, { dir: V.por(plano(p.getViewDirection()), -1), vida: 100 }); sonido(d, "dig.bone_block", o, 0.6); sacudir(d, o, 0.2);
      efecto(e, "slowness", 5, 9); efecto(e, "weakness", 5, 1);
      repetir(5, 20, (i) => { if (!e.isValid) return true; if (i) e.tryTeleport(o); herir(p, e, i ? 2 : 7, "entityAttack"); });
    } },
    { n: "Lluvia de Púas", d: "DEFINITIVO: huesos afilados del cielo", m: 55, cd: 140, f: (p) => lluvia(p, "hueso3", 6.5, 9, (e) => efecto(e, "slowness", 2, 1), "entityAttack") },
    { n: "Coraza Ósea", d: "Armadura de costillas que daña al contacto", m: 45, cd: 300, f(p) {
      fx(p.dimension, "hueso4", p.location, { sigue: p, vida: 400 }); efecto(p, "resistance", 20, 2); efecto(p, "absorption", 20, 3); sonido(p.dimension, "mob.skeleton.death", p.location, 0.6);
      repetir(20, 20, () => { for (const e of objetivos(p, p.location, 2.6)) { herir(p, e, 3, "thorns"); alejar(e, p.location, 0.8, 0.2); } });
    } },
  ],
};
