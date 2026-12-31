import { world, system } from "@minecraft/server";
import { MOBS, mobKey, TIER_XP } from "./mobs.js";
import { isOwnDamage, heal, now, ok, alive, attempt, isPlayer, isShadow, clamp, burst, mid, hpOf, dist, sound } from "./util.js";
import { getP, save, forget, applyStats, addXp, addMana, setLevel, maxMana, maxActive, xpNeed, questAdd, questDay } from "./player.js";
import { initFx, marks, damage } from "./fx.js";
import { initShadows, infoOf, ownerOf, onShadowDeath, onShadowHit, meleeDamage, addEcho, extract, recallAll, summonBest, activeOf, shadowXp, summon } from "./shadows.js";
import { suelo } from "./ritual.js";
import { cast, cycle, tirarBola } from "./skills.js";
import { initBola } from "./bola.js";
import { initTrial, awaken } from "./trial.js";
import { g, bar } from "./ui.js";
import { openMain, openStart, giveKit } from "./menus.js";

export const VERSION = "0.9";
const lastHit = new Map(); // id del enemigo → { pid, rec, t }: para muertes por caída, fuego, etc.

// ───────── Daño ─────────
// Se ajusta justo después del golpe para funcionar también en versiones antiguas del juego.
function extra(v, src, n) {
  const h = hpOf(v); if (!h || n <= 0 || h.currentValue <= 0) return;
  if (h.currentValue > n) attempt(() => h.setCurrentValue(h.currentValue - n));
  else damage({ s: src, o: src, delay: 11 }, v, n + 5); // golpe final, cuando acaba la inmunidad
}
function onHurt(ev) {
  const v = ev.hurtEntity, a = ev.damageSource.damagingEntity;
  if (!a || !ok(v) || isOwnDamage(v.id)) return;
  if (isPlayer(v)) {
    const p = getP(v), h = hpOf(v); if (!h || h.currentValue <= 0) return;
    if (Math.random() < Math.min(0.35, p.st.agi * 0.003)) { heal(v, ev.damage); v.onScreenDisplay.setActionBar("§a¡Esquivado!"); sound(v.dimension, "mob.phantom.swoop", v.location, 0.3, 1.8); }
    else heal(v, ev.damage * Math.min(0.4, p.st.vit * 0.004));
  } else if (isShadow(a)) {
    const inf = infoOf(a), o = ownerOf(a);
    if (inf && o) extra(v, a, meleeDamage(inf.rec, getP(o)) * markMult(v) - ev.damage);
  } else if (isPlayer(a) && !isShadow(v)) {
    const p = getP(a); let m = 1 + p.st.fue * 0.02;
    if (Math.random() < Math.min(0.5, 0.03 + p.st.per * 0.005)) { m *= 1.75; burst(v.dimension, mid(v), "ffe14a"); sound(v.dimension, "random.orb", v.location, 0.5, 0.6); }
    extra(v, a, ev.damage * (m * markMult(v) - 1));
  }
}
const markMult = (e) => { const m = marks.get(e.id); return m && m.until > now() ? m.mult : 1; };

world.afterEvents.entityHurt.subscribe((ev) => {
  const a = ev.damageSource.damagingEntity; if (!a || isPlayer(ev.hurtEntity)) return;
  const pid = attempt(() => (isPlayer(a) ? a.id : infoOf(a)?.pid));
  if (pid) lastHit.set(ev.hurtEntity.id, { pid, rec: infoOf(a)?.rec, t: now() });
});
world.afterEvents.entityHurt.subscribe(onHurt);
// Al recibir un golpe, la sombra se dispersa en humo un instante.
world.afterEvents.entityHurt.subscribe((ev) => { const e = ev.hurtEntity; if (isShadow(e) && ok(e) && ev.damage > 0) attempt(() => e.dimension.spawnParticle("umbral:sombra_disperso", mid(e))); });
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
  if (id === "umbral:nucleo") openMain(pl, pl.isSneaking); // agachado: interfaz clásica
  else if (id === "umbral:artes") pl.isSneaking ? cycle(pl) : cast(pl);
  else if (id === "umbral:extraccion") {
    if (!pl.isSneaking) return void extract(pl);
    if (activeOf(pl.id).length) { recallAll(pl.id); pl.onScreenDisplay.setActionBar("§7Tus sombras regresan a ti"); }
    else pl.onScreenDisplay.setActionBar(getP(pl).cls ? `§d${summonBest(pl)} sombras invocadas` : "§8Aún no has despertado");
  }
});
world.afterEvents.playerBreakBlock.subscribe((ev) => questAdd(ev.player, "m", 1));

