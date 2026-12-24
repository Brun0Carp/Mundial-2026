// Modelos 3D animados de los hechizos (entidades grim:fx_*)
import { system } from "@minecraft/server";
import { V, seguro } from "./magia.js";

const vivos = new Set();
export const idsEfectos = () => new Set([...vivos].map((x) => x.id));
export const angulos = (d) => ({ giro: (Math.atan2(-d.x, d.z) * 180) / Math.PI, inclina: (-Math.asin(Math.max(-1, Math.min(1, d.y))) * 180) / Math.PI });
const lim = (v, a, b) => Math.max(a, Math.min(b, v));

/**
 * Muestra un modelo. o: { dir, tam, largo, vida (ticks), sigue (entidad), alto }
 * Devuelve { mover(pos, dir, largo), cerrar() }.
 */
export function fx(dim, nombre, pos, o = {}) {
  const e = seguro(() => dim.spawnEntity("grim:fx_" + nombre, pos));
  if (!e) return { mover() {}, cerrar() {} };
  const x = { e, id: e.id, fin: system.currentTick + (o.vida ?? 30), sigue: o.sigue, alto: o.alto ?? 0, dim: dim.id };
  const orientar = (dir, largo) => {
    if (dir) { const a = angulos(dir); e.setProperty("grim:giro", lim(a.giro, -180, 180)); e.setProperty("grim:inclina", lim(a.inclina, -90, 90)); }
    if (largo !== undefined) e.setProperty("grim:largo", lim(largo, 0.1, 48));
  };
  orientar(o.dir, o.largo);
  if (o.tam) e.setProperty("grim:tam", lim(o.tam, 0.1, 6));
  vivos.add(x);
  return {
    mover(p, dir, largo) { if (e.isValid) { e.teleport(p); orientar(dir, largo); } },
    cerrar() { x.fin = Math.min(x.fin, system.currentTick); },
  };
}
system.runInterval(() => {
  for (const x of vivos) {
    if (!x.e.isValid) { vivos.delete(x); continue; }
    if (x.sigue) {
      const s = x.sigue;
      if (!s.isValid || s.dimension.id !== x.dim) x.fin = Math.min(x.fin, system.currentTick);
      else seguro(() => x.e.teleport(V.mas(s.location, { x: 0, y: x.alto, z: 0 })));
    }
    if (system.currentTick >= x.fin + 7) { x.e.remove(); vivos.delete(x); }
    else if (system.currentTick >= x.fin && !x.cierra) { x.cierra = true; x.e.setProperty("grim:fin", true); } // se encoge y desaparece
  }
}, 1);

/** Temblor de camara para los jugadores cercanos. */
export function sacudir(dim, pos, fuerza = 0.3, seg = 0.4) {
  for (const p of seguro(() => dim.getPlayers({ location: pos, maxDistance: 18 })) ?? []) seguro(() => p.runCommand(`camerashake add @s ${fuerza} ${seg} positional`));
}
