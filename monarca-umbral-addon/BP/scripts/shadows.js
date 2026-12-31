// Ejército: ecos de los caídos, extracción, invocación, nivelación e IA de habilidades.
import { world, system } from "@minecraft/server";
import { MOBS, RANKS, rankOf, TIER_LEVEL, mobKey } from "./mobs.js";
import { now, ok, alive, attempt, clamp, dist, hpOf, mid, burst, luz, ring, sound, later, isShadow, FAMILY, DIMS, freeSpot } from "./util.js";
import { getP, save, maxActive, maxStore } from "./player.js";
import { run } from "./fx.js";
import { plate } from "./ui.js";
import { POSE, T_SURGIR, T_JEFE, esJefe, ritualJefe, juicio, initRitual, pose, charco, cerrar, surgir, hundir, quieta, mirar, suelo, grito, efecto, limpiarCharcos } from "./ritual.js";

/** clave "idJugador|idSombra" → { e, pid, rec, cd, miss } */
export const active = new Map();
const echoes = []; // restos de enemigos: { pid, t, dim, at, until, tries }

const keyOf = (pid, i) => `${pid}|${i}`;
export const infoOf = (e) => (isShadow(e) ? active.get(attempt(() => e.getDynamicProperty("k"))) : undefined);
export const activeOf = (pid) => [...active.values()].filter((a) => a.pid === pid);
export const alliesOf = (o) => (ok(o) ? activeOf(o.id).map((a) => a.e).filter(ok) : []);
export const ownerOf = (e) => { const a = infoOf(e); return a && world.getAllPlayers().find((p) => p.id === a.pid); };
export const isOut = (pid, rec) => active.has(keyOf(pid, rec.i));
export const shadowName = (r) => r.n || MOBS[r.t].n;
/** Actualiza la placa sobre la cabeza solo si algo cambió. */
export function refresh(a, p) {
  if (!ok(a.e)) return;
  if (now() - a.nace < a.sale - 4) return; // la placa aparece cuando ya salió del suelo
  const h = hpOf(a.e); if (!h) return;
  const t = plate(a.rec, shadowName(a.rec), h.currentValue, h.effectiveMax, meleeDamage(a.rec, p), p.opt.plate);
  if (t !== a.tag) { a.e.nameTag = t; a.tag = t; }
}
/** Aura en el cliente: 2 completa · 1 ligera · 0 sin aura. */
const MAX_COMPLETAS = 6; // con más sombras fuera, el resto usa el aura ligera para que el juego no se trabe
const aura = (e, p, n = 0) => attempt(() => e.setProperty("umbral:aura", Math.min(2 - (p.opt.aura ?? 0), n >= MAX_COMPLETAS ? 1 : 2)));
const COLOR_RANGO = ["7fb4d8", "d6efff", "46f0a4", "3f92ff", "ffb02e", "ff3f58", "c85cff"]; // igual que tools/sombras/rangos.mjs
/** Cambia el aspecto. Apaga y enciende el aura para que las partículas tomen el color nuevo. */
function aspecto(e, r, pl) {
  attempt(() => { e.setProperty("umbral:rango", r); e.setProperty("umbral:aura", 0); });
  later(3, () => { const i = activeOf(pl.id).findIndex((a) => a.e.id === e.id); if (ok(e) && i >= 0) aura(e, getP(pl), i); });
}
export const auraAll = (player) => { activeOf(player.id).forEach((a, i) => { if (ok(a.e)) aura(a.e, getP(player), i); }); };
export const refreshAll = (player) => { for (const a of activeOf(player.id)) refresh(a, getP(player)); };
export const need = (l) => 15 + l * 10;
/** Potencia de habilidades: nivel de la sombra + Inteligencia del dueño. */
export const power = (rec, p) => (1 + rec.l * 0.025) * (1 + p.st.int * 0.008) * (rankOf(rec.l) >= 4 ? 1.25 : 1);
export const meleeDamage = (rec, p) => MOBS[rec.t].dm * RANKS[rankOf(rec.l)].dm * (1 + rec.l * 0.015) * (1 + p.st.int * 0.008);

