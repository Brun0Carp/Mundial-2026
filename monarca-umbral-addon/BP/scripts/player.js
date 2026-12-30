// Perfil del jugador: nivel, estadísticas, maná, rango y misiones.
import { world, system } from "@minecraft/server";
import { attempt, clamp, eff, hpOf, heal, burst, mid, sound, ok } from "./util.js";

export const MAX_LEVEL = 100;
export const STATS = {
  fue: { n: "Fuerza", i: "§c", d: "+2% de daño por punto" },
  agi: { n: "Agilidad", i: "§a", d: "Más velocidad y esquiva (hasta 35%)" },
  vit: { n: "Vitalidad", i: "§6", d: "Más corazones y menos daño recibido" },
  int: { n: "Inteligencia", i: "§9", d: "Más maná y sombras más fuertes" },
  per: { n: "Percepción", i: "§e", d: "Golpes críticos y mejor extracción" },
};
export const GRADES = [[1, "E", "§7"], [10, "D", "§a"], [20, "C", "§b"], [35, "B", "§9"], [50, "A", "§d"], [70, "S", "§6"], [90, "S+", "§c"]];
export const gradeOf = (l) => GRADES.filter((g) => l >= g[0]).pop();
export const className = (p) => (p.cls === 0 ? "Cazador" : p.lvl >= 40 ? "Soberano Umbral" : "Invocador Umbral");
export const xpNeed = (l) => 30 + 15 * l + l * l;
export const maxMana = (p) => 50 + p.lvl * 4 + p.st.int * 5;
export const maxActive = (p) => (p.cls ? clamp(2 + Math.floor(p.lvl / 8) + Math.floor(p.st.int / 20), 2, 16) : 0);
export const maxStore = (p) => clamp(15 + p.lvl + Math.floor(p.st.int / 2), 15, 120);

const KEY = "umbral:perfil";
const cache = new Map();
const fresh = () => ({
  v: 1, lvl: 1, xp: 0, pts: 0, gold: 0, cls: 0, mana: 60, skill: "velo", mode: "agresivo", given: false, started: false, next: 1,
  st: { fue: 0, agi: 0, vit: 0, int: 0, per: 0 }, sh: [], day: -1, q: { k: 0, w: 0, m: 0, done: false },
  opt: { hud: true, speed: true, penal: false, plate: 0, classic: false, aura: 0 },
});

export function getP(player) {
  let p = cache.get(player.id);
  if (p) return p;
  const raw = player.getDynamicProperty(KEY), base = fresh();
  p = base;
  if (typeof raw === "string") {
    const o = attempt(() => JSON.parse(raw));
    if (o) p = { ...base, ...o, st: { ...base.st, ...o.st }, q: { ...base.q, ...o.q }, opt: { ...base.opt, ...o.opt } };
    else console.warn("[Umbral] perfil dañado, se crea uno nuevo");
  }
  // Las sombras se guardan compactas: [id, mob, nivel, xp, nombre]
  p.sh = p.sh.map((a) => ({ i: a[0], t: a[1], l: a[2], x: a[3], n: a[4] || "", down: 0 }));
  p.cd = {}; p.pendingXp = 0; p.dirty = false;
  cache.set(player.id, p);
  return p;
}
export function save(player) {
  const p = cache.get(player.id); if (!p || !ok(player)) return;
  const { cd, pendingXp, dirty, ...o } = p;
  o.sh = p.sh.map((s) => [s.i, s.t, s.l, Math.round(s.x), s.n]);
  o.mana = Math.round(p.mana);
  player.setDynamicProperty(KEY, JSON.stringify(o));
  p.dirty = false;
}
export const forget = (id) => cache.delete(id);
export const addGold = (pl, n) => { const p = getP(pl); p.gold += n; p.dirty = true; };
export const addMana = (pl, n) => { const p = getP(pl); p.mana = clamp(p.mana + n, 0, maxMana(p)); };

