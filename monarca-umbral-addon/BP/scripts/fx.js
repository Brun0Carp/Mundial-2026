// Motor de efectos. Cada habilidad es una lista de [efecto, ...parámetros] que se ejecuta con un contexto:
// { s: sombra (o jugador), o: dueño, t: objetivo, p: potencia, c: color, delay: ticks antes de dañar, rec }
import { world, system, ItemStack } from "@minecraft/server";
import { G, now, ok, alive, attempt, dist, flat, mid, hpOf, heal, eff, knock, spark, burst, line, ring, sound, later, enemies, hostile, isPlayer, clamp } from "./util.js";
import { alliesOf } from "./shadows.js";
import { getP, addGold, addMana } from "./player.js";

export const marks = new Map(); // id → { until, mult }
const dots = [], zones = [], webs = [];

export function damage(ctx, t, amount) {
  const run = () => {
    if (!alive(t) || amount <= 0) return;
    const src = ok(ctx.s) ? ctx.s : ok(ctx.o) ? ctx.o : undefined;
    const m = marks.get(t.id);
    const v = amount * (m && m.until > now() ? m.mult : 1);
    G.ability = true;
    try { t.applyDamage(v, src ? { cause: "entityAttack", damagingEntity: src } : undefined); } catch { /* objetivo descargado */ } finally { G.ability = false; }
  };
  ctx.delay ? later(ctx.delay, run) : run();
}
const boss = (t) => (hpOf(t)?.effectiveMax ?? 0) >= 150;

const BAD = ["poison", "wither", "weakness", "slowness", "blindness", "nausea", "hunger", "mining_fatigue", "darkness", "fatal_poison", "levitation", "bad_omen"];

