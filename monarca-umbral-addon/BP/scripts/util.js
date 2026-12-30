import { world, system, MolangVariableMap } from "@minecraft/server";

// Daño causado por habilidades del add-on: se apunta para no multiplicarlo otra vez al recibir el evento.
const own = new Map();
export const markOwn = (id) => own.set(id, system.currentTick);
export const unmarkOwn = (id) => own.delete(id);
export function isOwnDamage(id) { const t = own.get(id); if (t === undefined) return false; own.delete(id); return system.currentTick - t <= 1; }
export const DIMS = ["overworld", "nether", "the_end"];
export const FAMILY = "umbral_sombra";
export const now = () => system.currentTick;
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const ok = (e) => { try { return !!e && e.isValid; } catch { return false; } };
export const attempt = (f, d) => { try { return f(); } catch { return d; } };
export const isShadow = (e) => attempt(() => e.typeId.startsWith("umbral:s_"), false);
export const isPlayer = (e) => attempt(() => e.typeId === "minecraft:player", false);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
export const flat = (from, to) => { const x = to.x - from.x, z = to.z - from.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l }; };
export const mid = (e) => { const l = e.location; return { x: l.x, y: l.y + 0.9, z: l.z }; };
export const hpOf = (e) => attempt(() => e.getComponent("minecraft:health"), undefined);
export const alive = (e) => ok(e) && (hpOf(e)?.currentValue ?? 0) > 0;
export const family = (e, f) => attempt(() => e.getComponent("minecraft:type_family").hasTypeFamily(f), false);

/** ¿Es un objetivo hostil al que las habilidades de área pueden dañar? */
export function hostile(e) {
  return alive(e) && !isPlayer(e) && !isShadow(e) && !attempt(() => e.getComponent("minecraft:tameable")?.isTamed, false)
    && (family(e, "monster") || e.hasTag("umbral_prueba"));
}
export function enemies(dim, location, maxDistance, primary) {
  const l = attempt(() => dim.getEntities({ location, maxDistance, excludeFamilies: [FAMILY], excludeTypes: ["minecraft:player", "minecraft:item"] }), []);
  return l.filter((e) => hostile(e) || (primary && e.id === primary.id && alive(e)));
}

export function heal(e, n) {
  const h = hpOf(e); if (!h || h.currentValue <= 0) return;
  attempt(() => h.setCurrentValue(Math.min(h.effectiveMax, h.currentValue + n)));
}
export function eff(e, id, secs, amp = 0, show = true) { attempt(() => e.addEffect(id, Math.max(1, Math.round(secs * 20)), { amplifier: amp, showParticles: show })); }
export function knock(e, dir, h, v) { attempt(() => e.applyKnockback({ x: dir.x * h, z: dir.z * h }, v)); }

const COL = new Map();
function color(hex) {
  let m = COL.get(hex);
  if (!m) {
    m = new MolangVariableMap();
    const v = parseInt(hex, 16);
    m.setColorRGB("variable.color", { red: (v >> 16) / 255, green: ((v >> 8) & 255) / 255, blue: (v & 255) / 255 });
    COL.set(hex, m);
  }
  return m;
}
export function spark(dim, loc, hex = "8a3dff") { attempt(() => dim.spawnParticle("umbral:chispa", loc, color(hex))); }
export function luz(dim, id, loc, hex) { attempt(() => dim.spawnParticle(`umbral:${id}`, loc, color(hex))); }
export function burst(dim, loc, hex) { attempt(() => dim.spawnParticle("umbral:estallido", loc, color(hex))); }
export function smoke(dim, loc) { attempt(() => dim.spawnParticle("umbral:bruma", loc)); }
export function line(dim, a, b, hex) {
  const d = dist(a, b), n = clamp(Math.round(d * 1.5), 1, 24);
  for (let i = 1; i <= n; i++) spark(dim, { x: a.x + (b.x - a.x) * i / n, y: a.y + (b.y - a.y) * i / n, z: a.z + (b.z - a.z) * i / n }, hex);
}
export function ring(dim, c, r, hex, n = 16) {
  for (let i = 0; i < n; i++) { const t = i / n * Math.PI * 2; spark(dim, { x: c.x + Math.cos(t) * r, y: c.y + 0.3, z: c.z + Math.sin(t) * r }, hex); }
}
export function sound(dim, id, loc, volume = 1, pitch = 1) { attempt(() => dim.playSound(id, loc, { volume, pitch })); }
export const later = (t, f) => system.runTimeout(() => { try { f(); } catch (e) { console.warn(`[Umbral] ${e}\n${e?.stack}`); } }, Math.max(1, t));
export const dimOf = (id) => world.getDimension(id);
/** Devuelve un punto libre (2 bloques de aire) cercano a `loc`. */
export function freeSpot(dim, loc) {
  for (let i = 0; i < 10; i++) {
    const x = loc.x + (Math.random() - 0.5) * 6, z = loc.z + (Math.random() - 0.5) * 6;
    for (const dy of [0, 1, -1, 2]) {
      const p = { x: Math.floor(x) + 0.5, y: Math.floor(loc.y) + dy, z: Math.floor(z) + 0.5 };
      const free = attempt(() => { const b = dim.getBlock(p); return b && !b.isLiquid && b.isAir && b.above().isAir && !b.below().isAir; }, false);
      if (free) return p;
    }
  }
  return { ...loc };
}
