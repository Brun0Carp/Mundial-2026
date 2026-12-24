// Herramientas comunes para los hechizos
import { world, system, MolangVariableMap } from "@minecraft/server";

import { fx, sacudir } from "./efectos.js";

export const LIBRO = "grim:libro";
export const V = {
  mas: (a, b) => ({ x: a.x + b.x, y: a.y + b.y, z: a.z + b.z }),
  menos: (a, b) => ({ x: a.x - b.x, y: a.y - b.y, z: a.z - b.z }),
  por: (a, k) => ({ x: a.x * k, y: a.y * k, z: a.z * k }),
  largo: (a) => Math.hypot(a.x, a.y, a.z),
  norm: (a) => { const l = Math.hypot(a.x, a.y, a.z) || 1; return { x: a.x / l, y: a.y / l, z: a.z / l }; },
};
const seguro = (f) => { try { return f(); } catch { return undefined; } }; // chunks sin cargar, entidades que ya no existen
export { seguro };

function mapa(color, tam) {
  const m = new MolangVariableMap();
  m.setColorRGBA("variable.color", { red: color[0], green: color[1], blue: color[2], alpha: 1 });
  m.setFloat("variable.tam", tam);
  return m;
}
export const chispa = (d, p, c, tam = 0.15) => seguro(() => d.spawnParticle("grim:chispa", p, mapa(c, tam)));
export const circulo = (d, p, c, tam = 1) => seguro(() => d.spawnParticle("grim:circulo", p, mapa(c, tam)));
export const sello = (d, p, c, tam = 3) => seguro(() => d.spawnParticle("grim:sello", V.mas(p, { x: 0, y: 0.08, z: 0 }), mapa(c, tam)));
export const nativa = (d, id, p) => seguro(() => d.spawnParticle(id, p));
export const sonido = (d, id, p, pitch = 1, volume = 1) => seguro(() => d.playSound(id, p, { pitch, volume }));
export function aro(d, p, r, c, n = 20, tam = 0.2) {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    chispa(d, { x: p.x + Math.cos(a) * r, y: p.y + 0.3, z: p.z + Math.sin(a) * r }, c, tam);
  }
}
export function linea(d, a, b, c, paso = 0.6, tam = 0.18) {
  const v = V.menos(b, a), l = V.largo(v), u = V.norm(v);
  for (let i = 0; i < l; i += paso) chispa(d, V.mas(a, V.por(u, i)), c, tam);
}

/** Entidades que un hechizo puede afectar (nunca el lanzador, sus mascotas ni los libros). */
export function objetivos(p, pos, r, dim = p.dimension) {
  const lista = seguro(() => dim.getEntities({ location: pos, maxDistance: r, excludeFamilies: ["grimorio"], excludeTypes: [LIBRO, "minecraft:item", "minecraft:xp_orb", "minecraft:armor_stand"] })) ?? [];
  return lista.filter((e) => {
    if (e.id === p.id || !e.isValid || !e.getComponent("minecraft:health")) return false;
    if (e.typeId === "minecraft:player") return world.gameRules.pvp;
    return !e.getComponent("minecraft:tameable")?.isTamed && !e.getComponent("minecraft:is_tamed");
  });
}
export const herir = (p, e, n, cause = "magic") => seguro(() => e.applyDamage(n, { cause, damagingEntity: p }));
export const efecto = (e, id, seg, nivel = 0) => seguro(() => e.addEffect(id, Math.round(seg * 20), { amplifier: nivel, showParticles: false }));
export const empujar = (e, x, z, y) => seguro(() => e.applyKnockback({ x, z }, y));
export function alejar(e, desde, fuerza, y = 0.4) {
  const v = V.menos(e.location, desde), l = Math.hypot(v.x, v.z) || 1;
  empujar(e, (v.x / l) * fuerza, (v.z / l) * fuerza, y);
}
export function curar(e, n) {
  const h = seguro(() => e.getComponent("minecraft:health"));
  if (h && h.currentValue > 0) h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n));
}
export const frente = (p) => V.mas(p.getHeadLocation(), V.por(p.getViewDirection(), 1.4));

