// Ventana del Sistema: pestañas a la izquierda, contenido a la derecha.
// El título lleva una marca invisible (FLAG) que RP/ui/server_form.json usa para pintar la interfaz umbral.
// Sin la marca (modo clásico) el mismo menú sale con el aspecto normal del juego.
import { ItemStack, system } from "@minecraft/server";
import { ActionFormData, ModalFormData } from "@minecraft/server-ui";
import { MOBS, RANKS, rankOf } from "./mobs.js";
import { getP, save, STATS, GRADES, gradeOf, className, xpNeed, maxMana, maxActive, maxStore, applyStats, quests, setLevel } from "./player.js";
import { SKILLS, usable } from "./skills.js";
import { activeOf, isOut, need, power, meleeDamage, recallAll, recallRec, refreshAll, auraAll, release, setMode, shadowName, shadowXp, summon, summonBest } from "./shadows.js";
import { startTrial, inTrial, awaken } from "./trial.js";
import { attempt, heal, hpOf, ok, sound } from "./util.js";
import { g, I, bar, portrait } from "./ui.js";

export const FLAG = "§u§m§b§r", TAB = "§1§2§r", ACTIVE = "§1§3§r", CARD = "§1§4§r", SOLO = "§1§5§r";
const MODES = { agresivo: ["Agresivo", "Atacan a todo monstruo cercano", "modoA"], defensivo: ["Defensivo", "Solo te protegen", "modoD"], quieto: ["Guardia", "Vigilan su posición", "per"] };
const AURAS = ["Completa", "Ligera", "Sin aura"];
const PLATES = ["Completa", "Compacta", "Oculta"];
const TABS = [["estado", "Estado", status], ["sombra", "Ejército", army], ["poder", "Artes", skills], ["mision", "Misiones", daily], ["tienda", "Tienda", shop], ["libro", "Bestiario", codex], ["ajustes", "Ajustes", options]];
const guard = (pr) => pr.catch((e) => console.warn(`[Umbral] menú: ${e}\n${e?.stack}`));
const classic = new Set();
const say = (pl, m) => pl.sendMessage(`§5[Sistema]§r ${m}`);
const deny = (pl, m) => { sound(pl.dimension, "random.break", pl.location, 0.4, 0.6); say(pl, `§c${m}`); };

/** Una fila es [texto, acción, icono]. Con `card: true` se dibuja como ficha grande. */
async function page(pl, tab, title, rows, { tabs = true } = {}) {
  let body = "";
  const old = classic.has(pl.id) || getP(pl).opt.classic;
  const f = new ActionFormData().title((old ? "" : FLAG + (tabs ? "" : SOLO)) + `§d${title}`), acts = [];
  if (old) { // sin fichas: su texto va arriba, y las filas se quedan en dos líneas
    body = rows.filter((r) => r[3]).map((r) => r[0] + "§r").join("\n\n");
    rows = rows.filter((r) => !r[3]).map(([t, ...r]) => { const l = t.split("\n"); return [l.length > 2 ? `${l[0]}\n${l.at(-1)}` : t, ...r]; });
  }
  if (body) f.body(body);
  const put = (t, fn, icon) => { icon ? f.button(t, icon) : f.button(t); acts.push(fn); };
  if (tabs && !old) TABS.forEach(([ic, n, fn], i) => put(`${TAB}${i === tab ? ACTIVE + "§f" : "§7"}${n}`, () => fn(pl), I(ic)));
  for (const [t, fn, icon, card] of rows) put((card ? CARD : "") + t, fn, icon);
  if (tabs && old) TABS.forEach(([ic, n, fn], i) => { if (i !== tab) put(`» ${n}`, () => fn(pl), I(ic)); });
  const r = await f.show(pl);
  if (!r.canceled && ok(pl)) await acts[r.selection]?.();
  return r;
}
const back = (fn) => ["§7Volver", fn, I("volver")];
const confirm = (pl, tab, title, text, yes, no, icon = "peligro") => page(pl, tab, title, [[text, no, I(icon), true], ["§aConfirmar", yes, I("modoD")], ["§cCancelar", no, I("volver")]]);

export function openMain(pl, plain = false) { plain ? classic.add(pl.id) : classic.delete(pl.id); return guard(status(pl)); }

