import { world, system, CommandPermissionLevel, CustomCommandParamType, CustomCommandStatus } from "@minecraft/server";
import { MOBS, mobKey, TIER_XP } from "./mobs.js";
import { G, now, ok, alive, attempt, isPlayer, isShadow, clamp, burst, mid, hpOf, dist, sound } from "./util.js";
import { getP, save, forget, applyStats, addXp, addMana, setLevel, maxMana, maxActive, xpNeed, questAdd, questDay } from "./player.js";
import { initFx, marks } from "./fx.js";
import { initShadows, infoOf, ownerOf, onShadowDeath, onShadowHit, meleeDamage, addEcho, extract, recallAll, summonBest, activeOf, shadowXp } from "./shadows.js";
import { cast, cycle } from "./skills.js";
import { initTrial, awaken } from "./trial.js";
import { openMain, giveKit } from "./menus.js";

const lastHit = new Map(); // id del enemigo → { pid, rec, t }: para muertes por caída, fuego, etc.

// ───────── Daño ─────────
world.beforeEvents.entityHurt.subscribe((ev) => {
  const v = ev.hurtEntity, a = ev.damageSource.damagingEntity;
  if (isShadow(v)) { if (a && (isPlayer(a) || isShadow(a))) ev.cancel = true; return; }
  if (a && isShadow(a)) {
    const inf = infoOf(a); if (!inf) return;
    if (v.id === inf.pid) { ev.cancel = true; return; }
    const o = ownerOf(a);
    if (!G.ability && o) ev.damage = meleeDamage(inf.rec, getP(o)) * markMult(v);
  } else if (a && isPlayer(a) && !G.ability) {
    const p = getP(a); let m = 1 + p.st.fue * 0.02;
    if (Math.random() < Math.min(0.5, 0.03 + p.st.per * 0.005)) { m *= 1.75; system.run(() => { if (ok(v)) { burst(v.dimension, mid(v), "ffe14a"); sound(v.dimension, "random.orb", v.location, 0.5, 0.6); } }); }
    ev.damage = ev.damage * m * markMult(v);
  }
  if (isPlayer(v) && a) {
    const p = getP(v);
    if (Math.random() < Math.min(0.35, p.st.agi * 0.003)) { ev.cancel = true; system.run(() => { if (ok(v)) { v.onScreenDisplay.setActionBar("§a¡Esquivado!"); sound(v.dimension, "mob.phantom.swoop", v.location, 0.3, 1.8); } }); return; }
    ev.damage = ev.damage * (1 - Math.min(0.4, p.st.vit * 0.004));
  }
});
const markMult = (e) => { const m = marks.get(e.id); return m && m.until > now() ? m.mult : 1; };

world.afterEvents.entityHurt.subscribe((ev) => {
  const a = ev.damageSource.damagingEntity; if (!a || isPlayer(ev.hurtEntity)) return;
  const pid = attempt(() => (isPlayer(a) ? a.id : infoOf(a)?.pid));
  if (pid) lastHit.set(ev.hurtEntity.id, { pid, rec: infoOf(a)?.rec, t: now() });
});
world.afterEvents.entityHitEntity.subscribe((ev) => { if (isShadow(ev.damagingEntity)) onShadowHit(ev.damagingEntity, ev.hitEntity); });

world.afterEvents.entityDie.subscribe((ev) => {
  const d = ev.deadEntity, id = d.id;
  if (isPlayer(d)) return recallAll(id);
  if (isShadow(d)) return onShadowDeath(d);
  const a = ev.damageSource.damagingEntity; let hit = lastHit.get(id); lastHit.delete(id);
  if (a && isPlayer(a)) hit = { pid: a.id, t: now(), rec: undefined }; else if (a && infoOf(a)) hit = { pid: infoOf(a).pid, rec: infoOf(a).rec, t: now() };
  if (!hit || now() - hit.t > 200) return;
  const pl = world.getAllPlayers().find((x) => x.id === hit.pid), k = attempt(() => mobKey(d.typeId));
  if (!pl || !k) return;
  const t = MOBS[k].t, xp = TIER_XP[t], p = getP(pl);
  p.gold += [0, 1, 2, 4, 8, 60, 250][t];
  if (hit.rec) shadowXp(pl, hit.rec, xp);
  for (const s of activeOf(pl.id)) if (s.rec !== hit.rec) shadowXp(pl, s.rec, xp * 0.25);
  const loc = attempt(() => ({ dim: d.dimension.id, at: d.location }));
  if (p.cls && loc) addEcho(pl, k, loc.dim, loc.at);
  if (t > 1 || hostileType(k)) questAdd(pl, "k", 1);
  addXp(pl, xp);
});
const hostileType = (k) => ["silverfish", "endermite", "slime"].includes(k);

