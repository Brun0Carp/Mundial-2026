// Ventanas del Sistema.
import { ItemStack, system } from "@minecraft/server";
import { ActionFormData, ModalFormData, MessageFormData } from "@minecraft/server-ui";
import { MOBS, RANKS, rankOf } from "./mobs.js";
import { getP, save, STATS, gradeOf, className, xpNeed, maxMana, maxActive, maxStore, applyStats, quests, setLevel } from "./player.js";
import { SKILLS, usable } from "./skills.js";
import { activeOf, isOut, label, need, power, meleeDamage, recallAll, recallRec, release, setMode, shadowName, shadowXp, summon, summonBest } from "./shadows.js";
import { startTrial, inTrial, awaken } from "./trial.js";
import { attempt, heal, hpOf, ok } from "./util.js";

const MODES = { agresivo: "Agresivo (atacan a todo monstruo)", defensivo: "Defensivo (solo te protegen)", quieto: "Guardia (vigilan su posición)" };
const bar = (v, m, n = 12) => { const k = Math.round(Math.min(1, v / m) * n); return "§d" + "█".repeat(k) + "§8" + "█".repeat(n - k) + "§r"; };
const guard = (pr) => pr.catch((e) => console.warn(`[Umbral] menú: ${e}\n${e?.stack}`));
async function pick(pl, title, body, items) {
  const f = new ActionFormData().title(title).body(body);
  for (const [t, , icon] of items) icon ? f.button(t, icon) : f.button(t);
  const r = await f.show(pl);
  if (!r.canceled && ok(pl)) await items[r.selection][1]?.();
}
export const openMain = (pl) => guard(main(pl));

/** Primera ventana: sale sola y, si el jugador está ocupado (chat, inventario...), se reintenta. */
export const openStart = (pl) => guard(start(pl));
async function start(pl, tries = 60) {
  const r = await new ActionFormData().title("§5MONARCA UMBRAL").body("El Sistema te ha elegido.\n\n§dInicio rápido§r: nivel 10, ya despierto y con tres sombras (zombi, araña y esqueleto).\n\n§7Desde cero§r: nivel 1. Despiertas en el nivel 10.\n")
    .button("§5Inicio rápido\n§8Con sombras desde ya").button("Empezar desde cero").show(pl);
  if (!ok(pl)) return;
  if (r.canceled) { if (r.cancelationReason === "UserBusy" && tries > 0) system.runTimeout(() => { if (ok(pl)) guard(start(pl, tries - 1)); }, 40); return; }
  getP(pl).started = true;
  if (r.selection === 0) quickStart(pl); else save(pl);
}
export function quickStart(pl) {
  const p = getP(pl); p.started = true;
  setLevel(pl, 10); if (!p.cls) awaken(pl);
  for (const t of ["zombie", "spider", "skeleton"]) p.sh.push({ i: p.next++, t, l: 5, x: 0, n: "", down: 0 });
  save(pl); summonBest(pl);
}

async function main(pl) {
  const p = getP(pl), g = gradeOf(p.lvl), h = hpOf(pl);
  const body = [
    `§f${pl.name} §8· §d${className(p)}`,
    `§7Rango ${g[2]}${g[1]}   §7Nivel §f${p.lvl}`,
    `§7XP ${bar(p.xp, xpNeed(p.lvl))} §f${Math.floor(p.xp)}/${xpNeed(p.lvl)}`,
    `§cVida §f${Math.ceil(h.currentValue)}/${Math.ceil(h.effectiveMax)}   §9Maná §f${Math.floor(p.mana)}/${maxMana(p)}`,
    `§7Esencia §f${p.gold}   §7Sombras §f${activeOf(pl.id).length}/${maxActive(p)} §8(${p.sh.length}/${maxStore(p)} guardadas)`, ""].join("\n");
  const it = [
    [`Estadísticas${p.pts ? ` §2(+${p.pts})` : ""}`, () => stats(pl), "textures/umbral/nucleo"],
  ];
  if (!p.cls) it.push([p.lvl >= 10 ? "§5¡Prueba del Despertar!" : "Prueba del Despertar\n§8Requiere nivel 10", () => trial(pl), "textures/umbral/extraccion"]);
  else it.push(["Ejército de Sombras", () => army(pl), "textures/umbral/extraccion"]);
  it.push(["Artes", () => skills(pl), "textures/umbral/artes"], ["Entrenamiento diario", () => daily(pl)], ["Tienda", () => shop(pl)], ["Bestiario de habilidades", () => codex(pl)], ["Ajustes", () => options(pl)]);
  await pick(pl, "§5SISTEMA", body, it);
}
async function trial(pl) {
  if (inTrial(pl.id)) return pl.sendMessage("§5[Sistema]§7 La prueba ya está en curso.");
  const r = await new MessageFormData().title("Prueba del Despertar").body("Tres oleadas de Heraldos del Umbral aparecerán a tu alrededor.\n\nSi caes o te alejas más de 40 bloques, fallas (puedes repetirla).\n\nBusca un lugar abierto y prepárate.").button1("Comenzar").button2("Todavía no").show(pl);
  if (r.selection === 0) startTrial(pl);
}
async function stats(pl) {
  const p = getP(pl), k = Object.keys(STATS);
  const body = `§7Puntos disponibles: §d${p.pts}\n\n` + k.map((s) => `${STATS[s].i}${STATS[s].n}: §f${p.st[s]} §8${STATS[s].d}`).join("\n") + "\n";
  await pick(pl, "§5ESTADÍSTICAS", body, [
    ...k.map((s) => [`${STATS[s].n}  §8${p.st[s]}`, async () => {
      if (p.pts < 1) { pl.sendMessage("§5[Sistema]§7 No tienes puntos. Sube de nivel o completa el entrenamiento diario."); return stats(pl); }
      const r = await new ModalFormData().title(STATS[s].n).slider(`${STATS[s].d}\n\nPuntos a asignar`, 0, p.pts, { defaultValue: 1 }).show(pl);
      const n = r.canceled ? 0 : Math.min(p.pts, Number(r.formValues[0]));
      if (n > 0) { p.st[s] += n; p.pts -= n; applyStats(pl); save(pl); }
      return stats(pl);
    }]), ["« Volver", () => main(pl)]]);
}