// ───────── Bienvenida ─────────
export const openStart = (pl) => guard(start(pl));
async function start(pl, tries = 60) {
  const r = await page(pl, -1, "MONARCA UMBRAL", [
    ["§dEl Sistema te ha elegido\n§7Derrota enemigos, haz surgir sus sombras y levanta tu ejército.", () => start(pl), I("rango6"), true],
    ["§dInicio rápido\n§7Nivel 10, despierto y con tres sombras", () => quickStart(pl), I("sombra")],
    ["§fDesde cero\n§7Nivel 1. Despiertas en el nivel 10", () => { getP(pl).started = true; save(pl); }, I("rango0")]], { tabs: false });
  if (ok(pl) && r.canceled && r.cancelationReason === "UserBusy" && tries > 0) system.runTimeout(() => { if (ok(pl)) guard(start(pl, tries - 1)); }, 40);
}
export function quickStart(pl) {
  const p = getP(pl); p.started = true;
  setLevel(pl, 10); if (!p.cls) awaken(pl);
  for (const t of ["zombie", "spider", "skeleton"]) p.sh.push({ i: p.next++, t, l: 5, x: 0, n: "", down: 0 });
  save(pl); summonBest(pl);
}

// ───────── Estado ─────────
async function status(pl) {
  const p = getP(pl), gr = gradeOf(p.lvl), h = hpOf(pl), rows = [
    [[`§l${gr[2]}${pl.name}§r`, `§7${className(p)} §8· §7Rango ${gr[2]}${gr[1]}`, `§f${g("nivel")}§dNivel ${p.lvl}  §f${g("esencia")}§d${p.gold}`, bar(p.xp, xpNeed(p.lvl), 12, "vio") + ` §8${Math.floor(p.xp)}/${xpNeed(p.lvl)}`,
      `§f${g("vida")}§c${Math.ceil(h.currentValue)}§8/§7${Math.ceil(h.effectiveMax)}  §f${g("mana")}§b${Math.floor(p.mana)}§8/§7${maxMana(p)}`].join("\n"), () => status(pl), I("rango" + GRADES.indexOf(gr)), true]];
  if (!p.cls) rows.push([p.lvl >= 10 ? "§d¡Prueba del Despertar!\n§7Tres oleadas. Toca para comenzar" : "§8Prueba del Despertar\n§8Requiere nivel 10", () => trial(pl), I("poder")]);
  rows.push([p.pts ? `§aPuntos disponibles: ${p.pts}\n§7Toca una estadística para subirla` : "§7Sin puntos por asignar\n§8Sube de nivel o entrena cada día", () => status(pl), I("xp")]);
  for (const k of Object.keys(STATS)) rows.push([`${STATS[k].i}${STATS[k].n}  §f§l${p.st[k]}§r\n§7${STATS[k].d}`, () => assign(pl, k), I(k)]);
  await page(pl, 0, "ESTADO", rows);
}
async function assign(pl, k) {
  const p = getP(pl); if (p.pts < 1) { deny(pl, "No tienes puntos disponibles."); return status(pl); }
  const add = (n) => () => { n = Math.min(n, p.pts); p.st[k] += n; p.pts -= n; applyStats(pl); save(pl); refreshAll(pl); sound(pl.dimension, "random.orb", pl.location, 0.6, 0.7); return p.pts ? assign(pl, k) : status(pl); };
  await page(pl, 0, STATS[k].n.toUpperCase(), [[`§l${STATS[k].i}${STATS[k].n}: ${p.st[k]}§r\n§7${STATS[k].d}\n\n§dPuntos disponibles: §f${p.pts}`, () => assign(pl, k), I(k), true],
    ...[1, 5, 10].filter((n) => n <= p.pts).map((n) => [`§a+${n}\n§7${p.st[k]} » ${p.st[k] + n}`, add(n), I("xp")]), ...(p.pts > 1 ? [[`§aAsignar todo (+${p.pts})\n§7${p.st[k]} » ${p.st[k] + p.pts}`, add(p.pts), I("esencia")]] : []), back(() => status(pl))]);
}
async function trial(pl) {
  if (inTrial(pl.id)) return say(pl, "§7La prueba ya está en curso.");
  if (getP(pl).lvl < 10) return status(pl);
  await confirm(pl, 0, "DESPERTAR", "§lPrueba del Despertar§r\n§7Aparecerán tres oleadas de Heraldos. Si caes o te alejas más de 40 bloques, fallas. Puedes repetirla.", () => startTrial(pl), () => status(pl));
}