// ───────── Ecos y extracción ─────────
export function addEcho(player, t, dim, at) {
  const mine = echoes.filter((e) => e.pid === player.id);
  if (mine.length >= 12) quitarEco(mine[0]);
  const d = world.getDimension(dim), g = suelo(d, at) ?? { ...at }, e = { pid: player.id, t, dim, at: g, until: now() + 1200, tries: 3 };
  e.charco = charco(d, g, ancho(t) * 0.8, 0, 0); if (e.charco) attempt(() => { e.charco.nameTag = "§b§lSURGE"; });
  efecto(d, "sombra_humo", { x: g.x, y: g.y + 0.4, z: g.z }); echoes.push(e);
}
const ancho = (t) => 0.9 + MOBS[t].w * 0.9;
function quitarEco(e) { const i = echoes.indexOf(e); if (i >= 0) echoes.splice(i, 1); cerrar(e.charco); }
export const chance = (p, t) => clamp(0.8 - [0, 0, 0.05, 0.12, 0.22, 0.4, 0.55][MOBS[t].t] + p.st.per * 0.004 + p.lvl * 0.004, 0.1, 1);

export function extract(player) {
  const p = getP(player), dim = player.dimension;
  if (!p.cls) { player.sendMessage("§5[Sistema]§c Aún no has despertado. Alcanza el nivel 10 y supera la Prueba del Despertar."); return 0; }
  const near = echoes.filter((e) => e.pid === player.id && e.dim === dim.id && dist(e.at, player.location) <= 12);
  if (!near.length) { player.onScreenDisplay.setActionBar("§8No hay ecos cerca. Derrota a un enemigo primero."); return 0; }
  if (p.mana < 10) { player.onScreenDisplay.setActionBar("§9Maná insuficiente (10)"); return 0; }
  p.mana -= 10;
  grito(player);
  let got = 0;
  for (const e of near) {
    if (p.sh.length >= maxStore(p)) { player.sendMessage("§5[Sistema]§c Tu almacén de sombras está lleno. Fusiona o libera alguna."); break; }
    burst(dim, { ...e.at, y: e.at.y + 0.6 }, "6fb8ff");
    if (Math.random() < chance(p, e.t)) {
      quitarEco(e);
      const l = Math.max(TIER_LEVEL[MOBS[e.t].t], Math.floor(p.lvl * 0.4), 1);
      const rec = { i: p.next++, t: e.t, l, x: 0, n: "", down: 0 };
      p.sh.push(rec); got++;
      player.sendMessage(`§5[Sistema]§r ¡${MOBS[e.t].n} se une a tu ejército! §8(${MOBS[e.t].a.n})`);
      if (activeOf(player.id).length < maxActive(p)) summon(player, rec, e.at);
    } else if (--e.tries <= 0) {
      quitarEco(e); player.sendMessage(`§5[Sistema]§7 El eco de ${MOBS[e.t].n} se desvaneció.`);
    } else player.sendMessage(`§5[Sistema]§c ${MOBS[e.t].n} se resiste. Intentos restantes: ${e.tries}`);
  }
  save(player); return got;
}