/** Repite f(i) `veces` veces cada `cada` ticks. Si f devuelve true, se detiene. */
export function repetir(veces, cada, f) {
  let i = 0;
  const id = system.runInterval(() => {
    let fin = true;
    try { fin = f(i++) === true || i >= veces; } catch { /* el jugador salio o cambio de dimension */ }
    if (fin) system.clearRun(id);
  }, cada);
}
/** Primer bloque solido en una direccion, o undefined. */
function choque(d, a, dir, dist) {
  const r = seguro(() => d.getBlockFromRay(a, dir, { maxDistance: dist, includePassableBlocks: false, includeLiquidBlocks: false }));
  return r && V.mas(r.block.location, r.faceLocation);
}
/** Punto (y entidad) que esta mirando el jugador. */
export function mira(p, max = 24) {
  const a = p.getHeadLocation(), dir = p.getViewDirection();
  const tope = choque(p.dimension, a, dir, max) ?? V.mas(a, V.por(dir, max));
  const largo = V.largo(V.menos(tope, a));
  let mejor, dist = largo;
  for (const e of objetivos(p, a, largo + 2)) {
    const v = V.menos(V.mas(e.location, { x: 0, y: 0.9, z: 0 }), a), t = v.x * dir.x + v.y * dir.y + v.z * dir.z;
    if (t > 0 && t < dist && V.largo(V.menos(v, V.por(dir, t))) < 1.3) { mejor = e; dist = t; }
  }
  return { pos: mejor ? mejor.location : V.menos(tope, V.por(dir, 0.3)), entidad: mejor, dir };
}
/** Baja un punto hasta el suelo. */
export function suelo(d, p) { return choque(d, V.mas(p, { x: 0, y: 1, z: 0 }), { x: 0, y: -1, z: 0 }, 20) ?? p; }

/** Proyectil con modelo 3D: o = { modelo, el, color, tam, vel, vida, radio, dano, causa, perfora, golpe, fin, dir, impacto } */
export function proyectil(p, o) {
  const d = p.dimension, vel = o.vel ?? 1.2, r = o.radio ?? 1.5, tocados = new Set();
  const dir = V.norm(o.dir ?? p.getViewDirection());
  let pos = o.desde ?? V.mas(p.getHeadLocation(), V.por(dir, 1.4));
  const m = fx(d, o.modelo, pos, { dir, tam: o.tam, vida: (o.vida ?? 30) + 2 });
  const acabar = () => {
    if (o.impacto) { fx(d, "impacto_" + o.el, pos, { tam: o.impacto, vida: 11 }); sacudir(d, pos, 0.12 * o.impacto, 0.25); }
    o.fin?.(pos); m.cerrar(); return true;
  };
  repetir(o.vida ?? 30, 1, () => {
    const pared = choque(d, pos, dir, vel);
    pos = pared ?? V.mas(pos, V.por(dir, vel));
    m.mover(pos);
    chispa(d, V.menos(pos, V.por(dir, 0.6)), o.color, 0.22);
    if (o.nativa) nativa(d, o.nativa, pos);
    for (const e of objetivos(p, pos, r + 1.2, d)) {
      if (tocados.has(e.id) || V.largo(V.menos(V.mas(e.location, { x: 0, y: 0.9, z: 0 }), pos)) > r + 0.4) continue;
      tocados.add(e.id);
      if (o.dano) herir(p, e, o.dano, o.causa);
      o.golpe?.(e, pos, dir);
      if (!o.perfora) return acabar();
      fx(d, "impacto_" + o.el, V.mas(e.location, { x: 0, y: 1, z: 0 }), { tam: 0.5, vida: 8 });
    }
    if (pared) return acabar();
  });
}
/** Dano en area alrededor de un punto. */
export function estallido(p, pos, r, n, c, extra, causa) {
  for (const e of objetivos(p, pos, r)) { if (n) herir(p, e, n, causa); extra?.(e); }
}
/** Afecta a todo lo que este en un cono frente al jugador. */
export function cono(p, largo, f) {
  const a = p.getHeadLocation(), dir = p.getViewDirection();
  for (const e of objetivos(p, a, largo)) {
    const v = V.norm(V.menos(V.mas(e.location, { x: 0, y: 0.9, z: 0 }), a));
    if (v.x * dir.x + v.y * dir.y + v.z * dir.z > 0.6) f(e, dir);
  }
}

// ---- Bloques temporales: solo reemplazan aire y se guardan por si se cierra el mundo ----
const CLAVE = "grim:temporales";
let temporales = [];
const guardar = () => world.setDynamicProperty(CLAVE, temporales.length ? JSON.stringify(temporales) : undefined);
export function cargarTemporales() {
  try { temporales = JSON.parse(String(world.getDynamicProperty(CLAVE) ?? "[]")); } catch { temporales = []; }
  for (const t of temporales) t.f = 0;
}
export function levantar(d, puntos, tipo, ticks) {
  for (const q of puntos) {
    if (temporales.length >= 300) break;
    const b = seguro(() => d.getBlock(q));
    if (!b?.isAir) continue;
    const { x, y, z } = b.location;
    b.setType(tipo);
    temporales.push({ x, y, z, d: d.id, t: tipo, f: system.currentTick + ticks });
  }
  guardar();
}
system.runInterval(() => {
  if (!temporales.length) return;
  const antes = temporales.length;
  temporales = temporales.filter((t) => {
    if (t.f > system.currentTick) return true;
    const b = seguro(() => world.getDimension(t.d).getBlock(t));
    if (!b) return true; // chunk sin cargar: se reintenta despues
    if (b.typeId === t.t) b.setType("minecraft:air");
    return false;
  });
  if (temporales.length !== antes) guardar();
}, 10);