const FX = {
  dmg: (c, n) => damage(c, c.t, n * c.p),
  late: (c, secs, n) => later(secs * 20, () => { if (alive(c.t)) { burst(c.t.dimension, mid(c.t), c.c); damage({ ...c, delay: 0 }, c.t, n * c.p); } }),
  dot: (c, n, secs) => dots.push({ c: { ...c, delay: 0 }, t: c.t, n: n * c.p, left: secs, next: now() + 20 }),
  // Veneno: efecto del juego + daño propio, así también afecta a los no-muertos.
  tox: (c, n, secs) => { eff(c.t, "poison", secs, 0); dots.push({ c: { ...c, delay: 0 }, t: c.t, n: n * c.p * 0.7, left: secs, next: now() + 20 }); },
  eff: (c, id, secs, amp) => eff(c.t, id, secs, amp),
  own: (c, id, secs, amp) => { if (ok(c.o)) eff(c.o, id, secs, amp, false); },
  slf: (c, id, secs, amp) => { if (ok(c.s)) eff(c.s, id, secs, amp, false); },
  ally: (c, id, secs, amp) => { for (const a of alliesOf(c.o)) eff(a, id, secs, amp, false); },
  stun: (c, secs) => { const k = boss(c.t) ? 0.4 : 1; eff(c.t, "slowness", secs * k, 6); eff(c.t, "weakness", secs * k, 3); ring(c.t.dimension, c.t.location, 0.8, c.c, 8); },
  fire: (c, secs) => attempt(() => c.t.setOnFire(secs, true)),
  knock: (c, h, v) => { const k = boss(c.t) ? 0.3 : 1; knock(c.t, flat(c.s.location, c.t.location), h * k, v * k); },
  pull: (c, h) => { const k = boss(c.t) ? 0.2 : 1, a = c.from ?? c.s.location; if (dist(a, c.t.location) > 1.5) knock(c.t, flat(c.t.location, a), h * k, 0.3); },
  leap: (c) => { const d = flat(c.s.location, c.t.location), l = dist(c.s.location, c.t.location); knock(c.s, d, clamp(l * 0.35, 0.8, 3.5), 0.4); c.delay = 8; },
  behind: (c) => {
    const v = attempt(() => c.t.getViewDirection(), { x: 0, z: 1 }), l = c.t.location, len = Math.hypot(v.x, v.z) || 1;
    burst(c.s.dimension, mid(c.s), c.c);
    attempt(() => c.s.tryTeleport({ x: l.x - v.x / len * 1.6, y: l.y, z: l.z - v.z / len * 1.6 }, { checkForBlocks: true, facingLocation: l }));
    burst(c.s.dimension, mid(c.s), c.c);
  },
  blink: (c, r) => { if (boss(c.t)) return; const l = c.t.location; attempt(() => c.t.tryTeleport({ x: l.x + (Math.random() - 0.5) * r * 2, y: l.y + 1, z: l.z + (Math.random() - 0.5) * r * 2 }, { checkForBlocks: true })); },
  beam: (c, n) => { line(c.s.dimension, mid(c.s), mid(c.t), c.c); damage(c, c.t, n * c.p); },
  ray: (c, times, n) => { for (let i = 0; i < times; i++) later(1 + i * 11, () => { if (ok(c.s) && alive(c.t)) { line(c.s.dimension, mid(c.s), mid(c.t), c.c); damage({ ...c, delay: 0 }, c.t, n * (1 + i * 0.4) * c.p); } }); },
  volley: (c, times, n) => { for (let i = 0; i < times; i++) later(1 + i * 11, () => { if (ok(c.s) && alive(c.t)) { line(c.s.dimension, mid(c.s), mid(c.t), c.c); burst(c.t.dimension, mid(c.t), c.c); damage({ ...c, delay: 0 }, c.t, n * c.p); } }); },
  flurry: (c, times, n) => { for (let i = 0; i < times; i++) later((c.delay ?? 0) + 1 + i * 11, () => { if (alive(c.t)) { burst(c.t.dimension, mid(c.t), c.c); damage({ ...c, delay: 0 }, c.t, n * c.p); } }); },
  pierce: (c, n) => {
    const a = mid(c.s), b = mid(c.t), d = dist(a, b) || 1, L = Math.max(d + 4, 12), u = { x: (b.x - a.x) / d, y: (b.y - a.y) / d, z: (b.z - a.z) / d };
    line(c.s.dimension, a, { x: a.x + u.x * L, y: a.y + u.y * L, z: a.z + u.z * L }, c.c);
    for (const e of enemies(c.s.dimension, a, L, c.t)) {
      const m = mid(e), w = { x: m.x - a.x, y: m.y - a.y, z: m.z - a.z }, k = w.x * u.x + w.y * u.y + w.z * u.z;
      if (k > 0 && Math.hypot(w.x - u.x * k, w.y - u.y * k, w.z - u.z * k) < 1.6) damage(c, e, n * c.p);
    }
  },
  fangs: (c, n) => {
    const a = c.s.location, ty = c.t.location.y, u = flat(a, c.t.location), dim = c.s.dimension, hit = new Set();
    for (let i = 1; i <= 13; i++) later(i * 2, () => {
      const q = { x: a.x + u.x * i * 1.1, y: ty, z: a.z + u.z * i * 1.1 };
      burst(dim, q, c.c);
      for (const e of enemies(dim, q, 1.8, c.t)) if (!hit.has(e.id)) { hit.add(e.id); damage({ ...c, delay: 0 }, e, n * c.p); knock(e, u, 0, 0.45); }
    });
  },
  aoe: (c, r, n, sub = []) => {
    const at = { ...c.t.location }, dim = c.t.dimension;
    ring(dim, at, r * 0.7, c.c);
    for (const e of enemies(dim, at, r, c.t).slice(0, 12)) { if (n) damage(c, e, n * c.p); run({ ...c, t: e, from: at, main: false }, sub); }
  },
  self: (c, sub) => { if (ok(c.s)) run({ ...c, t: c.s, center: true }, sub); },
  near: (c, r, sub) => { const e = enemies(c.s.dimension, c.s.location, r)[0]; if (e) run({ ...c, t: e }, sub); },
  chain: (c, times, n) => {
    let prev = mid(c.s), cur = c.t; const seen = new Set();
    for (let i = 0; i < times && cur; i++) {
      line(cur.dimension, prev, mid(cur), c.c); damage(c, cur, n * c.p * (1 - i * 0.1)); seen.add(cur.id); prev = mid(cur);
      cur = enemies(cur.dimension, cur.location, 7).find((e) => !seen.has(e.id));
    }
  },
  bolt: (c, n) => { const l = mid(c.t); line(c.t.dimension, { x: l.x, y: l.y + 12, z: l.z }, l, c.c); burst(c.t.dimension, l, c.c); damage(c, c.t, n * c.p); },
  boom: (c, r, n) => explode({ ...c, t: c.s }, r, n),
  boomt: (c, r, n) => explode(c, r, n),
  zone: (c, r, secs, n, extra) => zones.push({ c: { ...c, delay: 0 }, dim: c.t.dimension, at: { ...c.t.location }, r, left: secs, n: n * c.p, extra, next: now() }),
  web: (c, secs) => {
    const b = attempt(() => c.t.dimension.getBlock(c.t.location));
    if (b?.isAir) { attempt(() => { b.setType("minecraft:web"); webs.push({ d: c.t.dimension.id, x: b.x, y: b.y, z: b.z, until: now() + secs * 20 }); saveWebs(); }); }
    burst(c.t.dimension, mid(c.t), c.c);
  },
  steal: (c, n) => { damage(c, c.t, n * c.p); heal(c.s, n * c.p); line(c.t.dimension, mid(c.t), mid(c.s), c.c); },
  heal: (c, n) => { if (ok(c.o)) { heal(c.o, n * Math.min(c.p, 3)); spark(c.o.dimension, mid(c.o), c.c); } },
  mend: (c, n) => { const a = alliesOf(c.o).filter(alive).sort((x, y) => hpOf(x).currentValue / hpOf(x).effectiveMax - hpOf(y).currentValue / hpOf(y).effectiveMax)[0]; if (a) { heal(a, n * c.p); burst(a.dimension, mid(a), c.c); } },
  mark: (c, secs, mult) => { marks.set(c.t.id, { until: now() + secs * 20, mult }); burst(c.t.dimension, { ...c.t.location, y: c.t.location.y + 2 }, c.c); },
  exec: (c, frac) => { const h = hpOf(c.t); if (h && !boss(c.t) && h.currentValue / h.effectiveMax <= frac) { burst(c.t.dimension, mid(c.t), "ff0030"); damage({ ...c, delay: 11 }, c.t, h.effectiveMax * 3); } },
  fresh: (c, n, bonus) => { const h = hpOf(c.t); damage(c, c.t, n * c.p * (h && h.currentValue > h.effectiveMax * 0.8 ? 2 : 1) + bonus); },
  pack: (c, per) => damage(c, c.t, Math.min(8, alliesOf(c.o).length) * per * c.p),
  fear: (c, secs) => { eff(c.t, "weakness", secs, 2); FX.knock(c, 2, 0.3); },
  taunt: (c, r) => { for (const e of enemies(c.s.dimension, c.s.location, r).slice(0, 8)) damage(c, e, 0.5); ring(c.s.dimension, c.s.location, 2, c.c, 10); },
  loot: (c, item, chance) => { if (ok(c.o) && Math.random() < chance) attempt(() => c.o.dimension.spawnItem(new ItemStack(item, 1), c.o.location)); },
  gold: (c, n) => { if (ok(c.o)) addGold(c.o, n); },
  mana: (c, n) => { if (ok(c.o)) addMana(c.o, n * Math.min(c.p, 3)); },
  xp: (c, n) => { if (ok(c.o)) getP(c.o).pendingXp += n; if (c.rec) c.rec.x += n * 3; },
  cleanse: (c) => { if (ok(c.o)) for (const b of BAD) attempt(() => c.o.removeEffect(b)); },
  low: (c, frac, sub) => { const h = ok(c.o) && hpOf(c.o); if (h && h.currentValue / h.effectiveMax < frac) run(c, sub); },
  reveal: (c, r) => { for (const e of enemies(c.s.dimension, c.s.location, r).slice(0, 12)) for (let i = 0; i < 4; i++) spark(e.dimension, { x: e.location.x, y: e.location.y + 2 + i, z: e.location.z }, c.c); },
  random: (c, ...opts) => run(c, opts[Math.floor(Math.random() * opts.length)]),
};
function explode(c, r, n) {
  const at = mid(c.t), dim = c.t.dimension;
  attempt(() => dim.spawnParticle("minecraft:huge_explosion_emitter", at)); sound(dim, "random.explode", at, 0.8);
  for (const e of enemies(dim, at, r, c.center ? undefined : c.t).slice(0, 14)) { damage(c, e, n * c.p * (1 - 0.5 * clamp(dist(at, mid(e)) / r, 0, 1))); knock(e, flat(at, e.location), 0.8, 0.4); }
}