// ───────── Invocar y guardar ─────────
/** grupo: el charco lo pone quien invoca a todo el ejército. */
/** vuelve: regreso automático, sin el ritual largo de los jefes. */
export function summon(player, rec, at, grupo = false, vuelve = false) {
  const p = getP(player), key = keyOf(player.id, rec.i);
  if (active.has(key)) return "ya está fuera";
  if (rec.down > now()) return `se recompone (${Math.ceil((rec.down - now()) / 20)} s)`;
  if (activeOf(player.id).length >= maxActive(p)) return "límite de sombras activas alcanzado";
  let e;
  if (!at) at = freeSpot(player.dimension, player.location);
  try { e = player.dimension.spawnEntity(`umbral:s_${rec.t}`, at); }
  catch (x) { return `no se pudo invocar aquí`; }
  const jefe = esJefe(rec.t) && !vuelve; e.setDynamicProperty("k", key); 
  attempt(() => e.getComponent("minecraft:tameable")?.tame(player));
  active.set(key, { e, pid: player.id, rec, cd: now() + (jefe ? T_JEFE + 10 : 45), miss: 0, nace: now(), sale: jefe ? T_JEFE : T_SURGIR });
  e.triggerEvent(`umbral:rango_${rankOf(rec.l)}`); e.triggerEvent(`umbral:modo_${p.mode}`);
  later(2, () => { if (ok(e)) { hpOf(e)?.resetToMaxValue(); const a = active.get(key); if (a) refresh(a, p); } });
  if (!grupo) { const g = suelo(e.dimension, at, 1, 4); if (g) charco(e.dimension, g, jefe ? 5.4 : ancho(rec.t) * 1.5, 1, jefe ? 84 : 40); sound(e.dimension, "mob.warden.dig", at, 0.5, 1.2); }
  aspecto(e, rankOf(rec.l), player); surgir(e, player.location, jefe);
  if (jefe && !(grupo && grupo !== rec)) { try { ritualJefe(player, e, rec.t, shadowName(rec), rankOf(rec.l), COLOR_RANGO[rankOf(rec.l)]); } catch (x) { console.warn(`[Umbral] ritual: ${x}\n${x?.stack}`); } }
  return "";
}
export function recall(key) {
  const a = active.get(key); if (!a) return;
  active.delete(key);
  hundir(a.e);
}
export const recallRec = (pid, rec) => recall(keyOf(pid, rec.i));
export function recallAll(pid) { for (const [k, a] of [...active]) if (a.pid === pid) recall(k); }
export function summonBest(player) {
  const p = getP(player), free = maxActive(p) - activeOf(player.id).length; let n = 0;
  const score = (r) => MOBS[r.t].t * 12 + r.l;
  const l = [...p.sh].filter((r) => !isOut(player.id, r) && r.down <= now()).sort((a, b) => score(b) - score(a)).slice(0, Math.max(0, free)); if (!l.length) return 0;
  // Formación en filas delante del jugador, mirándolo, sobre un único charco gigante.
  const v = attempt(() => player.getViewDirection(), { x: 0, z: 1 }), m = Math.hypot(v.x, v.z) || 1, f = { x: v.x / m, z: v.z / m }, dim = player.dimension, o = player.location;
  const fila = Math.min(5, Math.max(3, Math.ceil(Math.sqrt(l.length * 1.6)))), sep = 2.3, filas = Math.ceil(l.length / fila);
  // Los más anchos van atrás para no tapar a los demás.
  const orden = [...l].sort((a, b) => MOBS[a.t].h - MOBS[b.t].h);
  const mayor = orden.filter((r) => esJefe(r.t)).at(-1); // en grupo, un solo ritual: el del jefe más grande
  orden.forEach((r, i) => {
    const y = Math.floor(i / fila), enFila = Math.min(fila, l.length - y * fila), x = (i % fila - (enFila - 1) / 2) * sep, z = 4.5 + y * sep;
    const g = suelo(dim, { x: o.x + f.x * z - f.z * x, y: o.y, z: o.z + f.z * z + f.x * x }); if (!summon(player, r, g ?? undefined, mayor ?? true)) n++;
  });
  const c = suelo(dim, { x: o.x + f.x * (4.5 + (filas - 1) * sep / 2), y: o.y, z: o.z + f.z * (4.5 + (filas - 1) * sep / 2) });
  if (n) { grito(player); if (c) charco(dim, c, Math.max(3, fila * sep * 0.62, filas * sep * 0.7) + 1.2, 1, mayor ? 86 : 55); }
  return n;
}
export function setMode(player, mode) {
  const p = getP(player); p.mode = mode; save(player);
  for (const a of activeOf(player.id)) if (ok(a.e)) a.e.triggerEvent(`umbral:modo_${mode}`);
}
export function release(player, rec) { recallRec(player.id, rec); const p = getP(player); p.sh = p.sh.filter((r) => r !== rec); save(player); }

