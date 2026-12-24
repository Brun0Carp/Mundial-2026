// Ejército: ecos de los caídos, extracción, invocación, nivelación e IA de habilidades.
import { world, system } from "@minecraft/server";
import { MOBS, RANKS, rankOf, TIER_LEVEL } from "./mobs.js";
import { now, ok, alive, attempt, clamp, dist, hpOf, mid, burst, smoke, spark, ring, sound, later, isShadow, FAMILY, DIMS, freeSpot } from "./util.js";
import { getP, save, maxActive, maxStore } from "./player.js";
import { run } from "./fx.js";
import { plate } from "./ui.js";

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
  const h = hpOf(a.e); if (!h) return;
  const t = plate(a.rec, shadowName(a.rec), h.currentValue, h.effectiveMax, meleeDamage(a.rec, p), p.opt.plate);
  if (t !== a.tag) { a.e.nameTag = t; a.tag = t; }
}
export const refreshAll = (player) => { for (const a of activeOf(player.id)) refresh(a, getP(player)); };
export const need = (l) => 15 + l * 10;
/** Potencia de habilidades: nivel de la sombra + Inteligencia del dueño. */
export const power = (rec, p) => (1 + rec.l * 0.025) * (1 + p.st.int * 0.008) * (rankOf(rec.l) >= 4 ? 1.25 : 1);
export const meleeDamage = (rec, p) => MOBS[rec.t].dm * RANKS[rankOf(rec.l)].dm * (1 + rec.l * 0.015) * (1 + p.st.int * 0.008);

// ───────── Ecos y extracción ─────────
export function addEcho(player, t, dim, at) {
  const mine = echoes.filter((e) => e.pid === player.id);
  if (mine.length >= 12) echoes.splice(echoes.indexOf(mine[0]), 1);
  echoes.push({ pid: player.id, t, dim, at: { ...at }, until: now() + 1200, tries: 3 });
}
export const chance = (p, t) => clamp(0.8 - [0, 0, 0.05, 0.12, 0.22, 0.4, 0.55][MOBS[t].t] + p.st.per * 0.004 + p.lvl * 0.004, 0.1, 1);

export function extract(player) {
  const p = getP(player), dim = player.dimension;
  if (!p.cls) { player.sendMessage("§5[Sistema]§c Aún no has despertado. Alcanza el nivel 10 y supera la Prueba del Despertar."); return 0; }
  const near = echoes.filter((e) => e.pid === player.id && e.dim === dim.id && dist(e.at, player.location) <= 12);
  if (!near.length) { player.onScreenDisplay.setActionBar("§8No hay ecos cerca. Derrota a un enemigo primero."); return 0; }
  if (p.mana < 10) { player.onScreenDisplay.setActionBar("§9Maná insuficiente (10)"); return 0; }
  p.mana -= 10;
  player.onScreenDisplay.setTitle("§5§l¡SURGE!", { fadeInDuration: 2, stayDuration: 20, fadeOutDuration: 8 });
  sound(dim, "mob.wither.spawn", player.location, 0.35, 1.5); ring(dim, player.location, 3, "7a20ff", 20);
  let got = 0;
  for (const e of near) {
    if (p.sh.length >= maxStore(p)) { player.sendMessage("§5[Sistema]§c Tu almacén de sombras está lleno. Fusiona o libera alguna."); break; }
    burst(dim, { ...e.at, y: e.at.y + 0.6 }, "7a20ff");
    if (Math.random() < chance(p, e.t)) {
      echoes.splice(echoes.indexOf(e), 1);
      const l = Math.max(TIER_LEVEL[MOBS[e.t].t], Math.floor(p.lvl * 0.4), 1);
      const rec = { i: p.next++, t: e.t, l, x: 0, n: "", down: 0 };
      p.sh.push(rec); got++;
      player.sendMessage(`§5[Sistema]§r ¡${MOBS[e.t].n} se une a tu ejército! §8(${MOBS[e.t].a.n})`);
      if (activeOf(player.id).length < maxActive(p)) summon(player, rec, e.at);
    } else if (--e.tries <= 0) {
      echoes.splice(echoes.indexOf(e), 1); player.sendMessage(`§5[Sistema]§7 El eco de ${MOBS[e.t].n} se desvaneció.`);
    } else player.sendMessage(`§5[Sistema]§c ${MOBS[e.t].n} se resiste. Intentos restantes: ${e.tries}`);
  }
  save(player); return got;
}