// ───────── Objetos ─────────
world.afterEvents.itemUse.subscribe((ev) => {
  const pl = ev.source, id = ev.itemStack.typeId;
  if (id === "umbral:nucleo") openMain(pl);
  else if (id === "umbral:artes") pl.isSneaking ? cycle(pl) : cast(pl);
  else if (id === "umbral:extraccion") {
    if (!pl.isSneaking) return void extract(pl);
    if (activeOf(pl.id).length) { recallAll(pl.id); pl.onScreenDisplay.setActionBar("§7Tus sombras regresan a ti"); }
    else pl.onScreenDisplay.setActionBar(getP(pl).cls ? `§d${summonBest(pl)} sombras invocadas` : "§8Aún no has despertado");
  }
});
world.afterEvents.playerBreakBlock.subscribe((ev) => questAdd(ev.player, "m", 1));

// ───────── Entrada y salida ─────────
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  const p = getP(player); applyStats(player);
  if (!p.given) {
    p.given = true; giveKit(player); save(player);
    player.sendMessage("§5[Sistema]§r Has sido elegido como §dCazador§r. Mantén pulsada la pantalla con el §5Núcleo del Sistema§r en la mano para abrir tu ventana de estado.");
  }
  if (initialSpawn) p.mana = Math.min(p.mana, maxMana(p));
});
world.beforeEvents.playerLeave.subscribe(({ player }) => { attempt(() => save(player)); const id = player.id; system.run(() => { recallAll(id); forget(id); }); });

// ───────── Ciclo por segundo ─────────
const pos = new Map();
system.runInterval(() => {
  for (const pl of world.getAllPlayers()) {
    const p = getP(pl); if (!alive(pl)) { pos.delete(pl.id); continue; }
    questDay(pl); addMana(pl, 1 + maxMana(p) * 0.02);
    const l = pl.location, o = pos.get(pl.id); pos.set(pl.id, { ...l });
    if (o) { const m = Math.hypot(l.x - o.x, l.z - o.z); if (m > 0.5 && m < 15) questAdd(pl, "w", m); }
    if (p.pendingXp) { const n = p.pendingXp; p.pendingXp = 0; addXp(pl, n); }
    applyStats(pl);
  }
}, 20);
system.runInterval(() => {
  for (const pl of world.getAllPlayers()) if (getP(pl).dirty) save(pl);
  for (const [k, h] of lastHit) if (now() - h.t > 400) lastHit.delete(k);
}, 100);
system.runInterval(() => {
  for (const pl of world.getAllPlayers()) {
    const p = getP(pl); if (!p.opt.hud || !alive(pl)) continue;
    const h = hpOf(pl);
    pl.onScreenDisplay.setActionBar(`§5Nv.${p.lvl} §d${Math.floor(clamp(p.xp / xpNeed(p.lvl), 0, 1) * 100)}%  §c❤ ${Math.ceil(h.currentValue)}/${Math.ceil(h.effectiveMax)}  §9✦ ${Math.floor(p.mana)}/${maxMana(p)}${p.cls ? `  §5☽ ${activeOf(pl.id).length}/${maxActive(p)}` : ""}`);
  }
}, 40);

// ───────── Comandos ─────────
system.beforeEvents.startup.subscribe(({ customCommandRegistry: reg }) => {
  const add = (name, description, op, params, f) => reg.registerCommand({ name: `umbral:${name}`, description, cheatsRequired: op, permissionLevel: op ? CommandPermissionLevel.GameDirectors : CommandPermissionLevel.Any, mandatoryParameters: params }, (origin, ...args) => {
    const pl = origin.sourceEntity; if (!pl || !isPlayer(pl)) return { status: CustomCommandStatus.Failure, message: "Solo para jugadores" };
    system.run(() => f(pl, ...args)); return { status: CustomCommandStatus.Success };
  });
  add("menu", "Abre el Sistema", false, [], openMain);
  add("nivel", "Sube a un nivel (trucos)", true, [{ name: "nivel", type: CustomCommandParamType.Integer }], setLevel);
  add("despertar", "Despierta sin hacer la prueba (trucos)", true, [], awaken);
});

initFx(); initShadows(); initTrial();