export function applyStats(player) {
  const p = getP(player), amp = Math.min(24, Math.floor(p.st.vit / 4) - 1);
  const cur = attempt(() => player.getEffect("health_boost")?.amplifier, undefined) ?? -1;
  if (cur !== amp) {
    if (cur >= 0) attempt(() => player.removeEffect("health_boost"));
    if (amp >= 0) attempt(() => player.addEffect("health_boost", 19999999, { amplifier: amp, showParticles: false }));
  }
  const sp = Math.min(3, Math.floor(p.st.agi / 20)) - 1;
  if (p.opt.speed && sp >= 0) eff(player, "speed", 13, sp, false);
}

export function setLevel(player, lvl) {
  const p = getP(player), d = clamp(lvl, 1, MAX_LEVEL) - p.lvl;
  if (d <= 0) return;
  p.lvl += d; p.pts += d * 3; p.xp = 0; p.mana = maxMana(p); celebrate(player, p, d); save(player);
}
function celebrate(player, p, gained) {
  const g = gradeOf(p.lvl);
  player.onScreenDisplay.setTitle("§5§l¡SUBISTE DE NIVEL!", { subtitle: `§fNivel §d${p.lvl}§f · Rango ${g[2]}${g[1]}`, fadeInDuration: 5, stayDuration: 35, fadeOutDuration: 10 });
  player.sendMessage(`§5[Sistema]§r Nivel ${p.lvl}. Ganaste §d${gained * 3}§r puntos de estadística.`);
  if (p.cls === 0 && p.lvl >= 10 && p.lvl - gained < 10) player.sendMessage("§5[Sistema]§d Prueba del Despertar disponible. Ábrela desde el Núcleo del Sistema.");
  heal(player, 999); burst(player.dimension, mid(player), "a04bff"); sound(player.dimension, "random.levelup", player.location, 1, 0.8);
}
export function addXp(player, n) {
  const p = getP(player); if (p.lvl >= MAX_LEVEL) return;
  p.xp += n; let g = 0;
  while (p.lvl < MAX_LEVEL && p.xp >= xpNeed(p.lvl)) { p.xp -= xpNeed(p.lvl); p.lvl++; p.pts += 3; g++; }
  if (p.lvl >= MAX_LEVEL) p.xp = 0;
  if (g) { p.mana = maxMana(p); celebrate(player, p, g); save(player); } else p.dirty = true;
}

// ───────── Misiones diarias ─────────
export const quests = (p) => {
  const k = 1 + Math.floor(p.lvl / 15);
  return [{ id: "k", n: "Derrota enemigos", need: 10 * k }, { id: "w", n: "Recorre bloques", need: 400 * k }, { id: "m", n: "Rompe bloques", need: 30 * k }];
};
export function questAdd(player, id, n) {
  const p = getP(player); if (p.q.done) return;
  p.q[id] += n; p.dirty = true;
  if (quests(p).every((q) => p.q[q.id] >= q.need)) {
    p.q.done = true; p.pts += 3; p.gold += 40 + p.lvl;
    player.sendMessage(`§5[Sistema]§a ¡Entrenamiento diario completado! §r+3 puntos, +${40 + p.lvl} Esencia y curación total.`);
    heal(player, 999); p.mana = maxMana(p); sound(player.dimension, "random.toast", player.location);
    addXp(player, 60 + p.lvl * 10); save(player);
  }
}
export function questDay(player) {
  const p = getP(player), day = world.getDay();
  if (p.day === day) return;
  const failed = p.day >= 0 && !p.q.done;
  p.day = day; p.q = { k: 0, w: 0, m: 0, done: false };
  if (failed && p.opt.penal) {
    player.sendMessage("§5[Sistema]§c No completaste el entrenamiento. Penalización: Peso del Vacío (3 min).");
    eff(player, "slowness", 180, 0); eff(player, "weakness", 180, 0);
  }
  player.sendMessage("§5[Sistema]§r Nuevo entrenamiento diario disponible.");
  save(player);
}
