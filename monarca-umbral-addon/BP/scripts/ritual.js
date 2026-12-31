// Puesta en escena: charcos de sombra, surgir del suelo, hundirse y reverencia.
import { world } from "@minecraft/server";
import { ok, attempt, eff, later, sound, flat, luz, enemies, knock, dist, clamp, DIMS } from "./util.js";

const vivos = new Set(); // ids de charcos en uso
export const POSE = { normal: 0, surgir: 1, reverencia: 2, hundir: 3, jefe: 4 };
export const T_SURGIR = 32, T_JEFE = 84; // ticks que dura cada animación
const JEFE = { warden: "mob.warden.roar", wither: "mob.wither.spawn", ender_dragon: "mob.enderdragon.growl", elder_guardian: "mob.elderguardian.curse" };
export const esJefe = (t) => t in JEFE;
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
export function surgir(e, mira, jefe = false) {
  const T = jefe ? T_JEFE : T_SURGIR; if (jefe) pose(e, POSE.jefe);
  quieta(e, T + 2); if (mira) { mirar(e, mira); later(2, () => { if (ok(e)) mirar(e, mira); }); }
  const dim = e.dimension, l = { ...e.location };
  if (jefe) for (const t of [20, 34, 48, 60, 72]) later(t, () => efecto(dim, "sombra_humo", { x: l.x, y: l.y + 0.4, z: l.z }));
  else later(8, () => { efecto(dim, "sombra_brote", { x: l.x, y: l.y + 0.2, z: l.z }); efecto(dim, "sombra_brillo", { x: l.x, y: l.y + 0.2, z: l.z }); });
  for (const t of [3, 14, 22]) later(t, () => { efecto(dim, "sombra_humo", { x: l.x, y: l.y + 0.3, z: l.z }); efecto(dim, "sombra_motas", { x: l.x, y: l.y + 0.4, z: l.z }); });
  later(T, () => { if (ok(e) && attempt(() => e.getProperty("umbral:pose")) === (jefe ? POSE.jefe : POSE.surgir)) pose(e, POSE.normal); });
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
// ───────── Ritual de los jefes ─────────
const niebla = (pl, on) => attempt(() => pl.runCommand(on ? "fog @s push umbral:eclipse umbral_ritual" : "fog @s remove umbral_ritual"));
const temblor = (dim, p, f, t) => attempt(() => dim.runCommand(`execute positioned ${p.x.toFixed(1)} ${p.y.toFixed(1)} ${p.z.toFixed(1)} run camerashake add @a[r=32] ${f} ${t} positional`));
function decorar(dim, tipo, at, props, ticks) {
  const e = attempt(() => dim.spawnEntity(`umbral:${tipo}`, at)); if (!e) return;
  vivos.add(e.id); const id = e.id; attempt(() => { for (const k in props) e.setProperty(`umbral:${k}`, props[k]); }); later(ticks, () => { vivos.delete(id); if (ok(e)) e.remove(); }); return e;
}
/** Eclipse detrás del jefe, a la vista del jugador. Si hay techo o pared cerca, se acerca y se achica. */
function eclipse(pl, at) {
  const dim = pl.dimension, o = pl.getHeadLocation(), f = flat(o, at), sube = 0.42, m = Math.hypot(1, sube), dir = { x: f.x / m, y: sube / m, z: f.z / m };
  const h = attempt(() => dim.getBlockFromRay(o, dir, { maxDistance: 26, includePassableBlocks: false, includeLiquidBlocks: false })), libre = h ? dist(o, h.block.location) - 2 : 25, d = Math.min(25, libre);
  if (d < 7) return; // bajo tierra no cabe: queda solo la oscuridad
  const e = decorar(dim, "eclipse", { x: o.x + dir.x * d, y: o.y + dir.y * d, z: o.z + dir.z * d }, { tam: clamp(d * 0.17, 0.8, 4.25) + 0.001 }, 88); if (e) mirar(e, o);
}
/** Acompaña el surgir de un jefe: 4 segundos. */
export function ritualJefe(pl, e, tipo, nombre, rango, hex) {
  const dim = e.dimension, l = { ...e.location }, cerca = attempt(() => dim.getPlayers({ location: l, maxDistance: 40 }), [pl]);
  for (const q of cerca) { niebla(q, true); later(86, () => { if (ok(q)) niebla(q, false); }); }
  eclipse(pl, l); decorar(dim, "cristales", { x: l.x, y: l.y - 0.02, z: l.z }, { rango }, 74);
  sound(dim, "mob.warden.heartbeat", l, 2, 0.5); for (const t of [16, 32, 48]) later(t, () => sound(dim, "mob.warden.heartbeat", l, 2, 0.6)); sound(dim, "ambient.weather.thunder", l, 0.8, 0.6);
  for (const t of [30, 40]) later(t, () => { temblor(dim, l, 0.35, 0.3); sound(dim, "random.explode", l, 0.6, 0.5); efecto(dim, "sombra_brote", l); efecto(dim, "jefe_polvo", l); });
  for (const t of [12, 24, 36, 50, 58]) later(t, () => luz(dim, "jefe_rayos", l, hex));
  later(67, () => { // rugido
    const a = ok(e) ? e.location : l; sound(dim, JEFE[tipo], a, 1.6, 0.75); temblor(dim, a, 0.8, 0.9); luz(dim, "jefe_onda", a, hex); efecto(dim, "jefe_polvo", a); luz(dim, "jefe_rayos", a, hex); luz(dim, "ascenso_haces", a, hex);
    for (const v of enemies(dim, a, 9)) { knock(v, flat(a, v.location), 2, 0.5); eff(v, "slowness", 3, 2); }
    if (ok(pl)) attempt(() => pl.onScreenDisplay.setTitle(" ", { subtitle: `§b§l${nombre.toUpperCase()}§r\n§7Soberano de las sombras`, fadeInDuration: 3, stayDuration: 34, fadeOutDuration: 14 }));
  });
}
/** Encierra al objetivo en sombra y lo rompe en pedazos. Devuelve los ticks que tarda. */
export function juicio(v, w, h, rango, hex) {
  const dim = v.dimension, l = { ...v.location }; luz(dim, "jefe_rayos", l, hex); sound(dim, "ambient.weather.thunder", l, 0.7, 1.4); sound(dim, "random.glass", l, 0.8, 0.5);
  eff(v, "slowness", 0.9, 9, false); decorar(dim, "prision", l, { rango, ancho: clamp(w * 1.35, 0.4, 4.4) + 0.001, alto: clamp(h * 1.12, 0.5, 4.4) + 0.001 }, 15);
  later(15, () => { const p = ok(v) ? v.location : l; luz(dim, "jefe_fragmentos", p, hex); luz(dim, "jefe_rayos", p, hex); sound(dim, "random.glass", p, 1.2, 0.7); sound(dim, "random.explode", p, 0.5, 1.4); });
  return 15;
}
export function initRitual() {
  // Por si alguien salió del mundo a mitad de un ritual.
  world.afterEvents.playerSpawn.subscribe((ev) => { if (ev.initialSpawn) niebla(ev.player, false); });
  later(5, () => { for (const pl of world.getAllPlayers()) niebla(pl, false); }); // al arrancar aún no se puede consultar el mundo
}
/** Quita efectos que quedaron de otra sesión. */
export function limpiarCharcos() { for (const d of DIMS) for (const t of ["charco", "eclipse", "cristales", "prision"]) for (const e of attempt(() => world.getDimension(d).getEntities({ type: `umbral:${t}` }), [])) if (!vivos.has(e.id)) attempt(() => e.remove()); }
