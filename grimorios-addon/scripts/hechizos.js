// Cada grimorio tiene 4 paginas; cada pagina es una habilidad.
// n: nombre, m: mana, cd: espera en ticks, f: efecto
import { system } from "@minecraft/server";
import { V, chispa, circulo, sello, nativa, sonido, aro, linea, objetivos, herir, efecto, empujar, alejar, curar, frente, repetir, mira, suelo, proyectil, estallido, cono, levantar, seguro } from "./magia.js";

const arriba = (y) => ({ x: 0, y, z: 0 });
const pecho = (e) => V.mas(e.location, arriba(1));
const flama = "minecraft:basic_flame_particle";
const quemar = (e, s) => seguro(() => e.setOnFire(s, true));
const rayo = (d, p) => seguro(() => d.spawnEntity("minecraft:lightning_bolt", p));

function impulso(p, fuerza, y, color) {
  const v = p.getViewDirection(), l = Math.hypot(v.x, v.z) || 1;
  empujar(p, (v.x / l) * fuerza, (v.z / l) * fuerza, y);
  efecto(p, "slow_falling", 2.5);
  repetir(10, 1, () => { chispa(p.dimension, pecho(p), color, 0.4); });
}
function haz(p, largo, dano, color, extra, causa) {
  const a = frente(p), dir = p.getViewDirection(), fin = mira(p, largo).pos, tope = V.largo(V.menos(fin, a)) + 1.5;
  linea(p.dimension, a, V.mas(a, V.por(dir, tope)), color, 0.45, 0.4);
  circulo(p.dimension, a, color, 0.8);
  for (const e of objetivos(p, a, tope + 1)) {
    const v = V.menos(pecho(e), a), t = v.x * dir.x + v.y * dir.y + v.z * dir.z;
    if (t > -0.5 && t < tope && V.largo(V.menos(v, V.por(dir, t))) < 1.5) { herir(p, e, dano, causa); extra?.(e); }
  }
}
/** Proyectiles que caen del cielo sobre una zona. */
function lluvia(p, veces, r, dano, color, extra, causa) {
  const d = p.dimension, c = suelo(d, mira(p, 28).pos);
  sello(d, c, color, r);
  repetir(veces, 4, () => {
    const a = Math.random() * 6.28, q = Math.sqrt(Math.random()) * r;
    const b = V.mas(c, { x: Math.cos(a) * q, y: 0, z: Math.sin(a) * q });
    linea(d, V.mas(b, arriba(7)), b, color, 0.7, 0.28);
    sonido(d, "random.bow", b, 1.6, 0.5);
    for (const e of objetivos(p, b, 2.4, d)) { herir(p, e, dano, causa); extra?.(e); }
  });
}
function atraer(e, c, k, y) {
  const v = V.menos(c, e.location), l = Math.hypot(v.x, v.z);
  if (l > 0.6) empujar(e, (v.x / l) * k, (v.z / l) * k, y); else empujar(e, 0, 0, y);
}

