// Bola de Fuego: proyectil con modelo propio (umbral:bola_fuego) que estalla en umbral:bola_impacto.
import { system, world } from "@minecraft/server";
import { ok, alive, attempt, hostile, enemies, mid, dist, flat, knock, later, sound, clamp, DIMS } from "./util.js";
import { damage } from "./fx.js";
const VEL = 0.9, VIDA = 45, RADIO = 3.2, ALTO = 0.675; // ALTO: del suelo del modelo a su centro
const vivas = new Set();
const suma = (a, d, k) => ({ x: a.x + d.x * k, y: a.y + d.y * k, z: a.z + d.z * k });
const fx = (dim, id, at) => attempt(() => dim.spawnParticle(`umbral:${id}`, at));

/** Lanza la bola desde `src` en la dirección `dir` (unitaria). n = daño del impacto directo. */
export function lanzarBola(src, from, dir, n) {
  const dim = src.dimension, e = attempt(() => dim.spawnEntity("umbral:bola_fuego", { ...from, y: from.y - ALTO })); if (!e) return;
  attempt(() => e.setProperty("umbral:inclinacion", clamp(-Math.asin(clamp(dir.y, -1, 1)) * 180 / Math.PI, -90, 90)));
  attempt(() => e.setRotation({ x: 0, y: Math.atan2(-dir.x, dir.z) * 180 / Math.PI }));
  vivas.add({ e, dim, src, dir, n, t: 0 }); sound(dim, "mob.ghast.fireball", from, 0.9, 0.8);
  return e;
}
function golpe(b, at) { // ¿choca en este tramo? → punto exacto
  const h = attempt(() => b.dim.getEntitiesFromRay(at, b.dir, { maxDistance: VEL + 0.4 }), []).filter((x) => hostile(x.entity)).sort((x, y) => x.distance - y.distance)[0];
  const m = attempt(() => b.dim.getBlockFromRay(at, b.dir, { maxDistance: VEL + 0.4, includePassableBlocks: false, includeLiquidBlocks: false }));
  const dm = m ? dist(at, { x: m.block.location.x + m.faceLocation.x, y: m.block.location.y + m.faceLocation.y, z: m.block.location.z + m.faceLocation.z }) : Infinity;
  if (h && h.distance <= dm) return { p: suma(at, b.dir, Math.max(0, h.distance)), t: h.entity };
  if (m) return { p: suma(at, b.dir, Math.max(0, dm - 0.35)) };
  const c = enemies(b.dim, at, 2.5).find((x) => dist(mid(x), at) < 0.9); if (c) return { p: at, t: c };
}
function estallar(b, p, directo) {
  const { dim, src } = b;
  const i = attempt(() => dim.spawnEntity("umbral:bola_impacto", { ...p, y: p.y - ALTO })); if (i) later(20, () => { if (ok(i)) i.remove(); });
  for (const id of ["fuego_destello", "fuego_llamas", "fuego_chispas", "fuego_humo", "fuego_ascuas"]) fx(dim, id, p);
  sound(dim, "random.explode", p, 1, 1.15); sound(dim, "mob.blaze.shoot", p, 0.7, 0.6);
  attempt(() => dim.runCommand(`execute positioned ${p.x.toFixed(2)} ${p.y.toFixed(2)} ${p.z.toFixed(2)} run camerashake add @a[r=14] 0.35 0.25 positional`));
  for (const v of enemies(dim, p, RADIO + 1, directo)) {
    const k = v.id === directo?.id ? 1 : 0.7 * (1 - 0.6 * clamp(dist(p, mid(v)) / RADIO, 0, 1));
    damage({ s: src, o: src, delay: 0 }, v, b.n * k); attempt(() => v.setOnFire(4, true)); knock(v, flat(p, v.location), 0.7 * k, 0.35);
  }
}
export function initBola() {
  // Restos de una sesión anterior
  later(40, () => { for (const d of DIMS) for (const t of ["umbral:bola_fuego", "umbral:bola_impacto"]) for (const e of attempt(() => world.getDimension(d).getEntities({ type: t }), [])) if (![...vivas].some((b) => b.e.id === e.id)) e.remove(); });
  system.runInterval(() => {
    for (const b of vivas) {
      if (!ok(b.e)) { vivas.delete(b); continue; }
      const l = b.e.location, at = { ...l, y: l.y + ALTO }, h = golpe(b, at);
      if (h || ++b.t > VIDA) { vivas.delete(b); b.e.remove(); estallar(b, h?.p ?? at, h?.t); continue; }
      fx(b.dim, "fuego_estela", suma(at, b.dir, -0.35));
      attempt(() => { b.e.clearVelocity(); b.e.applyImpulse(suma({ x: 0, y: 0, z: 0 }, b.dir, VEL)); });
    }
  }, 1);
}