// ───────── Ejército ─────────
function vitals(pl, r) {
  const p = getP(pl), m = MOBS[r.t], a = activeOf(pl.id).find((x) => x.rec === r), h = a && ok(a.e) ? hpOf(a.e) : undefined, max = h?.effectiveMax ?? Math.round(m.hp * RANKS[rankOf(r.l)].hp);
  return { hp: h?.currentValue ?? max, max, dmg: meleeDamage(r, p) };
}
async function army(pl, n = 0) {
  const p = getP(pl), per = 8, list = [...p.sh].sort((a, b) => Number(isOut(pl.id, b)) - Number(isOut(pl.id, a)) || b.l - a.l), pages = Math.max(1, Math.ceil(list.length / per));
  n = Math.min(n, pages - 1);
  const rows = [
    [`§dInvocar a las más fuertes\n§7Activas ${activeOf(pl.id).length}/${maxActive(p)} · Guardadas ${p.sh.length}/${maxStore(p)}`, () => { say(pl, `${summonBest(pl)} sombras invocadas.`); }, I("sombra")],
    ["§7Guardar a todas\n§8Vuelven a tu sombra", () => recallAll(pl.id), I("volver")],
    [`§fConducta: §d${MODES[p.mode][0]}\n§7${MODES[p.mode][1]}`, () => modes(pl), I(MODES[p.mode][2])]];
  if (!list.length) rows.push(["§7Aún no tienes sombras\n§8Derrota a un enemigo y usa el Sello de Extracción junto a su eco", () => army(pl), I("poder")]);
  for (const r of list.slice(n * per, n * per + per)) {
    const k = RANKS[rankOf(r.l)], v = vitals(pl, r);
    rows.push([`§f${g("rango" + rankOf(r.l))}${k.c}${shadowName(r)} §7Nv.${r.l} ${isOut(pl.id, r) ? "§a●" : "§8○"}\n${k.c}${k.n}\n§f${g("vida")}§c${Math.ceil(v.hp)}§8/§7${Math.round(v.max)} §f${g("dano")}${v.dmg.toFixed(1)}`, () => one(pl, r), portrait(r.t)]);
  }
  if (n + 1 < pages) rows.push([`§fSiguiente §8(${n + 2}/${pages})`, () => army(pl, n + 1), I("agi")]);
  if (n > 0) rows.push([`§fAnterior §8(${n}/${pages})`, () => army(pl, n - 1), I("volver")]);
  await page(pl, 1, "EJÉRCITO", rows);
}
const modes = (pl) => page(pl, 1, "CONDUCTA", [...Object.entries(MODES).map(([k, [n, d, ic]]) => [`${getP(pl).mode === k ? "§a● " : "§f"}${n}\n§7${d}`, () => { setMode(pl, k); return army(pl); }, I(ic)]), back(() => army(pl))]);
async function one(pl, r) {
  const p = getP(pl), m = MOBS[r.t], ri = rankOf(r.l), k = RANKS[ri], nx = RANKS[ri + 1], out = isOut(pl.id, r), v = vitals(pl, r);
  await page(pl, 1, "SOMBRA", [
    [`§l${k.c}${shadowName(r)}§r §8${r.n ? m.n : ""}\n§f${g("rango" + ri)}${k.c}${k.n}  §f${g("nivel")}§dNv.${r.l}\n${bar(v.hp, v.max, 12)}\n§f${g("vida")}§c${Math.ceil(v.hp)}§8/§7${Math.round(v.max)}  §f${g("dano")}${v.dmg.toFixed(1)}  §f${g("poder")}§dx${power(r, p).toFixed(2)}\n${bar(r.x, need(r.l), 12, "azu")} §8XP`, () => one(pl, r), portrait(r.t), true],
    [`§d${m.a.n}\n§7${m.a.d}`, () => one(pl, r), I("poder")],
    [nx ? `§7Próximo rango: ${nx.c}${nx.n}\n§8Al llegar al nivel ${nx.min}` : "§dRango máximo", () => one(pl, r), I("rango" + Math.min(6, ri + 1))],
    [out ? "§7Guardar" : "§aInvocar", () => { if (out) recallRec(pl.id, r); else { const e = summon(pl, r); if (e) deny(pl, `${shadowName(r)}: ${e}.`); } }, I(out ? "volver" : "sombra")],
    ["§fCambiar nombre", () => rename(pl, r), I("mision")],
    ...(p.sh.length > 1 ? [["§fAbsorber otra sombra\n§8Gana su experiencia", () => absorb(pl, r), I("esencia")]] : []),
    ["§cLiberar\n§8La pierdes para siempre", () => confirm(pl, 1, "LIBERAR", `§l¿Liberar a ${shadowName(r)}?§r\n§7Nivel ${r.l}. No se puede deshacer.`, () => { release(pl, r); return army(pl); }, () => one(pl, r)), I("peligro")], back(() => army(pl))]);
}
async function rename(pl, r) {
  const q = await new ModalFormData().title("Nombre de la sombra").textField("Nuevo nombre (máx. 20)", MOBS[r.t].n, { defaultValue: r.n }).show(pl);
  if (!ok(pl)) return;
  if (!q.canceled) { r.n = String(q.formValues[0]).replace(/[§\n]/g, "").trim().slice(0, 20); save(pl); refreshAll(pl); }
  return one(pl, r);
}
function absorb(pl, r) {
  const l = getP(pl).sh.filter((x) => x !== r).sort((a, b) => a.l - b.l).slice(0, 20);
  return page(pl, 1, "ABSORBER", [[`§l${shadowName(r)}§r\n§7Elige qué sombra absorberá. La elegida desaparece y le entrega su experiencia.`, () => absorb(pl, r), portrait(r.t), true],
    ...l.map((x) => [`§f${g("rango" + rankOf(x.l))}${RANKS[rankOf(x.l)].c}${shadowName(x)}\n§7Nivel ${x.l}`, () => confirm(pl, 1, "ABSORBER", `§l¿Absorber a ${shadowName(x)}?§r\n§7Nivel ${x.l}. Desaparecerá para siempre.`, () => {
      if (getP(pl).sh.includes(x)) { let sum = x.x; for (let i = 1; i < x.l; i++) sum += need(i); release(pl, x); shadowXp(pl, r, 30 * MOBS[x.t].t + sum * 0.6); save(pl); }
      return one(pl, r);
    }, () => absorb(pl, r)), portrait(x.t)]), back(() => one(pl, r))]);
}