export const HECHIZOS = {
  fuego: [
    { n: "Orbe Ígneo", m: 15, cd: 10, f(p, c) {
      sonido(p.dimension, "mob.ghast.fireball", p.location);
      proyectil(p, { color: c, tam: 0.6, nativa: flama, fin: (q) => { nativa(p.dimension, "minecraft:large_explosion", q); sonido(p.dimension, "random.explode", q, 1.3, 0.7); estallido(p, q, 3, 7, c, (e) => quemar(e, 4), "fire"); } });
    } },
    { n: "Anillo de Brasas", m: 25, cd: 30, f(p, c) {
      const o = p.location, d = p.dimension; sello(d, o, c, 6); sonido(d, "mob.blaze.shoot", o, 0.7);
      repetir(6, 2, (i) => { aro(d, o, i + 1, c, 14 + i * 3, 0.4); });
      for (const e of objetivos(p, o, 6)) { herir(p, e, 6, "fire"); quemar(e, 5); alejar(e, o, 1.6); }
    } },
    { n: "Lanza Solar", m: 35, cd: 40, f(p, c) { sonido(p.dimension, "mob.blaze.shoot", p.location, 0.5); haz(p, 22, 12, c, (e) => quemar(e, 6), "fire"); } },
    { n: "Alas de Ceniza", m: 30, cd: 60, f(p, c) { efecto(p, "fire_resistance", 20); efecto(p, "strength", 10); impulso(p, 2.2, 0.9, c); sonido(p.dimension, "mob.enderdragon.flap", p.location); } },
  ],
  agua: [
    { n: "Proyectil de Marea", m: 12, cd: 10, f(p, c) {
      sonido(p.dimension, "random.splash", p.location);
      proyectil(p, { color: c, tam: 0.55, dano: 6, golpe: (e, q, v) => empujar(e, v.x * 2, v.z * 2, 0.4), fin: (q) => estallido(p, q, 2, 0, c, (e) => seguro(() => e.extinguishFire())) });
    } },
    { n: "Manantial Sanador", m: 35, cd: 80, f(p, c) {
      const d = p.dimension, o = p.location; sello(d, o, c, 5); sonido(d, "random.splash", o, 1.4);
      repetir(5, 20, (i) => {
        aro(d, o, 4.5 - i * 0.5, c, 18, 0.3);
        for (const e of d.getPlayers({ location: o, maxDistance: 5 })) { curar(e, 2); seguro(() => e.extinguishFire()); }
      });
    } },
    { n: "Prisión de Burbuja", m: 30, cd: 60, f(p, c) {
      const { entidad: e } = mira(p, 20); if (!e) return "No hay ningún objetivo a la vista";
      efecto(e, "levitation", 3); efecto(e, "slowness", 5, 4); efecto(e, "weakness", 5, 1);
      repetir(12, 5, (i) => { if (!e.isValid) return true; const q = pecho(e); for (let j = 0; j < 8; j++) { const a = j * 0.785 + i * 0.3; chispa(p.dimension, V.mas(q, { x: Math.cos(a) * 1.3, y: Math.sin(a * 2 + i), z: Math.sin(a) * 1.3 }), c, 0.25); } if (i % 4 === 3) herir(p, e, 2, "drowning"); });
    } },
    { n: "Gran Oleaje", m: 30, cd: 40, f(p, c) {
      const d = p.dimension, o = p.location, v = p.getViewDirection(), l = Math.hypot(v.x, v.z) || 1, x = v.x / l, z = v.z / l; sonido(d, "random.splash", o, 0.5, 2);
      const ya = new Set();
      repetir(10, 2, (i) => {
        const q = { x: o.x + x * (i + 1), y: o.y + 0.6, z: o.z + z * (i + 1) };
        for (let j = -3; j <= 3; j++) chispa(d, V.mas(q, { x: -z * j * 0.7, y: Math.cos(j * 0.5) * 0.9, z: x * j * 0.7 }), c, 0.55);
        for (const e of objetivos(p, q, 3, d)) if (!ya.has(e.id)) { ya.add(e.id); herir(p, e, 6); empujar(e, x * 2.8, z * 2.8, 0.5); }
      });
    } },
  ],
  tierra: [
    { n: "Meteoro de Roca", m: 15, cd: 14, f(p, c) {
      sonido(p.dimension, "dig.stone", p.location, 0.6);
      proyectil(p, { color: c, tam: 0.7, vel: 1, dano: 8, causa: "entityAttack", golpe: (e, q, v) => empujar(e, v.x * 1.5, v.z * 1.5, 0.3), fin: (q) => { sonido(p.dimension, "random.explode", q, 1.6, 0.5); estallido(p, q, 2, 0, c); } });
    } },
    { n: "Muralla Viva", m: 25, cd: 60, f(p, c) {
      const v = p.getViewDirection(), l = Math.hypot(v.x, v.z) || 1, x = v.x / l, z = v.z / l, o = p.location, q = [];
      for (let j = -2; j <= 2; j++) for (let y = 0; y < 3; y++) q.push({ x: Math.floor(o.x + x * 3 - z * j), y: Math.floor(o.y) + y, z: Math.floor(o.z + z * 3 + x * j) });
      levantar(p.dimension, q, "minecraft:packed_mud", 200); sonido(p.dimension, "dig.gravel", o, 0.6); for (const b of q) chispa(p.dimension, b, c, 0.4);
    } },
    { n: "Temblor", m: 30, cd: 50, f(p, c) {
      const o = p.location, d = p.dimension; sello(d, o, c, 7); sonido(d, "random.explode", o, 0.5);
      repetir(7, 2, (i) => { aro(d, o, i + 1, c, 12 + i * 3, 0.35); });
      for (const e of objetivos(p, o, 7)) { herir(p, e, 7, "entityAttack"); empujar(e, 0, 0, 0.8); efecto(e, "slowness", 4, 2); }
    } },
    { n: "Piel de Piedra", m: 35, cd: 100, f(p, c) { efecto(p, "resistance", 15, 1); efecto(p, "absorption", 15, 1); aro(p.dimension, p.location, 1.2, c, 16, 0.4); sonido(p.dimension, "dig.stone", p.location, 0.5); } },
  ],
  viento: [
    { n: "Hoja de Aire", m: 10, cd: 7, f(p, c) { sonido(p.dimension, "mob.enderdragon.flap", p.location, 1.8, 0.6); proyectil(p, { color: c, vel: 1.9, vida: 18, dano: 5, perfora: true }); } },
    { n: "Ráfaga", m: 15, cd: 20, f(p, c) { impulso(p, 3.2, 0.45, c); sonido(p.dimension, "mob.enderdragon.flap", p.location, 1.4); } },
    { n: "Torbellino", m: 35, cd: 70, f(p, c) {
      const d = p.dimension, o = suelo(d, mira(p, 20).pos); sello(d, o, c, 5);
      repetir(20, 4, (i) => {
        for (let y = 0; y < 7; y++) { const a = i * 0.9 + y * 0.8, r = 0.5 + y * 0.35; chispa(d, V.mas(o, { x: Math.cos(a) * r, y: y * 0.8, z: Math.sin(a) * r }), c, 0.4); }
        if (i % 4 === 0) { sonido(d, "mob.enderdragon.flap", o, 0.8, 0.6); for (const e of objetivos(p, o, 5.5, d)) { atraer(e, o, 0.7, 0.45); herir(p, e, 2); } }
      });
    } },
    { n: "Paso de Pluma", m: 20, cd: 60, f(p, c) { efecto(p, "speed", 20, 2); efecto(p, "jump_boost", 20, 2); efecto(p, "slow_falling", 20); aro(p.dimension, p.location, 1.2, c); sonido(p.dimension, "random.orb", p.location, 1.4); } },
  ],
  tormenta: [
    { n: "Descarga", m: 25, cd: 25, f(p, c) { const q = suelo(p.dimension, mira(p, 30).pos); circulo(p.dimension, V.mas(q, arriba(1)), c, 1.5); rayo(p.dimension, q); for (const e of objetivos(p, q, 3)) herir(p, e, 10, "lightning"); } },
    { n: "Arco en Cadena", m: 30, cd: 30, f(p, c) {
      let { entidad: e } = mira(p, 20); if (!e) return "No hay ningún objetivo a la vista";
      const d = p.dimension, ya = new Set(); let a = frente(p);
      repetir(6, 3, (i) => {
        const b = pecho(e); linea(d, a, b, c, 0.4, 0.28); sonido(d, "random.fizz", b, 1.6); herir(p, e, 9 - i, "lightning"); ya.add(e.id); a = b;
        e = objetivos(p, b, 7, d).filter((o) => !ya.has(o.id)).sort((x, y) => V.largo(V.menos(x.location, b)) - V.largo(V.menos(y.location, b)))[0];
        return !e;
      });
    } },
    { n: "Paso Relámpago", m: 25, cd: 20, f(p, c) {
      const a = p.getHeadLocation(), d = p.dimension, m = mira(p, 14), q = m.entidad ? V.menos(m.pos, V.por(m.dir, 1.5)) : V.menos(m.pos, V.mas(V.por(m.dir, 0.6), arriba(0.6)));
      if (!p.tryTeleport(q, { checkForBlocks: true })) return "No hay espacio para aparecer ahí";
      linea(d, a, q, c, 0.5, 0.35); sonido(d, "mob.endermen.portal", q, 1.6); efecto(p, "slow_falling", 1.5);
      for (const e of objetivos(p, q, 3)) herir(p, e, 5, "lightning");
    } },
    { n: "Cielo Quebrado", m: 60, cd: 160, f(p, c) {
      const d = p.dimension, o = suelo(d, mira(p, 28).pos); sello(d, o, c, 7);
      repetir(8, 6, () => { const a = Math.random() * 6.28, r = Math.random() * 6, q = V.mas(o, { x: Math.cos(a) * r, y: 0, z: Math.sin(a) * r }); rayo(d, q); for (const e of objetivos(p, q, 3, d)) herir(p, e, 7, "lightning"); });
    } },
  ],
  luz: [
    { n: "Lanza de Aurora", m: 18, cd: 12, f(p, c) { sonido(p.dimension, "random.orb", p.location, 1.8); haz(p, 26, 9, c); } },
    { n: "Destello", m: 25, cd: 50, f(p, c) {
      const o = p.location; sello(p.dimension, o, c, 8); circulo(p.dimension, pecho(p), c, 3); sonido(p.dimension, "random.levelup", o, 1.8);
      for (const e of objetivos(p, o, 8)) { herir(p, e, 4); efecto(e, "blindness", 6); efecto(e, "slowness", 6, 2); efecto(e, "weakness", 6); }
    } },
    { n: "Gracia", m: 45, cd: 120, f(p, c) {
      sello(p.dimension, p.location, c, 6); sonido(p.dimension, "beacon.activate", p.location, 1.4);
      for (const e of p.dimension.getPlayers({ location: p.location, maxDistance: 6 })) { curar(e, 10); efecto(e, "regeneration", 6, 1); for (const m of ["poison", "wither", "blindness", "slowness", "weakness"]) seguro(() => e.removeEffect(m)); }
    } },
    { n: "Lluvia Radiante", m: 55, cd: 140, f: (p, c) => lluvia(p, 18, 5, 7, c) },
  ],
  antimagia: [
    { n: "Tajo Nulo", m: 12, cd: 9, f(p, c) { sonido(p.dimension, "item.trident.throw", p.location, 0.6); proyectil(p, { color: c, tam: 0.7, vel: 1.7, vida: 22, dano: 12, causa: "override", perfora: true, radio: 1.7 }); } },
    { n: "Disipar", m: 20, cd: 60, f(p, c) {
      const o = p.location; sello(p.dimension, o, c, 8); sonido(p.dimension, "beacon.deactivate", o);
      for (const e of [p, ...objetivos(p, o, 8)]) for (const x of seguro(() => e.getEffects()) ?? []) {
        const malo = /poison|wither|slow|weak|blind|dark|hunger|nausea|levit|fatigue|infest|ooz|weav|wind_ch|unluck|bad_|trial/.test(x.typeId) && !/slow_falling/.test(x.typeId);
        if (malo === (e.id === p.id)) seguro(() => e.removeEffect(x.typeId));
      }
      for (const e of objetivos(p, o, 8)) herir(p, e, 6, "override");
    } },
    { n: "Embestida Negra", m: 22, cd: 25, f(p, c) {
      impulso(p, 3.6, 0.35, c); sonido(p.dimension, "mob.ravager.roar", p.location, 1.4, 0.6); const ya = new Set();
      repetir(10, 1, () => { for (const e of objetivos(p, p.location, 2.6)) if (!ya.has(e.id)) { ya.add(e.id); herir(p, e, 14, "override"); alejar(e, p.location, 1.5); } });
    } },
    { n: "Despertar Vacío", m: 70, cd: 400, f(p, c) {
      efecto(p, "strength", 20, 2); efecto(p, "speed", 20, 1); efecto(p, "resistance", 20, 1); efecto(p, "jump_boost", 20, 1); efecto(p, "slow_falling", 20);
      circulo(p.dimension, pecho(p), c, 3); sonido(p.dimension, "mob.wither.spawn", p.location, 1.5, 0.5);
      repetir(100, 4, (i) => { const a = i * 0.7; chispa(p.dimension, V.mas(p.location, { x: Math.cos(a) * 0.8, y: (i % 6) * 0.35, z: Math.sin(a) * 0.8 }), c, 0.35); });
    } },
  ],
  gravedad: [
    { n: "Aplastar", m: 25, cd: 30, f(p, c) {
      const d = p.dimension, o = suelo(d, mira(p, 24).pos); sello(d, o, c, 5); sonido(d, "random.anvil_land", o, 0.5);
      for (let i = 0; i < 12; i++) { const a = i * 0.52, q = V.mas(o, { x: Math.cos(a) * 3, y: 0, z: Math.sin(a) * 3 }); linea(d, V.mas(q, arriba(5)), q, c, 1, 0.3); }
      for (const e of objetivos(p, o, 5)) { herir(p, e, 12); empujar(e, 0, 0, -1.5); efecto(e, "slowness", 5, 5); }
    } },
    { n: "Atracción", m: 20, cd: 30, f(p, c) {
      const o = p.location; sonido(p.dimension, "mob.endermen.portal", o, 0.5);
      for (const e of objetivos(p, o, 16)) { linea(p.dimension, pecho(e), pecho(p), c, 1, 0.25); atraer(e, o, 2.6, 0.35); herir(p, e, 4); }
    } },
    { n: "Ingravidez", m: 30, cd: 80, f(p, c) {
      sello(p.dimension, p.location, c, 7); sonido(p.dimension, "beacon.power", p.location, 0.6);
      efecto(p, "levitation", 2, 4); system.runTimeout(() => efecto(p, "slow_falling", 12), 40);
      for (const e of objetivos(p, p.location, 7)) efecto(e, "levitation", 4, 3);
    } },
    { n: "Estrella Negra", m: 75, cd: 300, f(p, c) {
      const d = p.dimension, o = V.mas(mira(p, 22).pos, arriba(2)); sonido(d, "mob.wither.spawn", o, 0.6, 0.6);
      repetir(25, 4, (i) => {
        for (let j = 0; j < 10; j++) { const a = j * 0.628 + i * 0.4, r = 4 - (i % 5) * 0.7; chispa(d, V.mas(o, { x: Math.cos(a) * r, y: Math.sin(a + i) * 0.5, z: Math.sin(a) * r }), c, 0.35); }
        if (i % 5 === 0) circulo(d, o, c, 2);
        if (i % 3 === 0) for (const e of objetivos(p, o, 9, d)) { atraer(e, o, 1.1, 0.25); herir(p, e, 3); }
        if (i === 24) { nativa(d, "minecraft:huge_explosion_emitter", o); sonido(d, "random.explode", o, 0.5, 2); for (const e of objetivos(p, o, 7, d)) { herir(p, e, 18); alejar(e, o, 2.5, 0.8); } }
      });
    } },
  ],
  sangre: [
    { n: "Lanza Carmesí", m: 18, cd: 14, f(p, c) { sonido(p.dimension, "item.trident.throw", p.location, 0.8); haz(p, 22, 11, c, () => curar(p, 3)); } },
    { n: "Zarcillos", m: 28, cd: 40, f(p, c) {
      sonido(p.dimension, "mob.evocation_fangs.attack", p.location, 0.7);
      for (const e of objetivos(p, p.location, 10).slice(0, 8)) { linea(p.dimension, frente(p), pecho(e), c, 0.5, 0.3); herir(p, e, 8); efecto(e, "slowness", 4, 3); efecto(e, "wither", 4, 0); curar(p, 1); }
    } },
    { n: "Pacto Escarlata", m: 10, cd: 200, f(p, c) {
      const h = p.getComponent("minecraft:health"); if (h.currentValue <= 8) return "No tienes suficiente vida para el pacto";
      h.setCurrentValue(h.currentValue - 6); efecto(p, "strength", 15, 2); efecto(p, "speed", 15, 1); efecto(p, "regeneration", 8, 0);
      circulo(p.dimension, pecho(p), c, 2); sonido(p.dimension, "mob.wither.hurt", p.location, 1.4, 0.5); return { mana: 50 };
    } },
    { n: "Marea Carmesí", m: 65, cd: 240, f(p, c) {
      const d = p.dimension, o = p.location; sello(d, o, c, 9); sonido(d, "random.splash", o, 0.4, 2);
      repetir(9, 3, (i) => {
        aro(d, o, i + 1, c, 14 + i * 3, 0.55);
        for (const e of objetivos(p, o, i + 1.8, d)) if (V.largo(V.menos(e.location, o)) > i - 0.2) { herir(p, e, 9); efecto(e, "slowness", 4, 2); curar(p, 2); }
      });
    } },
  ],
  hueso: [
    { n: "Púa Ósea", m: 12, cd: 8, f(p, c) {
      sonido(p.dimension, "mob.skeleton.hurt", p.location, 0.7); const v = p.getViewDirection();
      for (const k of [-0.13, 0, 0.13]) proyectil(p, { color: c, vel: 1.8, vida: 20, dano: 9, causa: "entityAttack", dir: { x: v.x - v.z * k, y: v.y, z: v.z + v.x * k } });
    } },
    { n: "Jaula de Costillas", m: 30, cd: 80, f(p, c) {
      const { entidad: e } = mira(p, 20); if (!e) return "No hay ningún objetivo a la vista";
      const o = e.location, q = []; for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) for (let y = 0; y < 3; y++) q.push({ x: Math.floor(o.x) + x, y: Math.floor(o.y) + y, z: Math.floor(o.z) + z });
      levantar(p.dimension, q, "minecraft:bone_block", 100); sello(p.dimension, o, c, 2); herir(p, e, 6); efecto(e, "slowness", 5, 4); sonido(p.dimension, "dig.bone_block", o, 0.6);
    } },
    { n: "Lluvia de Púas", m: 55, cd: 140, f: (p, c) => lluvia(p, 20, 6, 9, c, (e) => efecto(e, "slowness", 2, 1), "entityAttack") },
    { n: "Coraza Ósea", m: 45, cd: 200, f(p, c) {
      efecto(p, "resistance", 20, 2); efecto(p, "absorption", 20, 3); sonido(p.dimension, "mob.skeleton.death", p.location, 0.6);
      repetir(40, 10, (i) => { for (let j = 0; j < 4; j++) { const a = j * 1.57 + i * 0.4; chispa(p.dimension, V.mas(p.location, { x: Math.cos(a), y: 1, z: Math.sin(a) }), c, 0.3); } if (i % 2 === 0) for (const e of objetivos(p, p.location, 2.5)) { herir(p, e, 3, "thorns"); alejar(e, p.location, 0.8, 0.2); } });
    } },
  ],
};