// ───────── Invocar y guardar ─────────
export function summon(player, rec, at) {
  const p = getP(player), key = keyOf(player.id, rec.i);
  if (active.has(key)) return "ya está fuera";
  if (rec.down > now()) return `se recompone (${Math.ceil((rec.down - now()) / 20)} s)`;
  if (activeOf(player.id).length >= maxActive(p)) return "límite de sombras activas alcanzado";
  let e;
  try { e = player.dimension.spawnEntity(`umbral:s_${rec.t}`, at ?? freeSpot(player.dimension, player.location)); }
  catch (x) { return `no se pudo invocar aquí`; }
  e.setDynamicProperty("k", key);
  attempt(() => e.getComponent("minecraft:tameable")?.tame(player));
  active.set(key, { e, pid: player.id, rec, cd: now() + 40, miss: 0 });
  e.triggerEvent(`umbral:rango_${rankOf(rec.l)}`); e.triggerEvent(`umbral:modo_${p.mode}`);
  later(2, () => { if (ok(e)) { hpOf(e)?.resetToMaxValue(); const a = active.get(key); if (a) refresh(a, p); } });
  burst(e.dimension, mid(e), "7a20ff"); smoke(e.dimension, e.location);
  return "";
}
export function recall(key) {
  const a = active.get(key); if (!a) return;
  active.delete(key);
  if (ok(a.e)) { smoke(a.e.dimension, a.e.location); attempt(() => a.e.remove()); }
}
export const recallRec = (pid, rec) => recall(keyOf(pid, rec.i));
export function recallAll(pid) { for (const [k, a] of [...active]) if (a.pid === pid) recall(k); }
export function summonBest(player) {
  const p = getP(player), free = maxActive(p) - activeOf(player.id).length; let n = 0;
  const score = (r) => MOBS[r.t].t * 12 + r.l;
  for (const r of [...p.sh].filter((r) => !isOut(player.id, r) && r.down <= now()).sort((a, b) => score(b) - score(a)).slice(0, Math.max(0, free))) if (!summon(player, r)) n++;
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
  if (a && ok(a.e)) { refresh(a, getP(player)); burst(a.e.dimension, mid(a.e), "c58bff"); }
  if (r > before) {
    player.sendMessage(`§5[Sistema]§r ${shadowName(rec)} asciende a ${RANKS[r].c}${RANKS[r].n}§r (Nv.${rec.l}).`);
    sound(player.dimension, "random.totem", player.location, 0.5, 1.3);
    if (a && ok(a.e)) { a.e.triggerEvent(`umbral:rango_${r}`); later(2, () => { if (alive(a.e)) hpOf(a.e).resetToMaxValue(); }); }
  }
}

// ───────── Caída y regreso ─────────
export function onShadowDeath(e) {
  const key = attempt(() => e.getDynamicProperty("k")), a = active.get(key) ?? [...active.values()].find((x) => x.e.id === e.id);
  if (!a) return;
  const k = keyOf(a.pid, a.rec.i); active.delete(k);
  const pl = world.getAllPlayers().find((x) => x.id === a.pid); if (!pl) return;
  const p = getP(pl), cost = 5 + MOBS[a.rec.t].t * 5;
  if (p.mana >= cost) {
    p.mana -= cost; a.rec.down = now() + 100;
    later(105, () => { if (ok(pl) && getP(pl).sh.includes(a.rec)) summon(pl, a.rec); });
  } else { a.rec.down = now() + 1200; pl.sendMessage(`§5[Sistema]§7 ${shadowName(a.rec)} cayó sin maná para regresar. Volverá en 60 s.`); }
}

function useAbility(a, pl, target, onHit) {
  const ab = MOBS[a.rec.t].a, p = getP(pl), fast = rankOf(a.rec.l) >= 2 ? 0.8 : 1;
  a.cd = now() + ab.cd * 20 * fast;
  sound(a.e.dimension, ab.s, a.e.location, 0.7, 0.8);
  if (target !== a.e) burst(target.dimension, mid(target), ab.c); else ring(a.e.dimension, a.e.location, 1, ab.c, 8);
  // Tras un golpe el objetivo es inmune medio segundo: el daño extra espera a que termine.
  run({ s: a.e, o: pl, t: target, p: power(a.rec, p), c: ab.c, delay: onHit ? 11 : 0, rec: a.rec }, ab.fx);
}
export function onShadowHit(e, target) {
  const a = infoOf(e); if (!a || MOBS[a.rec.t].a.k !== "hit" || a.cd > now()) return;
  const pl = ownerOf(e); if (pl && alive(target)) useAbility(a, pl, target, true);
}

export function initShadows() {
  // Comportamiento, 2 veces por segundo
  system.runInterval(() => {
    const players = new Map(world.getAllPlayers().map((p) => [p.id, p])), t = now();
    for (const [k, a] of [...active]) {
      const pl = players.get(a.pid);
      if (!pl) { recall(k); continue; }
      if (!ok(a.e)) {
        // El trozo de mundo se descargó: la sombra vuelve junto a su dueño.
        if (++a.miss > 2) { active.delete(k); if (alive(pl)) summon(pl, a.rec); }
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
        if (Math.random() < 0.35) smoke(a.e.dimension, a.e.location);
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
      if (e.until < now()) { echoes.splice(i, 1); continue; }
      const d = world.getDimension(e.dim); smoke(d, e.at); spark(d, { x: e.at.x, y: e.at.y + 1, z: e.at.z }, "7a20ff");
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