// ───────── Entrada y salida ─────────
const greeted = new Set();
function welcome(player) {
  greeted.add(player.id); player.addTag("umbral_ok"); // la función de diagnóstico busca esta etiqueta
  const p = getP(player), first = !p.given;
  p.mana = Math.min(p.mana, maxMana(p));
  giveKit(player); // solo entrega lo que falte
  p.given = true; save(player); applyStats(player);
  player.onScreenDisplay.setTitle("§5§lMONARCA UMBRAL", { subtitle: `§dv${VERSION} activo`, fadeInDuration: 10, stayDuration: 60, fadeOutDuration: 20 });
  player.sendMessage(`§5[Sistema]§r Monarca Umbral §dv${VERSION}§r está funcionando.`);
  if (!p.started) system.runTimeout(() => { if (ok(player)) openStart(player); }, 60);
  if (first) player.sendMessage("§5[Sistema]§r Has sido elegido como §dCazador§r. Pon el §5Núcleo del Sistema§r en tu mano y mantén pulsada la pantalla para abrir tu ventana de estado.");
}
world.afterEvents.playerSpawn.subscribe(({ player }) => applyStats(player));
world.beforeEvents.playerLeave.subscribe(({ player }) => { attempt(() => save(player)); const id = player.id; system.run(() => { recallAll(id); forget(id); greeted.delete(id); }); });

// ───────── Ciclo por segundo ─────────
const pos = new Map();
system.runInterval(() => {
  for (const pl of world.getAllPlayers()) {
    const p = getP(pl); if (!alive(pl)) { pos.delete(pl.id); continue; }
    if (!greeted.has(pl.id)) welcome(pl);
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
    pl.onScreenDisplay.setActionBar(`§f${g("nivel")}§d${p.lvl} ${bar(p.xp, xpNeed(p.lvl), 5, "vio")}  §f${g("vida")}§c${Math.ceil(h.currentValue)}§8/§7${Math.ceil(h.effectiveMax)}  §f${g("mana")}§b${Math.floor(p.mana)}§8/§7${maxMana(p)}${p.cls ? `  §f${g("sombra")}§d${activeOf(pl.id).length}§8/§7${maxActive(p)}` : ""}`);
  }
}, 40);

// ───────── Comandos (requieren trucos): /scriptevent umbral:nivel 40 ─────────
system.afterEvents.scriptEventReceive.subscribe((ev) => {
  const pl = ev.sourceEntity; if (!pl || !isPlayer(pl)) return;
  if (ev.id === "umbral:menu") openMain(pl, ev.message === "clasico");
  else if (ev.id === "umbral:nivel") { const n = parseInt(ev.message); n > 0 ? setLevel(pl, n) : pl.sendMessage("§5[Sistema]§c Ejemplo: /scriptevent umbral:nivel 40"); }
  else if (ev.id === "umbral:sombra") { // prueba: /scriptevent umbral:sombra warden 50
    const [t, n] = ev.message.trim().split(/\s+/), k = MOBS[t] ? t : attempt(() => mobKey("minecraft:" + t)), p = getP(pl); if (!MOBS[k]) return pl.sendMessage("§5[Sistema]§c Ejemplo: /scriptevent umbral:sombra warden 50");
    if (!p.cls) return pl.sendMessage("§5[Sistema]§c Primero debes despertar: /scriptevent umbral:despertar");
    const rec = { i: p.next++, t: k, l: clamp(parseInt(n) || 30, 1, 100), x: 0, n: "", down: 0 }, v = pl.getViewDirection(), m = Math.hypot(v.x, v.z) || 1, l = pl.location; p.sh.push(rec); save(pl);
    const e = summon(pl, rec, suelo(pl.dimension, { x: l.x + v.x / m * 7, y: l.y, z: l.z + v.z / m * 7 })); pl.sendMessage(e ? `§5[Sistema]§c ${MOBS[k].n}: ${e}.` : `§5[Sistema]§r ${MOBS[k].n} se une a tu ejército.`); }
  else if (ev.id === "umbral:bola") tirarBola(pl, 12); // prueba sin maná ni espera
  else if (ev.id === "umbral:despertar") awaken(pl);
}, { namespaces: ["umbral"] });

initFx(); initShadows(); initTrial(); initBola();