// ───────── Experiencia de sombras ─────────
export function shadowXp(player, rec, n) {
  rec.x += n; const before = rankOf(rec.l); let up = false;
  while (rec.l < 100 && rec.x >= need(rec.l)) { rec.x -= need(rec.l); rec.l++; up = true; }
  getP(player).dirty = true;
  if (!up) return;
  const a = active.get(keyOf(player.id, rec.i)), r = rankOf(rec.l);
  if (a && ok(a.e)) { refresh(a, getP(player)); burst(a.e.dimension, mid(a.e), "bfe4ff"); }
  if (r > before) {
    player.sendMessage(`§5[Sistema]§r ${shadowName(rec)} asciende a ${RANKS[r].c}${RANKS[r].n}§r (Nv.${rec.l}).`);
    sound(player.dimension, "random.totem", player.location, 0.5, 1.3);
    if (a && ok(a.e)) { const l = a.e.location, d = a.e.dimension; aspecto(a.e, r, player); for (const f of ["ascenso_haces", "ascenso_onda", "ascenso_luces"]) luz(d, f, l, COLOR_RANGO[r]); efecto(d, "sombra_disperso", { ...l, y: l.y + 0.8 }); sound(d, "mob.warden.emerge", l, 0.5, 1.3); a.e.triggerEvent(`umbral:rango_${r}`); later(2, () => { if (alive(a.e)) hpOf(a.e).resetToMaxValue(); }); }
  }
}

// ───────── Caída y regreso ─────────
export function onShadowDeath(e) {
  const key = attempt(() => e.getDynamicProperty("k")), a = active.get(key) ?? [...active.values()].find((x) => x.e.id === e.id);
  if (!a) return;
  const k = keyOf(a.pid, a.rec.i); active.delete(k);
  attempt(() => { const l = e.location, g = suelo(e.dimension, l, 1, 4); if (g) charco(e.dimension, g, ancho(a.rec.t) * 1.2, 0, 24); efecto(e.dimension, "sombra_brote", l); efecto(e.dimension, "sombra_humo", { ...l, y: l.y + 0.6 }); });
  const pl = world.getAllPlayers().find((x) => x.id === a.pid); if (!pl) return;
  const p = getP(pl), cost = 5 + MOBS[a.rec.t].t * 5;
  if (p.mana >= cost) {
    p.mana -= cost; a.rec.down = now() + 100;
    later(105, () => { if (ok(pl) && getP(pl).sh.includes(a.rec)) summon(pl, a.rec, undefined, false, true); });
  } else { a.rec.down = now() + 1200; pl.sendMessage(`§5[Sistema]§7 ${shadowName(a.rec)} cayó sin maná para regresar. Volverá en 60 s.`); }
}

function useAbility(a, pl, target, onHit) {
  const ab = MOBS[a.rec.t].a, p = getP(pl), fast = rankOf(a.rec.l) >= 2 ? 0.8 : 1;
  a.cd = now() + ab.cd * 20 * fast;
  sound(a.e.dimension, ab.s, a.e.location, 0.7, 0.8);
  if (target !== a.e) burst(target.dimension, mid(target), ab.c); else ring(a.e.dimension, a.e.location, 1, ab.c, 8);
  // Los jefes encierran al objetivo en sombra; el daño llega al romperse.
  let espera = onHit ? 11 : 0;
  if (esJefe(a.rec.t) && target !== a.e && (hpOf(target)?.effectiveMax ?? 0) < 150) { const m = MOBS[attempt(() => mobKey(target.typeId))] ?? { w: 0.8, h: 1.8 }, r = rankOf(a.rec.l); espera = juicio(target, m.w, m.h, r, COLOR_RANGO[r]); }
  // Tras un golpe el objetivo es inmune medio segundo: el daño extra espera a que termine.
  run({ s: a.e, o: pl, t: target, p: power(a.rec, p), c: ab.c, delay: espera, rec: a.rec }, ab.fx);
}
export function onShadowHit(e, target) {
  const a = infoOf(e); if (a) enCombate(a.pid); if (!a || MOBS[a.rec.t].a.k !== "hit" || a.cd > now()) return;
  const pl = ownerOf(e); if (pl && alive(target)) useAbility(a, pl, target, true);
}

