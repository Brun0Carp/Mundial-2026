// Puesta en escena: charcos de sombra, surgir del suelo, hundirse y reverencia.
import { world } from "@minecraft/server";
import { ok, attempt, eff, later, sound, flat, DIMS } from "./util.js";

const vivos = new Set(); // ids de charcos en uso
export const POSE = { normal: 0, surgir: 1, reverencia: 2, hundir: 3 };
export const T_SURGIR = 32; // ticks que dura la animación
export const pose = (e, n) => attempt(() => e.setProperty("umbral:pose", n));
export const efecto = (dim, id, at) => attempt(() => dim.spawnParticle(`umbral:${id}`, at));
/** Altura del suelo bajo (o sobre) un punto. */
export function suelo(dim, p, alto = 4, bajo = 6) {
  for (let dy = 0; dy <= bajo + alto; dy++) {
    const y = Math.floor(p.y) + (dy <= bajo ? -dy : dy - bajo);
    const b = attempt(() => dim.getBlock({ x: p.x, y: y - 1, z: p.z })), a = b && attempt(() => b.above());
    if (b && a && !b.isAir && !b.isLiquid && attempt(() => b.isSolid ?? true, true) && (a.isAir || !attempt(() => a.isSolid ?? false, false)) && !a.isLiquid) return { x: p.x, y, z: p.z };
  }
}
export function mirar(e, a) { const d = flat(e.location, a); attempt(() => e.setRotation({ x: 0, y: Math.atan2(-d.x, d.z) * 180 / Math.PI })); }
/** Abre un charco. fase 0: eco que espera; 1: invocación. */
export function charco(dim, at, radio, fase = 1, ticks = 50) {
  const e = attempt(() => dim.spawnEntity("umbral:charco", { x: at.x, y: at.y + 0.01, z: at.z })); if (!e) return;
  attempt(() => { e.setProperty("umbral:radio", Math.min(12, Math.max(0.3, radio)) + 0.001); e.setProperty("umbral:fase", fase); });
  vivos.add(e.id); if (ticks) later(ticks, () => cerrar(e));
  return e;
}
export function cerrar(e) { if (!e) return; if (!ok(e)) return; const id = e.id; attempt(() => { e.nameTag = ""; e.setProperty("umbral:fase", 2); }); later(10, () => { vivos.delete(id); if (ok(e)) e.remove(); }); }
/** Deja quieta a una sombra mientras actúa. */
export const quieta = (e, ticks) => { attempt(() => e.clearVelocity()); eff(e, "slowness", ticks / 20, 9, false); eff(e, "resistance", ticks / 20, 4, false); };
export function surgir(e, mira) {
  quieta(e, T_SURGIR + 2); if (mira) { mirar(e, mira); later(2, () => { if (ok(e)) mirar(e, mira); }); }
  const dim = e.dimension, l = { ...e.location };
  later(8, () => { efecto(dim, "sombra_brote", { x: l.x, y: l.y + 0.2, z: l.z }); efecto(dim, "sombra_brillo", { x: l.x, y: l.y + 0.2, z: l.z }); });
  for (const t of [3, 14, 22]) later(t, () => { efecto(dim, "sombra_humo", { x: l.x, y: l.y + 0.3, z: l.z }); efecto(dim, "sombra_motas", { x: l.x, y: l.y + 0.4, z: l.z }); });
  later(T_SURGIR, () => { if (ok(e) && attempt(() => e.getProperty("umbral:pose")) === POSE.surgir) pose(e, POSE.normal); });
}
/** La sombra se hunde y desaparece. */
export function hundir(e) {
  if (!ok(e)) return; const dim = e.dimension, l = { ...e.location }; attempt(() => { e.nameTag = ""; }); quieta(e, 20); pose(e, POSE.hundir);
  const g = suelo(dim, l, 1, 3); if (g) charco(dim, g, 1, 0, 14);
  efecto(dim, "sombra_humo", { x: l.x, y: l.y + 0.6, z: l.z }); later(15, () => { if (ok(e)) e.remove(); });
}
/** Título en letras separadas, bajo el centro de la pantalla. */
export function grito(pl) {
  attempt(() => pl.onScreenDisplay.setTitle(" ", { subtitle: "§b§lS  U  R  G  E", fadeInDuration: 4, stayDuration: 24, fadeOutDuration: 14 }));
  attempt(() => pl.runCommand("camerashake add @s 0.12 0.7 positional"));
  sound(pl.dimension, "mob.warden.emerge", pl.location, 0.7, 0.8); sound(pl.dimension, "mob.wither.spawn", pl.location, 0.25, 0.6);
}
/** Quita charcos que quedaron de otra sesión. */
export function limpiarCharcos() { for (const d of DIMS) for (const e of attempt(() => world.getDimension(d).getEntities({ type: "umbral:charco" }), [])) if (!vivos.has(e.id)) attempt(() => e.remove()); }