// ───────── Artes, misiones, tienda ─────────
const SK = { velo: "agi", bola: "fuego", tajo: "dano", niebla: "sombra", abismo: "peligro", garra: "fue", trueque: "poder", filos: "modoA", eclipse: "rango6" };
async function skills(pl) {
  const p = getP(pl);
  await page(pl, 2, "ARTES", Object.entries(SKILLS).map(([k, s]) => { const u = usable(p, k); return [`${u ? (p.skill === k ? "§a● " : "§d") : "§8"}${s.n}${u ? `  §f${g("mana")}§b${s.mp} §8${s.cd}s` : ""}\n${u ? "§7" + s.d : `§8Nivel ${s.lv}${s.cls ? " y haber despertado" : ""}`}`, () => { if (u) { p.skill = k; save(pl); } else deny(pl, "Aún no dominas esa arte."); return skills(pl); }, I(SK[k])]; }));
}
async function daily(pl) {
  const p = getP(pl), ic = { k: "dano", w: "agi", m: "fue" };
  await page(pl, 3, "MISIONES", [[`§lEntrenamiento diario§r\n§7${p.q.done ? "§aCompletado. Vuelve mañana." : "Complétalo antes de que acabe el día."}\n\n§f+3 puntos  §f${g("esencia")}§d${40 + p.lvl}  §f${g("vida")}§cTotal`, () => daily(pl), I("mision"), true],
    ...quests(p).map((q) => { const v = p.q.done ? q.need : Math.min(q.need, Math.floor(p.q[q.id])); return [`${v >= q.need ? "§a" : "§f"}${q.n}\n${bar(v, q.need, 10, v >= q.need ? "vio" : "azu")} §7${v}/${q.need}`, () => daily(pl), I(ic[q.id])]; })]);
}
const GOODS = [
  ["Daga Umbral", 60, (pl) => give(pl, "umbral:daga"), 0, "textures/umbral/daga"], ["Filo del Soberano", 400, (pl) => give(pl, "umbral:filo"), 30, "textures/umbral/filo"],
  ["Frasco de maná", 15, (pl) => { const p = getP(pl); p.mana = maxMana(p); }, 0, I("mana")], ["Curación total", 25, (pl) => heal(pl, 999), 0, I("vida")],
  ["Manzana dorada", 45, (pl) => give(pl, "minecraft:golden_apple"), 0, I("vit")], ["Tótem de inmortalidad", 300, (pl) => give(pl, "minecraft:totem_of_undying"), 0, I("rango4")],
  ["Reiniciar estadísticas", 150, (pl) => { const p = getP(pl); for (const k in p.st) { p.pts += p.st[k]; p.st[k] = 0; } applyStats(pl); refreshAll(pl); }, 0, I("xp")],
  ["Recuperar Núcleo y Sellos", 0, (pl) => giveKit(pl), 0, "textures/umbral/nucleo"],
];
export function give(pl, id, keep) {
  const s = new ItemStack(id, 1); if (keep) s.keepOnDeath = true;
  const rest = pl.getComponent("minecraft:inventory").container.addItem(s); if (rest) pl.dimension.spawnItem(rest, pl.location);
}
export function giveKit(pl) {
  const c = pl.getComponent("minecraft:inventory").container, has = new Set(); for (let i = 0; i < c.size; i++) has.add(c.getItem(i)?.typeId);
  for (const id of ["umbral:nucleo", "umbral:extraccion", "umbral:artes"]) if (!has.has(id)) give(pl, id, true);
}
async function shop(pl) {
  const p = getP(pl);
  await page(pl, 4, "TIENDA", [[`§lMercado del Umbral§r\n§7La Esencia se obtiene al derrotar enemigos.\n\n§f${g("esencia")}§d${p.gold} Esencia`, () => shop(pl), I("tienda"), true],
    ...GOODS.map(([n, c, f, lv, ic]) => { const can = p.lvl >= lv && p.gold >= c; return [`${can ? "§f" : "§8"}${n}\n${c ? `§f${g("esencia")}${can ? "§d" : "§c"}${c}` : "§aGratis"}${p.lvl < lv ? ` §c· Nivel ${lv}` : ""}`, () => {
      if (!can) deny(pl, p.lvl < lv ? `Requiere nivel ${lv}.` : "No tienes suficiente Esencia."); else { p.gold -= c; f(pl); save(pl); sound(pl.dimension, "random.orb", pl.location, 0.6, 0.8); }
      return shop(pl);
    }, ic]; })]);
}