async function army(pl, page = 0) {
  const p = getP(pl), per = 8, list = [...p.sh].sort((a, b) => Number(isOut(pl.id, b)) - Number(isOut(pl.id, a)) || b.l - a.l), pages = Math.max(1, Math.ceil(list.length / per));
  page = Math.min(page, pages - 1);
  const it = [
    ["§2Invocar a las más fuertes", () => { pl.sendMessage(`§5[Sistema]§r ${summonBest(pl)} sombras invocadas.`); }],
    ["§4Guardar a todas", () => recallAll(pl.id)],
    [`Conducta\n§8${MODES[p.mode]}`, () => modes(pl)],
    ...list.slice(page * per, page * per + per).map((r) => [`${label(r).replace("\n", " ")}\n${isOut(pl.id, r) ? "§2● fuera" : "§8○ guardada"}`, () => one(pl, r)]),
  ];
  if (page + 1 < pages) it.push(["Siguiente »", () => army(pl, page + 1)]);
  if (page > 0) it.push(["« Anterior", () => army(pl, page - 1)]);
  it.push(["« Volver", () => main(pl)]);
  await pick(pl, "§5EJÉRCITO", list.length ? `§7Activas ${activeOf(pl.id).length}/${maxActive(p)} · Página ${page + 1}/${pages}` : "§7Aún no tienes sombras. Derrota a un enemigo y usa el Sello de Extracción junto a su eco.", it);
}
const modes = (pl) => pick(pl, "CONDUCTA", "", Object.entries(MODES).map(([k, n]) => [n, () => { setMode(pl, k); return army(pl); }]));
async function one(pl, r) {
  const p = getP(pl), m = MOBS[r.t], k = RANKS[rankOf(r.l)], nx = RANKS[rankOf(r.l) + 1], out = isOut(pl.id, r);
  const body = [`${k.c}${shadowName(r)} §7(${m.n})`, `§7Rango ${k.c}${k.n}${nx ? ` §8→ ${nx.n} en Nv.${nx.min}` : ""}`, `§7Nivel §f${r.l}  ${bar(r.x, need(r.l), 10)} §f${Math.floor(r.x)}/${need(r.l)}`,
    `§cVida §f${Math.round(m.hp * k.hp)}   §6Daño §f${meleeDamage(r, p).toFixed(1)}   §dPoder §fx${power(r, p).toFixed(2)}`, "", `§d${m.a.n}`, `§7${m.a.d}`, ""].join("\n");
  const others = p.sh.filter((x) => x !== r);
  await pick(pl, "§5SOMBRA", body, [
    [out ? "Guardar" : "Invocar", () => { if (out) recallRec(pl.id, r); else { const e = summon(pl, r); if (e) pl.sendMessage(`§5[Sistema]§c ${shadowName(r)}: ${e}.`); } }],
    ["Cambiar nombre", async () => {
      const q = await new ModalFormData().title("Nombre").textField("Nombre de la sombra", m.n, { defaultValue: r.n }).show(pl);
      if (!q.canceled) { r.n = String(q.formValues[0]).replace(/[§\n]/g, "").trim().slice(0, 20); const a = activeOf(pl.id).find((x) => x.rec === r); if (a && ok(a.e)) a.e.nameTag = label(r); save(pl); }
      return one(pl, r);
    }],
    ...(others.length ? [["Absorber otra sombra\n§8Le da su experiencia", () => absorb(pl, r)]] : []),
    ["§4Liberar", async () => {
      const q = await new MessageFormData().title("Liberar sombra").body(`¿Liberar a ${shadowName(r)} (Nv.${r.l}) para siempre?`).button1("Liberar").button2("Cancelar").show(pl);
      if (q.selection === 0) release(pl, r);
      return army(pl);
    }], ["« Volver", () => army(pl)]]);
}
function absorb(pl, r) {
  const l = getP(pl).sh.filter((x) => x !== r).sort((a, b) => a.l - b.l).slice(0, 20);
  return pick(pl, "ABSORBER", `§7La sombra elegida desaparece y ${shadowName(r)} gana su experiencia.`, [...l.map((x) => [label(x).replace("\n", " "), async () => {
    const q = await new MessageFormData().title("Absorber").body(`${shadowName(x)} (Nv.${x.l}) desaparecerá para siempre. ¿Continuar?`).button1("Absorber").button2("Cancelar").show(pl);
    if (q.selection === 0 && getP(pl).sh.includes(x)) { let sum = x.x; for (let i = 1; i < x.l; i++) sum += need(i); release(pl, x); shadowXp(pl, r, 30 * MOBS[x.t].t + sum * 0.6); save(pl); }
    return one(pl, r);
  }]), ["« Volver", () => one(pl, r)]]);
}

