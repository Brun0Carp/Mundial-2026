// Artes activas del jugador.
import { now, ok, alive, attempt, burst, line, ring, sound, eff, knock, flat, mid, enemies, dist, later, spark } from "./util.js";
import { getP, save } from "./player.js";
import { damage, run, marks } from "./fx.js";
import { alliesOf, activeOf } from "./shadows.js";
import { lanzarBola } from "./bola.js";

const atk = (p, base) => base * (1 + p.st.fue * 0.02);
function looked(pl, r) {
  return attempt(() => pl.getEntitiesFromViewDirection({ maxDistance: r }).map((x) => x.entity).find((e) => alive(e) && enemies(pl.dimension, e.location, 1).some((q) => q.id === e.id)))
    ?? enemies(pl.dimension, pl.location, r).sort((a, b) => dist(a.location, pl.location) - dist(b.location, pl.location))[0];
}
const ctx = (pl, t, c) => ({ s: pl, o: pl, t, p: 1, c, delay: 0 });

export function tirarBola(pl, n) {
  const v = pl.getViewDirection(), h = pl.getHeadLocation(); lanzarBola(pl, { x: h.x + v.x * 0.9, y: h.y - 0.15 + v.y * 0.9, z: h.z + v.z * 0.9 }, v, n);
}
/** lv nivel · cls requiere despertar · mp maná · cd segundos. use() devuelve false si no hay objetivo (no gasta maná). */
export const SKILLS = {
  velo: { n: "Paso del Velo", d: "Impulso veloz hacia donde miras.", lv: 1, mp: 8, cd: 1.5, use(pl) {
    const v = pl.getViewDirection(), l = Math.hypot(v.x, v.z) || 1; burst(pl.dimension, mid(pl), "7a20ff");
    knock(pl, { x: v.x / l, z: v.z / l }, 3.2, 0.25 + Math.max(0, v.y) * 0.6); eff(pl, "resistance", 1, 1, false); sound(pl.dimension, "mob.phantom.swoop", pl.location, 0.6, 1.4); } },
  bola: { n: "Bola de Fuego", d: "Lanza una bola que estalla y quema alrededor.", lv: 1, mp: 14, cd: 2, use(pl, p) { tirarBola(pl, atk(p, 12) * (1 + p.st.int * 0.01)); } },
  tajo: { n: "Tajo Creciente", d: "Corte en arco a todo lo que tienes delante.", lv: 5, mp: 18, cd: 4, use(pl, p) {
    const v = pl.getViewDirection(), a = pl.location;
    for (let i = -6; i <= 6; i++) { const t = Math.atan2(v.z, v.x) + i * 0.16; spark(pl.dimension, { x: a.x + Math.cos(t) * 3.2, y: a.y + 1.1, z: a.z + Math.sin(t) * 3.2 }, "c58bff"); }
    for (const e of enemies(pl.dimension, a, 5.5)) { const u = flat(a, e.location); if (u.x * v.x + u.z * v.z > 0.2) { damage(ctx(pl, e, ""), e, atk(p, 10)); knock(e, u, 1, 0.3); } }
    sound(pl.dimension, "item.trident.throw", a, 1, 0.8); } },
  niebla: { n: "Manto de Niebla", d: "Invisible y veloz durante 10 s.", lv: 8, mp: 30, cd: 20, use(pl) {
    eff(pl, "invisibility", 10, 0, false); eff(pl, "speed", 10, 1, false); burst(pl.dimension, mid(pl), "444466"); sound(pl.dimension, "random.fizz", pl.location, 0.5, 0.6); } },
  abismo: { n: "Presión Abisal", d: "Paraliza y debilita a los enemigos cercanos.", lv: 15, mp: 35, cd: 14, use(pl) {
    const l = enemies(pl.dimension, pl.location, 9); if (!l.length) return false;
    ring(pl.dimension, pl.location, 5, "b01040", 26); for (const e of l) run(ctx(pl, e, "b01040"), [["stun", 4], ["mark", 6, 1.25]]);
    sound(pl.dimension, "mob.warden.heartbeat", pl.location, 1.5, 0.6); } },
  garra: { n: "Garra Invisible", d: "Atrae al enemigo que miras y lo estrella.", lv: 20, mp: 25, cd: 6, use(pl, p) {
    const e = looked(pl, 20); if (!e) return false;
    line(pl.dimension, mid(pl), mid(e), "8ab4ff"); run(ctx(pl, e, "8ab4ff"), [["pull", 3]]); later(12, () => { if (alive(e)) { knock(e, { x: 0, z: 0 }, 0, 0.7); damage(ctx(pl, e, ""), e, atk(p, 14)); } }); } },
  trueque: { n: "Trueque de Sombra", d: "Cambias de lugar con tu sombra más lejana.", lv: 12, cls: 1, mp: 20, cd: 5, use(pl) {
    const e = alliesOf(pl).filter((x) => x.dimension.id === pl.dimension.id).sort((a, b) => dist(b.location, pl.location) - dist(a.location, pl.location))[0]; if (!e) return false;
    const a = { ...pl.location }, b = { ...e.location }; burst(pl.dimension, mid(pl), "7a20ff"); burst(pl.dimension, mid(e), "7a20ff");
    pl.teleport(b); e.teleport(a); sound(pl.dimension, "mob.endermen.portal", b); } },
  filos: { n: "Lluvia de Filos", d: "Decenas de cortes sobre hasta 6 enemigos.", lv: 25, mp: 55, cd: 15, use(pl, p) {
    const l = enemies(pl.dimension, pl.location, 12).slice(0, 6); if (!l.length) return false;
    for (const e of l) run(ctx(pl, e, "d8c0ff"), [["flurry", 5, atk(p, 5)]]); sound(pl.dimension, "item.trident.riptide_2", pl.location); } },
  eclipse: { n: "Eclipse del Soberano", d: "15 s: tus sombras se desatan y los enemigos se hunden.", lv: 40, cls: 1, mp: 100, cd: 60, use(pl) {
    const p = getP(pl); for (const r of p.sh) if (r.down > now()) r.down = 0;
    pl.onScreenDisplay.setTitle("§0§l☾ §5ECLIPSE §0☽", { fadeInDuration: 5, stayDuration: 25, fadeOutDuration: 10 }); sound(pl.dimension, "mob.wither.spawn", pl.location, 0.8, 0.6);
    for (let i = 0; i < 15; i++) later(1 + i * 20, () => {
      if (!alive(pl)) return; ring(pl.dimension, pl.location, 6, "5a10c8", 18); ring(pl.dimension, pl.location, 12, "2a0860", 26);
      for (const a of activeOf(pl.id)) if (ok(a.e)) { eff(a.e, "speed", 2, 1, false); eff(a.e, "resistance", 2, 1, false); eff(a.e, "regeneration", 3, 2, false); a.cd = Math.min(a.cd, now() + 30); }
      for (const e of enemies(pl.dimension, pl.location, 12)) { eff(e, "slowness", 2, 2); marks.set(e.id, { until: now() + 30, mult: 1.5 }); }
    }); } },
};
export const usable = (p, k) => p.lvl >= SKILLS[k].lv && (!SKILLS[k].cls || p.cls > 0);

export function cast(pl) {
  const p = getP(pl), k = p.skill, s = SKILLS[k], bar = (m) => pl.onScreenDisplay.setActionBar(m);
  if (!usable(p, k)) return bar(`§c${s.n}: requiere nivel ${s.lv}${s.cls ? " y haber despertado" : ""}`);
  if ((p.cd[k] ?? 0) > now()) return bar(`§7${s.n}: ${((p.cd[k] - now()) / 20).toFixed(1)} s`);
  if (p.mana < s.mp) return bar(`§9Maná insuficiente (${s.mp})`);
  if (s.use(pl, p) === false) return bar("§7Sin objetivo");
  p.mana -= s.mp; p.cd[k] = now() + s.cd * 20;
}
export function cycle(pl) {
  const p = getP(pl), l = Object.keys(SKILLS).filter((k) => usable(p, k));
  p.skill = l[(l.indexOf(p.skill) + 1) % l.length]; save(pl);
  pl.onScreenDisplay.setActionBar(`§dArte: §f${SKILLS[p.skill].n} §9(${SKILLS[p.skill].mp} maná)`); sound(pl.dimension, "random.click", pl.location, 0.5);
}