export function run(ctx, list) {
  for (const [name, ...args] of list) {
    if (!ok(ctx.t) && name !== "gold") return;
    try { FX[name](ctx, ...args); } catch (e) { if (ok(ctx.t) && ok(ctx.s)) console.warn(`[Umbral] efecto ${name}: ${e}\n${e?.stack}`); }
  }
}
export const FX_NAMES = Object.keys(FX);

const saveWebs = () => attempt(() => world.setDynamicProperty("umbral:webs", JSON.stringify(webs.slice(-60))));
export function initFx() {
  const old = attempt(() => JSON.parse(world.getDynamicProperty("umbral:webs") ?? "[]"), []);
  for (const w of old) webs.push({ ...w, until: 0 });
  system.runInterval(() => {
    const t = now();
    for (let i = dots.length - 1; i >= 0; i--) {
      const d = dots[i]; if (d.next > t) continue;
      if (!alive(d.t) || d.left <= 0) { dots.splice(i, 1); continue; }
      d.left--; d.next = t + 20; spark(d.t.dimension, mid(d.t), d.c.c); damage(d.c, d.t, d.n);
    }
    for (let i = zones.length - 1; i >= 0; i--) {
      const z = zones[i]; if (z.next > t) continue;
      if (z.left <= 0) { zones.splice(i, 1); continue; }
      z.left--; z.next = t + 20; ring(z.dim, z.at, z.r, z.c.c, 14); ring(z.dim, z.at, z.r * 0.5, z.c.c, 7);
      for (const e of enemies(z.dim, z.at, z.r).slice(0, 12)) { damage(z.c, e, z.n); if (z.extra === "fire") attempt(() => e.setOnFire(3, true)); else if (z.extra) eff(e, z.extra, 3, 0); }
    }
    let ch = false;
    for (let i = webs.length - 1; i >= 0; i--) {
      const w = webs[i]; if (w.until > t) continue;
      // Si el trozo de mundo no está cargado se reintenta más tarde.
      const done = attempt(() => { const b = world.getDimension(w.d).getBlock(w); if (!b) return false; if (b.typeId === "minecraft:web") b.setType("minecraft:air"); return true; }, false);
      if (done) { webs.splice(i, 1); ch = true; } else w.until = t + 100;
    }
    if (ch) saveWebs();
    if (t % 600 < 5) for (const [k, m] of marks) if (m.until < t) marks.delete(k);
  }, 5);
}