// ───────── Bestiario y ajustes ─────────
async function codex(pl, n = 0) {
  const l = Object.entries(MOBS), per = 10, pages = Math.ceil(l.length / per);
  await page(pl, 5, `BESTIARIO ${n + 1}/${pages}`, [...l.slice(n * per, n * per + per).map(([id, m]) => [`§f${m.n} §8· §d${m.a.n}\n§7${m.a.d}`, () => entry(pl, id, n), portrait(id)]),
    ...(n + 1 < pages ? [["§fSiguiente", () => codex(pl, n + 1), I("agi")]] : []), ...(n ? [["§fAnterior", () => codex(pl, n - 1), I("volver")]] : [])]);
}
function entry(pl, id, n) {
  const m = MOBS[id], T = { hit: "Al golpear", cast: "A distancia", aura: "Pasiva" }, own = getP(pl).sh.filter((r) => r.t === id).length;
  return page(pl, 5, "BESTIARIO", [[`§l§d${m.n}§r\n§7Categoría ${"I II III IV V VI".split(" ")[m.t - 1]}\n§f${g("vida")}§c${m.hp}  §f${g("dano")}${m.dm}\n§7${own ? `§aTienes ${own}` : "§8No la tienes"}`, () => entry(pl, id, n), portrait(id), true], [`§d${m.a.n}\n§7${m.a.d}`, () => entry(pl, id, n), I("poder")], [`§f${T[m.a.k]}\n§7Se recarga en ${m.a.cd} s`, () => entry(pl, id, n), I("agi")], back(() => codex(pl, n))]);
}
async function options(pl) {
  const p = getP(pl), o = p.opt, sw = (k, n, d, ic, f = () => {}) => [`§f${n}: ${o[k] ? "§aSí" : "§cNo"}\n§7${d}`, () => { o[k] = !o[k]; f(); save(pl); return options(pl); }, I(ic)];
  await page(pl, 6, "AJUSTES", [
    [`§fPlacas de sombras: §d${PLATES[o.plate]}\n§7Información sobre sus cabezas`, () => { o.plate = (o.plate + 1) % 3; save(pl); refreshAll(pl); return options(pl); }, I("sombra")],
    [`§fAura de sombra: §d${AURAS[o.aura]}\n§7Bájala si el juego va lento`, () => { o.aura = (o.aura + 1) % 3; save(pl); auraAll(pl); return options(pl); }, I("poder")],
    sw("hud", "Barra de estado", "Nivel, vida y maná en pantalla", "vida"), sw("speed", "Velocidad por Agilidad", "Efecto de rapidez permanente", "agi", () => { if (!o.speed) attempt(() => pl.removeEffect("speed")); }),
    sw("penal", "Penalización diaria", "Castigo si no entrenas", "peligro"), sw("classic", "Interfaz clásica", "Menú con el aspecto normal del juego", "ajustes")]);
}