async function skills(pl) {
  const p = getP(pl);
  await pick(pl, "§5ARTES", `§7Elige la que lanzará el §dSello de Artes§7.\nAgachado + usar cambia de arte sin abrir el menú.\n\n` + Object.values(SKILLS).map((s) => `§d${s.n}§8 ${s.mp} maná · ${s.cd} s\n§7${s.d}`).join("\n") + "\n",
    [...Object.entries(SKILLS).map(([k, s]) => [usable(p, k) ? `${p.skill === k ? "§2● " : ""}${s.n}` : `§8${s.n}\nNivel ${s.lv}${s.cls ? " + Despertar" : ""}`, () => { if (usable(p, k)) { p.skill = k; save(pl); } return skills(pl); }]), ["« Volver", () => main(pl)]]);
}
async function daily(pl) {
  const p = getP(pl);
  await pick(pl, "§5ENTRENAMIENTO", quests(p).map((q) => `${p.q[q.id] >= q.need || p.q.done ? "§a✔" : "§7○"} ${q.n}: §f${Math.min(q.need, Math.floor(p.q[q.id]))}/${q.need}`).join("\n") + `\n\n§7Recompensa: +3 puntos, Esencia, XP y curación total.${p.q.done ? "\n§aCompletado por hoy." : ""}\n`, [["« Volver", () => main(pl)]]);
}

const GOODS = [
  ["Daga Umbral", 60, (pl) => give(pl, "umbral:daga")], ["Filo del Soberano", 400, (pl) => give(pl, "umbral:filo"), 30],
  ["Frasco de maná", 15, (pl) => { const p = getP(pl); p.mana = maxMana(p); }], ["Curación total", 25, (pl) => heal(pl, 999)],
  ["Manzana dorada", 45, (pl) => give(pl, "minecraft:golden_apple")], ["Tótem de inmortalidad", 300, (pl) => give(pl, "minecraft:totem_of_undying")],
  ["Reiniciar estadísticas", 150, (pl) => { const p = getP(pl); for (const k in p.st) { p.pts += p.st[k]; p.st[k] = 0; } applyStats(pl); }],
  ["Recuperar Núcleo y Sellos", 0, (pl) => giveKit(pl)],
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
  await pick(pl, "§5TIENDA", `§7Esencia: §d${p.gold}\n§8Se obtiene al derrotar enemigos.`, [...GOODS.map(([n, c, f, lv = 0]) => [`${n}\n§8${c ? c + " Esencia" : "Gratis"}${p.lvl < lv ? ` · Nivel ${lv}` : ""}`, () => {
    if (p.lvl < lv || p.gold < c) pl.sendMessage("§5[Sistema]§c No cumples los requisitos."); else { p.gold -= c; f(pl); save(pl); }
    return shop(pl);
  }]), ["« Volver", () => main(pl)]]);
}
async function codex(pl, page = 0) {
  const l = Object.values(MOBS), per = 12, pages = Math.ceil(l.length / per), TYPE = { hit: "al golpear", cast: "a distancia", aura: "pasiva" };
  const it = []; if (page + 1 < pages) it.push(["Siguiente »", () => codex(pl, page + 1)]); if (page) it.push(["« Anterior", () => codex(pl, page - 1)]); it.push(["« Volver", () => main(pl)]);
  await pick(pl, `BESTIARIO ${page + 1}/${pages}`, l.slice(page * per, page * per + per).map((m) => `§f${m.n} §8· §d${m.a.n} §8(${TYPE[m.a.k]}, ${m.a.cd} s)\n§7${m.a.d}`).join("\n\n") + "\n", it);
}
async function options(pl) {
  const p = getP(pl), r = await new ModalFormData().title("AJUSTES").toggle("Mostrar barra de estado", { defaultValue: p.opt.hud }).toggle("Velocidad extra por Agilidad", { defaultValue: p.opt.speed }).toggle("Penalización si no entrenas", { defaultValue: p.opt.penal }).show(pl);
  if (r.canceled) return main(pl);
  [p.opt.hud, p.opt.speed, p.opt.penal] = r.formValues.map(Boolean); if (!p.opt.speed) attempt(() => pl.removeEffect("speed")); save(pl); return main(pl);
}