// ───────── Reverencia al terminar la pelea ─────────
const peleas = new Map(); // idJugador → { t: último combate, hasta: fin de la reverencia }
export function enCombate(pid) { const q = peleas.get(pid); if (q) { q.t = now(); } else peleas.set(pid, { t: now(), hasta: 0 }); }
const levantar = (pid) => { for (const a of activeOf(pid)) if (ok(a.e) && attempt(() => a.e.getProperty("umbral:pose")) === POSE.reverencia) { pose(a.e, POSE.normal); attempt(() => { a.e.removeEffect("slowness"); a.e.removeEffect("resistance"); }); } };
function reverencias(players) {
  for (const a of active.values()) if (ok(a.e) && alive(attempt(() => a.e.target))) enCombate(a.pid);
  for (const [pid, q] of [...peleas]) {
    const pl = players.get(pid), t = now(); if (!pl || !alive(pl)) { peleas.delete(pid); continue; }
    if (q.hasta) { if (t >= q.hasta || q.t === t) { levantar(pid); if (q.t === t) q.hasta = 0; else peleas.delete(pid); } else for (const a of activeOf(pid)) if (a.rev && ok(a.e)) mirar(a.e, pl.location); continue; }
    if (t - q.t < 30) continue;
    q.hasta = t + 90; sound(pl.dimension, "mob.warden.heartbeat", pl.location, 0.8, 0.7);
    for (const a of activeOf(pid)) { a.rev = ok(a.e) && t - a.nace > a.sale + 10 && dist(a.e.location, pl.location) < 20; if (a.rev) { quieta(a.e, 90); mirar(a.e, pl.location); pose(a.e, POSE.reverencia); } }
  }
}

export function initShadows() {
  later(45, limpiarCharcos); initRitual();
  // Comportamiento, 2 veces por segundo
  system.runInterval(() => {
    const players = new Map(world.getAllPlayers().map((p) => [p.id, p])), t = now(); reverencias(players);
    for (const [k, a] of [...active]) {
      const pl = players.get(a.pid);
      if (!pl) { recall(k); continue; }
      if (!ok(a.e)) {
        // El trozo de mundo se descargó: la sombra vuelve junto a su dueño.
        if (++a.miss > 2) { active.delete(k); if (alive(pl)) summon(pl, a.rec, undefined, false, true); }
        continue;
      }
      a.miss = 0;
      if (!alive(a.e)) continue;
      try {
        refresh(a, getP(pl));
        if (a.e.dimension.id !== pl.dimension.id || dist(a.e.location, pl.location) > 32) {
          if (alive(pl)) a.e.teleport(freeSpot(pl.dimension, pl.location), { dimension: pl.dimension });
          continue;
        }
        if (t - a.nace < a.sale) continue;
        const ab = MOBS[a.rec.t].a;
        if (a.cd > t || ab.k === "hit") continue;
        if (ab.k === "aura") { useAbility(a, pl, a.e, false); continue; }
        const g = a.e.target;
        if (alive(g) && dist(g.location, a.e.location) <= ab.r + 1) useAbility(a, pl, g, false);
      } catch (x) { if (ok(a.e)) console.warn(`[Umbral] ${a.rec.t}: ${x}\n${x?.stack}`); }
    }
  }, 10);
  // Ecos visibles
  system.runInterval(() => {
    for (let i = echoes.length - 1; i >= 0; i--) {
      const e = echoes[i];
      if (e.until < now()) { quitarEco(e); continue; }
      const d = world.getDimension(e.dim); efecto(d, "sombra_motas", { x: e.at.x, y: e.at.y + 0.3, z: e.at.z }); if (Math.random() < 0.4) efecto(d, "sombra_humo", { x: e.at.x, y: e.at.y + 0.2, z: e.at.z });
    }
  }, 15);
  // Sombras huérfanas (tras cerrar el mundo): se eliminan, el registro sigue a salvo en el jugador.
  system.runInterval(() => {
    for (const id of DIMS) for (const e of attempt(() => world.getDimension(id).getEntities({ families: [FAMILY] }), [])) {
      const a = active.get(attempt(() => e.getDynamicProperty("k")));
      if (!a || a.e.id !== e.id) attempt(() => e.remove());
    }
  }, 60);
}
