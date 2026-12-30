// Genera BP/ y RP/ a partir del catálogo (BP/scripts/mobs.js) y de los modelos (models.mjs).
// Uso: node tools/build.mjs   → también crea dist/MonarcaUmbral.mcaddon
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
import { MOBS, RANKS } from "../BP/scripts/mobs.js"; import { ORDER, CODE, GLYPHS, FRAMES, sheet, glyphPixel, frame } from "./art.mjs"; import * as AT from "../visor/ataques.js"; import * as SO from "./sombras/efectos.mjs"; import * as RG from "./sombras/rangos.mjs";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), VER = [0, 8, 0], ENGINE = [1, 21, 90];
const J = (p, o) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, typeof o === "string" ? o : JSON.stringify(o, null, 1) + "\n"); };
for (const d of ["RP", "BP/entities", "BP/items", "BP/recipes", "BP/texts"]) fs.rmSync(path.join(ROOT, d), { recursive: true, force: true });

// ───────── PNG ─────────
const crcT = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = (b) => { let c = ~0; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
function png(p, w, h, px) {
  const raw = Buffer.alloc(h * (w * 4 + 1)); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = px(x, y) ?? [0, 0, 0, 0]; raw.set([c[0], c[1], c[2], c[3] ?? 255].map((v) => Math.max(0, Math.min(255, Math.round(v)))), y * (w * 4 + 1) + 1 + x * 4); }
  const ch = (t, d) => { const o = Buffer.alloc(12 + d.length); o.writeUInt32BE(d.length); o.write(t, 4); d.copy(o, 8); o.writeUInt32BE(crc(o.subarray(4, 8 + d.length)), 8 + d.length); return o; };
  const hd = Buffer.alloc(13); hd.writeUInt32BE(w); hd.writeUInt32BE(h, 4); hd[8] = 8; hd[9] = 6;
  const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), ch("IHDR", hd), ch("IDAT", zlib.deflateSync(raw, { level: 9 })), ch("IEND", Buffer.alloc(0))]));
}
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const noise = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };

// ───────── Manifiestos ─────────
const U = { bp: "336dc84e-9ba2-4e0f-9a8a-de5ac31cfca4", bd: "e0c1bb5f-6cdb-4e5e-896c-36fe530af23d", bs: "9939c638-8560-4f58-b990-47b5a8bd714c", rp: "46707bb2-3e6c-456e-bfc4-bef58145073a", rr: "79edba60-0715-4545-8ca8-a978619a64bd" };
const meta = { authors: ["Monarca Umbral"] };
J("BP/manifest.json", { format_version: 2, header: { name: "Monarca Umbral v0.8 [Comportamiento]", description: "Sube de nivel, despierta y haz surgir un ejército de sombras.", uuid: U.bp, version: VER, min_engine_version: ENGINE }, modules: [{ type: "data", uuid: U.bd, version: VER }, { type: "script", language: "javascript", uuid: U.bs, entry: "scripts/main.js", version: VER }], dependencies: [{ uuid: U.rp, version: VER }, { module_name: "@minecraft/server", version: "2.0.0" }, { module_name: "@minecraft/server-ui", version: "2.0.0" }], metadata: meta });
J("RP/manifest.json", { format_version: 2, header: { name: "Monarca Umbral v0.8 [Recursos]", description: "Modelos, iconos y partículas originales.", uuid: U.rp, version: VER, min_engine_version: ENGINE }, modules: [{ type: "resources", uuid: U.rr, version: VER }], metadata: meta });

// ───────── Entidades ─────────
const other = (v, op) => ({ test: "is_family", subject: "other", operator: op, value: v });
const foe = { all_of: [{ any_of: [other("monster", "=="), other("slime", "==")] }, ...["umbral_sombra", "player", "enderman", "zombie_pigman", "creaking"].map((f) => other(f, "!="))] };
const enemyTarget = { "minecraft:behavior.nearest_attackable_target": { priority: 4, must_see: true, must_see_forget_duration: 6, within_radius: 18, reselect_targets: true, entity_types: [{ filters: foe, max_dist: 18 }] } };
const follow = (fly) => ({ "minecraft:behavior.follow_owner": { priority: 6, speed_multiplier: fly ? 1.4 : 1.35, start_distance: 7, stop_distance: 3, can_teleport: true } });
function server(id, m) {
  const fly = m.m === "f", nav = { can_path_over_water: true, avoid_damage_blocks: true, can_pass_doors: true };
  const move = fly ? { "minecraft:can_fly": {}, "minecraft:flying_speed": { value: +(m.sp * 0.55).toFixed(3) }, "minecraft:movement.hover": {}, "minecraft:navigation.hover": { can_path_over_water: true, can_path_from_air: true, can_pass_doors: true, avoid_damage_blocks: true, can_sink: false }, "minecraft:physics": { has_gravity: false } }
    : { "minecraft:movement.basic": {}, [m.m === "c" ? "minecraft:navigation.climb" : "minecraft:navigation.walk"]: m.m === "c" ? { can_path_over_water: true } : { ...nav, can_swim: true, can_walk: true }, ...(m.m === "c" ? { "minecraft:can_climb": {} } : {}), "minecraft:physics": {}, "minecraft:behavior.float": { priority: 0 } };
  const rg = Object.fromEntries(RANKS.map((r, i) => { const hp = Math.round(m.hp * r.hp); return [`umbral:rango_${i}`, { "minecraft:health": { value: hp, max: hp }, "minecraft:scale": { value: +(1 + i * 0.04).toFixed(2) } }]; }));
  const modes = { agresivo: { ...enemyTarget, ...follow(fly) }, defensivo: follow(fly), quieto: enemyTarget };
  const swap = (pre, all, k) => ({ remove: { component_groups: all.filter((x) => x !== k).map((x) => pre + x) }, add: { component_groups: [pre + k] } }), ri = RANKS.map((_, i) => String(i)), mk = Object.keys(modes);
  J(`BP/entities/${id}.json`, { format_version: "1.21.90", "minecraft:entity": { description: { identifier: `umbral:s_${id}`, is_spawnable: false, is_summonable: true, properties: { "umbral:pose": { type: "int", range: [0, 3], default: 1, client_sync: true }, "umbral:aura": { type: "int", range: [0, 2], default: 0, client_sync: true }, "umbral:rango": { type: "int", range: [0, 6], default: 0, client_sync: true } } },
    component_groups: { ...rg, ...Object.fromEntries(mk.map((k) => [`umbral:modo_${k}`, modes[k]])) },
    components: {
      "minecraft:type_family": { family: ["umbral_sombra", "mob"] }, "minecraft:collision_box": { width: Math.min(m.w, 1.4), height: Math.min(m.h, 2.9) }, "minecraft:health": { value: m.hp, max: m.hp },
      "minecraft:attack": { damage: m.dm }, "minecraft:movement": { value: m.sp }, "minecraft:jump.static": {}, "minecraft:follow_range": { value: 40, max: 40 }, "minecraft:persistent": {}, "minecraft:fire_immune": {}, "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: true },
      "minecraft:breathable": { total_supply: 15, suffocate_time: 0, breathes_air: true, breathes_water: true, breathes_lava: true, breathes_solids: true },
      "minecraft:tameable": { probability: 0 }, "minecraft:is_tamed": {}, "minecraft:nameable": { always_show: true, allow_name_tag_renaming: false }, "minecraft:loot": { table: "loot_tables/empty.json" }, "minecraft:experience_reward": { on_death: 0 },
      "minecraft:damage_sensor": { triggers: [{ on_damage: { filters: { any_of: [other("umbral_sombra", "=="), other("player", "==")] } }, deals_damage: "no" }, ...["fall", "suffocation", "drowning", "fly_into_wall", "contact"].map((cause) => ({ cause, deals_damage: "no" }))] },
      ...move,
      "minecraft:behavior.owner_hurt_by_target": { priority: 1, entity_types: [{ filters: { all_of: [other("umbral_sombra", "!="), other("player", "!=")] } }] }, "minecraft:behavior.owner_hurt_target": { priority: 2, entity_types: [{ filters: other("umbral_sombra", "!=") }] },
      "minecraft:behavior.hurt_by_target": { priority: 3, entity_types: [{ filters: { all_of: [other("umbral_sombra", "!="), other("player", "!=")] } }] },
      "minecraft:behavior.melee_attack": { priority: 5, speed_multiplier: 1.3, track_target: true, reach_multiplier: Math.max(1.4, 2 - m.w * 0.3) },
      "minecraft:behavior.random_stroll": { priority: 8, speed_multiplier: 0.8, xz_dist: 5, y_dist: 3 }, "minecraft:behavior.look_at_player": { priority: 9, look_distance: 8, probability: 0.02 }, "minecraft:behavior.random_look_around": { priority: 10 },
    },
    events: { ...Object.fromEntries(ri.map((i) => [`umbral:rango_${i}`, swap("umbral:rango_", ri, i)])), ...Object.fromEntries(mk.map((k) => [`umbral:modo_${k}`, swap("umbral:modo_", mk, k)])) } } });
}
J("BP/loot_tables/empty.json", { pools: [] });

const R2 = (a) => a.map((v) => +v.toFixed(3)), arte = (n) => JSON.parse(fs.readFileSync(path.join(ROOT, "arte", n), "utf8")), FORMAS = arte("modelos.json"), ANIM = arte("anim.json");
const copiar = (a, p) => { const f = path.join(ROOT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.copyFileSync(path.join(ROOT, "arte", a), f); };
// Pose de la sombra: 0 normal · 1 surgir · 2 reverencia · 3 hundirse. La elige el script con la propiedad umbral:pose.
const POSES = ["normal", "surgir", "reverencia", "hundir"], vaA = (yo) => POSES.map((n, i) => ({ [n]: `query.property('umbral:pose') == ${i}` })).filter((_, i) => i !== yo);
J("RP/animation_controllers/umbral.controller.json", { format_version: "1.10.0", animation_controllers: { "controller.animation.umbral.pose": { initial_state: "surgir", states: Object.fromEntries(POSES.map((n, i) => [n, { ...(i ? { animations: [n] } : {}), transitions: vaA(i), ...(i === 2 ? { blend_transition: 0.35 } : i === 0 ? { blend_transition: 0.1 } : {}) }])) } } });
function client(id) {
  const F = FORMAS[id], ancho = 8;
  const bones = F.bones.map((b) => ({ name: b.name, ...(b.parent ? { parent: b.parent } : {}), pivot: R2(b.pivot), ...(b.rot.some(Boolean) ? { rotation: R2(b.rot) } : {}), cubes: b.cubes.map((c) => ({ origin: R2(c.origin), size: R2(c.size), ...(c.inflate ? { inflate: c.inflate } : {}), ...(c.rotation ? { pivot: R2(c.pivot), rotation: R2(c.rotation) } : {}), uv: c.uv })) }));
  F.ojos.slice(0, 6).forEach(([h, p], i) => { const b = bones.find((x) => x.name === h); (b.locators ??= {})[`ojo${i}`] = R2(p); });
  J(`RP/models/entity/${id}.adorno.geo.json`, JSON.stringify({ format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: `geometry.umbral.${id}_adorno`, texture_width: 256, texture_height: 256, visible_bounds_width: ancho + 2, visible_bounds_height: 9, visible_bounds_offset: [0, 2, 0] }, bones: RG.adornos(F) }] }));
  J(`RP/models/entity/${id}.geo.json`, { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: `geometry.umbral.${id}`, texture_width: F.tw, texture_height: F.th, visible_bounds_width: ancho, visible_bounds_height: 7, visible_bounds_offset: [0, 1.5, 0] }, bones }] });
  // Velo: el interior translúcido, con humo que sube (material de viento del juego). Se ve por los huecos de la textura.
  let sem = 7; const az = () => (sem = (sem * 16807) % 2147483647) % 32, velo = F.bones.map((b, i) => ({ name: b.name, ...(b.parent ? { parent: b.parent } : {}), pivot: R2(b.pivot), ...(b.rot.some(Boolean) ? { rotation: R2(b.rot) } : {}), cubes: b.cubes.filter((c) => [...c.size].sort((x, y) => y - x)[1] >= 1 && Math.min(...c.size) > 0.2 && !c.luz).map((c) => { const [w, h, d] = c.size, u = (a, z) => ({ uv: [az(), az()], uv_size: [Math.max(1, a), Math.max(1, z)] }); return { origin: R2(c.origin), size: R2(c.size), inflate: +((c.inflate || 0) - 0.06).toFixed(3), ...(c.rotation ? { pivot: R2(c.pivot), rotation: R2(c.rotation) } : {}), uv: { north: u(w, h), south: u(w, h), east: u(d, h), west: u(d, h), up: u(w, d), down: u(w, d) } }; }) }));
  J(`RP/models/entity/${id}.velo.geo.json`, JSON.stringify({ format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: `geometry.umbral.${id}_velo`, texture_width: 32, texture_height: 32, visible_bounds_width: ancho, visible_bounds_height: 7, visible_bounds_offset: [0, 1.5, 0] }, bones: velo }] }));
  // Caja de la que salen las partículas, en bloques.
  const sc = SO.ESCALA[id] ?? 1, lim = [0, 1, 2].map((k) => { const v = F.bones.flatMap((b) => b.cubes.filter((c) => !/wing|spin|pua|tail|tentac/.test(b.name)).flatMap((c) => { const g = c.rotation && Math.abs(c.rotation[0]) > 45 && k; if (!g) return [c.origin[k], c.origin[k] + c.size[k]]; const o = k === 1 ? 2 : 1, p = c.pivot; return [p[k] + (c.origin[o] - p[o]), p[k] + (c.origin[o] + c.size[o] - p[o])]; })); return [Math.min(...v), Math.max(...v)].map((x) => x / 16 * sc); });
  const [bx, by, bz] = lim.map(([a, z]) => +Math.min(1.6, (z - a) / 2).toFixed(2)), cy = +((lim[1][0] + lim[1][1]) / 2).toFixed(2), vol = +Math.min(2, Math.max(0.45, Math.sqrt(bx * by) * 1.7)).toFixed(2), pie = +Math.max(0.05, lim[1][0]).toFixed(2);
  // Color según el rango y fuerza (1 a 1.9). Los emisores lo leen al arrancar; el script los reinicia al ascender.
  const RK = "query.property('umbral:rango')", porRango = (k) => RG.COLOR.map((c) => +(hex(c)[k] / 255).toFixed(3)).reduceRight((r, v, n) => (r === "" ? String(v) : `(${RK} == ${n} ? ${v} : ${r})`), "");
  const pre = (k) => `variable.bx = ${bx}; variable.by = ${by}; variable.bz = ${bz}; variable.cy = ${cy}; variable.pie = ${pie}; variable.vol = ${+(vol * k).toFixed(2)}; variable.tam = ${+Math.min(1.7, Math.max(0.45, vol)).toFixed(2)}; variable.rk = ${RK}; variable.cr = ${porRango(0)}; variable.cg = ${porRango(1)}; variable.cb = ${porRango(2)};`;
  const ojos = F.ojos.slice(0, 6).map(([, , w], n) => ({ effect: "ojo", locator: `ojo${n}`, pre_effect_script: pre(1).replace(/variable\.tam = [\d.]+/, `variable.tam = ${+Math.min(1.6, Math.max(0.3, w / 2 * sc)).toFixed(2)}`) }));
  const estado = (k, l) => ({ particle_effects: [...l.map((effect) => ({ effect, pre_effect_script: pre(k) })), ...ojos] }), aura = (n) => `query.property('umbral:aura') == ${n}`;
  J(`RP/animation_controllers/aura/${id}.json`, JSON.stringify({ format_version: "1.10.0", animation_controllers: { [`controller.animation.umbral.aura.${id}`]: { initial_state: "apagada", states: {
    apagada: { transitions: [{ completa: aura(2) }, { ligera: aura(1) }] }, ligera: { ...estado(0.5, ["humo", "jirones"]), transitions: [{ completa: aura(2) }, { apagada: aura(0) }] }, completa: { ...estado(1, ["humo", "denso", "lenguas", "jirones", "niebla", "luz", "haces", "suelo"]), transitions: [{ ligera: aura(1) }, { apagada: aura(0) }] } } } } }));
  copiar(`tex/${id}.png`, `RP/textures/entity/umbral/${id}.png`); copiar(`retratos/${id}.png`, `RP/textures/umbral/retratos/${id}.png`);
  const a = (n) => `animation.umbral.${n}.${id}`;
  J(`RP/entity/${id}.entity.json`, { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: `umbral:s_${id}`, materials: { default: "entity_emissive_alpha", velo: "breeze_wind" }, textures: { default: `textures/entity/umbral/${id}`, ...Object.fromEntries(RG.COLOR.flatMap((_, n) => [[`velo${n}`, `textures/entity/umbral/velo_${n}`], [`rango${n}`, `textures/entity/umbral/rango_${n}`]])) }, geometry: { default: `geometry.umbral.${id}`, velo: `geometry.umbral.${id}_velo`, adorno: `geometry.umbral.${id}_adorno` },
    particle_effects: Object.fromEntries(["humo", "denso", "lenguas", "jirones", "niebla", "luz", "haces", "suelo", "ojo"].map((n) => [n, `umbral:aura_${n}`])),
    animations: { base: a("base"), ataque: a("ataque"), surgir: a("surgir"), hundir: a("hundir"), reverencia: a("reverencia"), pose: "controller.animation.umbral.pose", aura: `controller.animation.umbral.aura.${id}`, adornos: "animation.umbral.adornos" },
    scripts: { scale: String(SO.ESCALA[id] ?? 1), animate: ["base", { ataque: "variable.attack_time > 0.0" }, "pose", "aura", { adornos: "query.property('umbral:rango') > 0" }] }, render_controllers: ["controller.render.umbral", { "controller.render.umbral_adorno": "query.property('umbral:rango') > 0" }, "controller.render.umbral_velo"] } } });
}
for (const [id, m] of Object.entries(MOBS)) { if (!FORMAS[id]) throw new Error("falta forma " + id); server(id, m); client(id); }

J("RP/animations/umbral.animation.json", JSON.stringify({ format_version: "1.8.0", animations: ANIM }));
J("RP/render_controllers/umbral.render.json", { format_version: "1.8.0", render_controllers: { "controller.render.umbral": { geometry: "Geometry.default", materials: [{ "*": "Material.default" }], textures: ["Texture.default"] }, "controller.render.umbral_velo": { arrays: { textures: { "Array.velo": RG.COLOR.map((_, n) => `Texture.velo${n}`) } }, geometry: "Geometry.velo", materials: [{ "*": "Material.velo" }], textures: ["Array.velo[query.property('umbral:rango')]"], uv_anim: { offset: ["math.sin(query.life_time * 40.0) * 0.05", "math.mod(query.life_time * 0.22, 1.0)"], scale: [1.0, 1.0] } },
  // Contorno del color del rango y adornos que se suman al ascender.
  "controller.render.umbral_adorno": { arrays: { textures: { "Array.rango": RG.COLOR.map((_, n) => `Texture.rango${n}`) } }, geometry: "Geometry.adorno", materials: [{ "*": "Material.default" }], textures: ["Array.rango[query.property('umbral:rango')]"], part_visibility: [{ "*": true }, ...Object.entries(RG.VISIBLE).map(([n, [a, b]]) => ({ [n]: `query.property('umbral:rango') >= ${a}${b < 6 ? ` && query.property('umbral:rango') <= ${b}` : ""}` }))] } } });
{
  const L = "query.life_time", ala = (l, s) => Object.fromEntries([0, 1, 2, 3].map((k) => [`ala_${l}${k}`, { rotation: [0, `${s} * math.sin(${L} * 110 + ${k * 35}) * ${7 + k * 2}.0`, `${s} * math.sin(${L} * 110 + ${k * 35}) * ${5 + k}.0`] }]));
  J("RP/animations/umbral_adornos.animation.json", { format_version: "1.8.0", animations: { "animation.umbral.adornos": { loop: true, bones: { corona: { rotation: [0, `${L} * 70`, 0], position: [0, `math.sin(${L} * 130) * 0.6`, 0] }, eclipse: { rotation: [0, 0, `${L} * 24`], scale: `1.0 + math.sin(${L} * 90) * 0.04` }, orbita: { rotation: [0, `${L} * -85`, 0], position: [0, `math.sin(${L} * 100) * 1.2`, 0] }, ...ala("l", 1), ...ala("r", -1) } } } });
  for (let n = 0; n < 7; n++) { copiar(`velo_${n}.png`, `RP/textures/entity/umbral/velo_${n}.png`); copiar(`rango_${n}.png`, `RP/textures/entity/umbral/rango_${n}.png`); }
  copiar("sombra_part.png", "RP/textures/umbral/sombra.png"); copiar("luz.png", "RP/textures/umbral/luz.png");
}

// ───────── Partículas ─────────
const part = (id, comps, mat = "particles_blend") => J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: mat, texture: "textures/umbral/particulas" } }, components: comps } });
const uv = (i) => ({ texture_width: 32, texture_height: 16, uv: [i * 16, 0], uv_size: [16, 16] }), once = { "minecraft:emitter_lifetime_once": { active_time: 0.1 } }, fade = (rgb) => ({ "minecraft:particle_appearance_tinting": { color: [...rgb, "1.0 - variable.particle_age / variable.particle_lifetime"] } }), V = ["variable.color.r", "variable.color.g", "variable.color.b"];
part("chispa", { ...once, "minecraft:emitter_rate_instant": { num_particles: 1 }, "minecraft:emitter_shape_point": { direction: [0, 1, 0] }, "minecraft:particle_initial_speed": 0.3, "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.4, 0.8)" }, "minecraft:particle_motion_dynamic": {}, "minecraft:particle_appearance_billboard": { size: ["0.13 * (1 - variable.particle_age / variable.particle_lifetime)", "0.13 * (1 - variable.particle_age / variable.particle_lifetime)"], facing_camera_mode: "lookat_xyz", uv: uv(0) }, ...fade(V) });
part("estallido", { ...once, "minecraft:emitter_rate_instant": { num_particles: 12 }, "minecraft:emitter_shape_sphere": { radius: 0.3, direction: "outwards" }, "minecraft:particle_initial_speed": "math.random(1.5, 3.5)", "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.3, 0.7)" }, "minecraft:particle_motion_dynamic": { linear_drag_coefficient: 3 }, "minecraft:particle_appearance_billboard": { size: ["0.14 * (1 - variable.particle_age / variable.particle_lifetime)", "0.14 * (1 - variable.particle_age / variable.particle_lifetime)"], facing_camera_mode: "lookat_xyz", uv: uv(0) }, ...fade(V) });
part("bruma", { ...once, "minecraft:emitter_rate_instant": { num_particles: 4 }, "minecraft:emitter_shape_disc": { radius: 0.5, direction: [0, 1, 0] }, "minecraft:particle_initial_speed": "math.random(0.3, 0.9)", "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.8, 1.5)" }, "minecraft:particle_motion_dynamic": {}, "minecraft:particle_appearance_billboard": { size: ["0.12 + variable.particle_age * 0.12", "0.12 + variable.particle_age * 0.12"], facing_camera_mode: "lookat_xyz", uv: uv(1) }, ...fade([0.02, 0.03, 0.06]) });
png("RP/textures/umbral/particulas.png", 32, 16, (x, y) => { const dx = (x % 16) - 7.5, dy = y - 7.5; if (x < 16) { const d = Math.abs(dx) * Math.abs(dy) * 0.5 + Math.hypot(dx, dy) * 0.6; return [255, 255, 255, 255 - d * 52]; } return [255, 255, 255, (1 - Math.hypot(dx, dy) / 7.5) * 230 * (0.6 + 0.4 * noise(x >> 1, y >> 1, 5))]; });

// ───────── Ataques con modelo ─────────
{
  const cara = (m, a, b) => ({ uv: [AT.MAT[m][0] + 1, AT.MAT[m][1] + 1], uv_size: [Math.max(1, Math.min(14, a)), Math.max(1, Math.min(14, b))].map((v) => +v.toFixed(2)) });
  const geo = (id, B, ancho) => J(`RP/models/entity/${id}.geo.json`, { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: `geometry.umbral.${id}`, texture_width: 64, texture_height: 64, visible_bounds_width: ancho, visible_bounds_height: ancho, visible_bounds_offset: [0, 0.5, 0] },
    bones: B.map((b) => ({ name: b.name, ...(b.parent ? { parent: b.parent } : {}), pivot: R2(b.pivot), cubes: b.cubes.map((c) => { const [w, h, d] = c.s; return { origin: R2(c.o), size: R2(c.s), ...(c.r ? { pivot: R2(c.p), rotation: R2(c.r) } : {}), uv: { north: cara(c.m, w, h), south: cara(c.m, w, h), east: cara(c.m, d, h), west: cara(c.m, d, h), up: cara(c.m, w, d), down: cara(c.m, w, d) } }; }) })) }] });
  png("RP/textures/entity/umbral/ataque_fuego.png", 64, 64, (x, y) => { const p = AT.pixel(x, y); return p && [...p.c, p.luz ? 12 : 255]; });
  png("RP/textures/umbral/fuego.png", 64, 16, (x, y) => [255, 255, 255, AT.pixelPart(x, y) * 255]);
  const L = "query.life_time", eje = (r, v) => [r ? `${L} * ${r}` : "", v?.[0] ? `math.sin(${L} * ${v[1]} + ${((v[2] % 360) + 360) % 360}) * ${v[0]}` : ""].filter(Boolean).join(" + ") || 0;
  const vuelo = Object.fromEntries(Object.entries(AT.VUELO).map(([k, m]) => [k, { rotation: [0, 1, 2].map((i) => eje(m.giro?.[i], m.vaiven?.[i])), ...(m.pulso ? { scale: `1.0 + math.sin(${L} * ${m.pulso[1]}) * ${m.pulso[0]}` } : {}) }]));
  vuelo.raiz = { rotation: ["query.property('umbral:inclinacion')", 0, 0] };
  const cuadros = (l) => Object.fromEntries(l.map(([t, v]) => [t.toFixed(2), v]));
  J("RP/animations/umbral_ataques.animation.json", { format_version: "1.8.0", animations: { "animation.umbral.bola_vuelo": { loop: true, bones: vuelo },
    "animation.umbral.bola_impacto": { loop: "hold_on_last_frame", animation_length: AT.DURA, bones: Object.fromEntries(Object.entries(AT.ESTALLA).map(([k, m]) => [k, Object.fromEntries(Object.entries(m).map(([c, l]) => [c, cuadros(l)]))])) } } });
  for (const [id, B, anim, ancho, vida, prop] of [["bola_fuego", AT.BOLA, "bola_vuelo", 4, 5, true], ["bola_impacto", AT.IMPACTO, "bola_impacto", 12, 2, false]]) {
    geo(id, B, ancho);
    J(`RP/entity/${id}.entity.json`, { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: `umbral:${id}`, materials: { default: "entity_emissive_alpha" }, textures: { default: "textures/entity/umbral/ataque_fuego" }, geometry: { default: `geometry.umbral.${id}` }, animations: { mover: `animation.umbral.${anim}` }, scripts: { scale: String(AT.ESCALA), animate: ["mover"] }, render_controllers: ["controller.render.umbral"] } } });
    // El temporizador la retira aunque el script se detenga.
    J(`BP/entities/${id}.json`, { format_version: "1.21.90", "minecraft:entity": { description: { identifier: `umbral:${id}`, is_spawnable: false, is_summonable: true, ...(prop ? { properties: { "umbral:inclinacion": { type: "float", range: [-90.5, 90.5], default: 0.01, client_sync: true } } } : {}) },
      component_groups: { "umbral:fin": { "minecraft:instant_despawn": {} } },
      components: { "minecraft:type_family": { family: ["umbral_efecto", "inanimate"] }, "minecraft:collision_box": { width: 0.25, height: 0.25 }, "minecraft:health": { value: 1, max: 1 }, "minecraft:physics": { has_gravity: false, has_collision: false }, "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: false }, "minecraft:fire_immune": {}, "minecraft:damage_sensor": { triggers: [{ cause: "all", deals_damage: "no" }] }, "minecraft:timer": { looping: false, time: vida, time_down_event: { event: "umbral:fin" } } },
      events: { "umbral:fin": { add: { component_groups: ["umbral:fin"] } } } } });
  }
  const edad = "variable.particle_age / variable.particle_lifetime", azar = ([a, b]) => `math.random(${a}, ${b})`, a2 = (v) => Math.round(v * 255).toString(16).padStart(2, "0");
  for (const [id, p] of Object.entries({ ...AT.PART, ...SO.PART })) {
    const t = p.crece ? `${p.tam} + ${p.crece} * ${edad}` : `${p.tam} * (1.0 - 0.75 * ${edad})`;
    J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: p.suma ? "particles_add" : "particles_blend", texture: "textures/umbral/fuego" } }, components: {
      ...once, "minecraft:emitter_rate_instant": { num_particles: p.n }, "minecraft:emitter_shape_sphere": { radius: p.radio, direction: "outwards" }, "minecraft:particle_initial_speed": azar(p.v), "minecraft:particle_lifetime_expression": { max_lifetime: azar(p.vida) }, "minecraft:particle_initial_spin": { rotation: p.tile === 1 ? "math.random(-25, 25)" : "math.random(0, 360)" },
      "minecraft:particle_motion_dynamic": { linear_acceleration: [0, p.g, 0], linear_drag_coefficient: p.roce }, ...(p.rebote ? { "minecraft:particle_motion_collision": { collision_drag: 2, coefficient_of_restitution: p.rebote, collision_radius: 0.06 } } : {}),
      "minecraft:particle_appearance_billboard": { size: [t, t], facing_camera_mode: "lookat_xyz", uv: { texture_width: 64, texture_height: 16, uv: [p.tile * 16, 0], uv_size: [16, 16] } },
      "minecraft:particle_appearance_tinting": { color: { interpolant: edad, gradient: Object.fromEntries(p.grad.map(([k, c, a]) => [k.toFixed(2), `#${a2(a)}${c}`.toUpperCase()])) } } } } });
  }
}

// ───────── Aura: partículas pegadas a cada sombra ─────────
{
  // El emisor sigue a la sombra, pero cada partícula se queda donde nació: al caminar deja estela.
  // La luz volumétrica se imita sumando capas luminosas dentro y alrededor del humo.
  const E = "variable.particle_age / variable.particle_lifetime", az = (a, b) => `math.random(${a}, ${b})`, C = ["variable.cr", "variable.cg", "variable.cb"], F = "(1.0 + variable.rk * 0.15)", V = ["variable.bx", "variable.by", "variable.bz"];
  const sale = "math.sin(math.min(1.0, " + E + ") * 180.0)", capas = {
    aura_humo: { rate: `28 * variable.vol * ${F}`, max: 90, off: "variable.cy", box: [V[0], "variable.by * 0.95", V[2]], dir: ["math.random(-0.4, 0.4)", 1, "math.random(-0.4, 0.4)"], v: az(0.1, 0.5), vida: az(0.9, 1.8), tam: [`0.17 + 0.19 * ${E}`], sube: 0.38, roce: 0.8, u: "64", gira: az(0, 360), col: ["#00FFFFFF", "#C8FFFFFF", "#82FFFFFF", "#00FFFFFF"] },
    aura_denso: { rate: `8 * variable.vol * ${F}`, max: 30, off: "variable.cy - variable.by * 0.15", box: [V[0], "variable.by * 0.8", V[2]], dir: ["math.random(-1, 1)", 0.5, "math.random(-1, 1)"], v: az(0.08, 0.3), vida: az(1.6, 2.8), tam: [`(0.34 + 0.34 * ${E}) * variable.tam`], sube: 0.14, roce: 0.8, u: "96", gira: az(0, 360), col: ["#00FFFFFF", "#AAFFFFFF", "#6EFFFFFF", "#00FFFFFF"] },
    aura_lenguas: { rate: `10 * variable.vol * ${F}`, max: 40, off: "variable.cy + variable.by * 0.25", box: ["variable.bx * 1.05", "variable.by * 0.8", "variable.bz * 1.05"], dir: [0, 1, 0], v: az(0.35, 0.9), vida: az(0.5, 1.1), tam: [`0.17 * (1.15 - ${E})`, `0.33 * (1.15 - ${E})`], sube: 0.6, roce: 0.6, u: "32", gira: az(-12, 12), col: ["#00FFFFFF", "#DCFFFFFF", "#A0FFFFFF", "#00FFFFFF"] },
    aura_jirones: { rate: `9 * variable.vol * ${F}`, max: 40, off: "variable.cy", box: ["variable.bx * 1.05", V[1], "variable.bz * 1.05"], dir: ["math.random(-0.7, 0.7)", 1, "math.random(-0.7, 0.7)"], v: az(0.3, 0.9), vida: az(0.6, 1.3), tam: [`(0.03 + variable.particle_random_2 * 0.035) * (1.0 - ${E})`], sube: 0.5, roce: 1, u: "0", gira: "0", tinte: [...C.map((c) => `0.35 + ${c} * 0.65`), "1.0"] },
    aura_niebla: { rate: `9 * variable.vol * ${F}`, max: 40, off: "variable.pie", box: ["variable.bx * 1.3", "0.03", "variable.bz * 1.3"], dir: ["math.random(-1, 1)", 0.05, "math.random(-1, 1)"], v: az(0.2, 0.65), vida: az(1.1, 2.1), tam: [`0.22 + 0.3 * ${E}`], sube: 0, roce: 1.2, u: "96", gira: az(0, 360), col: ["#00FFFFFF", "#A0FFFFFF", "#6EFFFFFF", "#00FFFFFF"] },
    // Resplandor dentro del humo: lo ilumina desde el interior.
    aura_luz: { luz: 1, rate: "5 * variable.vol", max: 16, off: "variable.cy", box: ["variable.bx * 0.7", "variable.by * 0.75", "variable.bz * 0.7"], dir: [0, 1, 0], v: az(0.02, 0.15), vida: az(1.1, 2), tam: [`(0.5 + variable.particle_random_1 * 0.45) * variable.tam`], sube: 0.05, roce: 0, u: "0", gira: "0", tinte: [...C, `${sale} * (0.17 + variable.rk * 0.028)`] },
    // Haces verticales que miran siempre a la cámara.
    aura_haces: { luz: 1, rate: "1.6 + variable.rk * 0.8", max: 14, off: "variable.pie + 0.75 * variable.tam", box: ["variable.bx * 1.35", "0.05", "variable.bz * 1.35"], dir: [0, 1, 0], v: az(0.05, 0.2), vida: az(1.3, 2.6), tam: ["(0.07 + variable.particle_random_1 * 0.12) * variable.tam", "(0.75 + variable.particle_random_2 * 0.5 + variable.rk * 0.07) * variable.tam"], sube: 0, roce: 0, u: "32", gira: "0", cara: "lookat_y", tinte: [...C, `${sale} * (0.3 + variable.rk * 0.04)`] },
    aura_suelo: { luz: 1, rate: "1.2", max: 4, off: "variable.pie + 0.02", box: ["0.02", "0.0", "0.02"], dir: [0, 1, 0], v: "0", vida: "1.9", tam: ["(0.95 + variable.rk * 0.12) * variable.tam"], sube: 0, roce: 0, u: "96", gira: az(0, 360), cara: "emitter_transform_xz", tinte: [...C, `${sale} * (0.3 + variable.rk * 0.04)`] },
    // Destello de los ojos: al moverse deja una estela de luz.
    aura_ojo: { luz: 1, rate: "9 + variable.rk * 2", max: 14, off: "0", box: ["0.01", "0.01", "0.01"], dir: [0, 1, 0], v: "0", vida: "0.45", tam: [`(0.17 + variable.rk * 0.012) * variable.tam * (1.0 - 0.6 * ${E})`], sube: 0, roce: 0, u: "64", gira: "0", tinte: ["0.45 + variable.cr * 0.55", "0.45 + variable.cg * 0.55", "0.45 + variable.cb * 0.55", `(1.0 - ${E}) * 0.34`] } };
  for (const [id, p] of Object.entries(capas)) J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: p.luz ? "particles_add" : "particles_blend", texture: p.luz ? "textures/umbral/luz" : "textures/umbral/sombra" } }, components: {
    "minecraft:emitter_lifetime_looping": { active_time: 1 }, "minecraft:emitter_rate_steady": { spawn_rate: p.rate, max_particles: p.max }, "minecraft:emitter_shape_box": { offset: [0, p.off, 0], half_dimensions: p.box, direction: p.dir }, "minecraft:particle_initial_speed": p.v, "minecraft:particle_lifetime_expression": { max_lifetime: p.vida }, "minecraft:particle_initial_spin": { rotation: p.gira },
    "minecraft:particle_motion_dynamic": { linear_acceleration: [0, p.sube, 0], linear_drag_coefficient: p.roce }, "minecraft:particle_appearance_billboard": { size: [p.tam[0], p.tam[1] ?? p.tam[0]], facing_camera_mode: p.cara ?? "lookat_xyz", uv: { texture_width: 128, texture_height: 32, uv: [p.u, 0], uv_size: [32, 32] } },
    "minecraft:particle_appearance_tinting": { color: p.tinte ?? { interpolant: E, gradient: Object.fromEntries(p.col.map((c, i) => [["0.00", "0.20", "0.65", "1.00"][i], c])) } } } } });
  // Ascenso de rango: columna de luz y onda, del color nuevo.
  const una = (id, n, forma, resto) => J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: "particles_add", texture: "textures/umbral/luz" } }, components: { ...once, "minecraft:emitter_rate_instant": { num_particles: n }, ...forma, "minecraft:particle_motion_dynamic": {}, ...resto } } });
  const VC = ["variable.color.r", "variable.color.g", "variable.color.b"], hoja = (u, tam, cara) => ({ "minecraft:particle_appearance_billboard": { size: tam, facing_camera_mode: cara, uv: { texture_width: 128, texture_height: 32, uv: [u, 0], uv_size: [32, 32] } } });
  una("ascenso_haces", 14, { "minecraft:emitter_shape_box": { offset: [0, 1.6, 0], half_dimensions: [0.7, 0.2, 0.7], direction: [0, 1, 0] } }, { "minecraft:particle_initial_speed": az(0.2, 0.9), "minecraft:particle_lifetime_expression": { max_lifetime: az(0.9, 2) }, ...hoja(32, [az(0.12, 0.34).replace("math.random(0.12, 0.34)", "0.12 + variable.particle_random_1 * 0.22"), "1.8 + variable.particle_random_2 * 1.4"], "lookat_y"), "minecraft:particle_appearance_tinting": { color: [...VC, `${sale} * 0.5`] } });
  una("ascenso_onda", 3, { "minecraft:emitter_shape_box": { offset: [0, 0.06, 0], half_dimensions: [0.02, 0.02, 0.02], direction: [0, 1, 0] } }, { "minecraft:particle_initial_speed": 0, "minecraft:particle_lifetime_expression": { max_lifetime: az(0.7, 1.1) }, ...hoja(96, [`0.3 + 3.4 * ${E}`, `0.3 + 3.4 * ${E}`], "emitter_transform_xz"), "minecraft:particle_appearance_tinting": { color: [...VC, `(1.0 - ${E}) * 0.8`] } });
  una("ascenso_luces", 40, { "minecraft:emitter_shape_sphere": { offset: [0, 0.9, 0], radius: 0.5, direction: "outwards" } }, { "minecraft:particle_initial_speed": az(1.5, 5), "minecraft:particle_lifetime_expression": { max_lifetime: az(0.6, 1.5) }, "minecraft:particle_motion_dynamic": { linear_acceleration: [0, 1.2, 0], linear_drag_coefficient: 2.5 }, ...hoja(64, [`0.16 * (1.0 - ${E})`, `0.16 * (1.0 - ${E})`], "lookat_xyz"), "minecraft:particle_appearance_tinting": { color: [...VC, "1.0"] } });
}

// ───────── Charco de sombra ─────────
// umbral:radio en bloques · umbral:fase 0 eco pequeño, 1 invocación (con vetas), 2 cerrándose
{
  const plano = (name, q, y) => ({ name, parent: "raiz", pivot: [0, 0, 0], cubes: [{ origin: [-16, y, -16], size: [32, 0, 32], uv: { up: { uv: [(q % 2) * 32, (q >> 1) * 32], uv_size: [32, 32] } } }] }), P = (n) => `query.property('umbral:${n}')`, L = "query.life_time";
  J("RP/models/entity/charco.geo.json", { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: "geometry.umbral.charco", texture_width: 64, texture_height: 64, visible_bounds_width: 24, visible_bounds_height: 3, visible_bounds_offset: [0, 0.5, 0] }, bones: [{ name: "raiz", pivot: [0, 0, 0] }, plano("mancha", 0, 0.3), plano("espiral", 1, 0.55), plano("vetas", 3, 0.8), plano("anillo", 2, 1.05)] }] });
  const abre = (v) => `${P("radio")} * math.pow(math.min(1.0, ${L} * ${v}), 0.45)`;
  J("RP/animations/umbral_charco.animation.json", { format_version: "1.8.0", animations: {
    "animation.umbral.charco": { loop: true, bones: { raiz: { scale: [abre(1.7), 1, abre(1.7)] }, mancha: { rotation: [0, `${L} * -14`, 0] }, espiral: { rotation: [0, `${L} * -75`, 0] }, anillo: { rotation: [0, `${L} * 38`, 0], scale: [`1.04 + math.sin(${L} * 170) * 0.05`, 1, `1.04 + math.sin(${L} * 170) * 0.05`] }, vetas: { scale: `${P("fase")} == 1 ? math.min(1.0, ${L} * 1.3) : 0.0` } } },
    "animation.umbral.charco_cierra": { loop: "hold_on_last_frame", animation_length: 0.5, bones: { raiz: { scale: { "0.0": [1, 1, 1], "0.1": [1.06, 1, 1.06], "0.5": [0, 1, 0] } } } } } });
  J("RP/animation_controllers/umbral_charco.controller.json", { format_version: "1.10.0", animation_controllers: { "controller.animation.umbral.charco": { initial_state: "abierto", states: { abierto: { transitions: [{ cierra: `${P("fase")} == 2` }] }, cierra: { animations: ["cierra"] } } } } });
  copiar("charco.png", "RP/textures/entity/umbral/charco.png");
  J("RP/entity/charco.entity.json", { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: "umbral:charco", materials: { default: "entity_emissive_alpha" }, textures: { default: "textures/entity/umbral/charco" }, geometry: { default: "geometry.umbral.charco" }, animations: { mover: "animation.umbral.charco", cierra: "animation.umbral.charco_cierra", ctl: "controller.animation.umbral.charco" }, scripts: { animate: ["mover", "ctl"] }, render_controllers: ["controller.render.umbral"] } } });
  J("BP/entities/charco.json", { format_version: "1.21.90", "minecraft:entity": { description: { identifier: "umbral:charco", is_spawnable: false, is_summonable: true, properties: { "umbral:radio": { type: "float", range: [0.1, 12.5], default: 1.01, client_sync: true }, "umbral:fase": { type: "int", range: [0, 2], default: 0, client_sync: true } } },
    component_groups: { "umbral:fin": { "minecraft:instant_despawn": {} } },
    components: { "minecraft:type_family": { family: ["umbral_efecto", "inanimate"] }, "minecraft:collision_box": { width: 0.2, height: 0.1 }, "minecraft:health": { value: 1, max: 1 }, "minecraft:physics": { has_gravity: false, has_collision: false }, "minecraft:pushable": { is_pushable: false, is_pushable_by_piston: false }, "minecraft:fire_immune": {}, "minecraft:nameable": { always_show: true, allow_name_tag_renaming: false }, "minecraft:damage_sensor": { triggers: [{ cause: "all", deals_damage: "no" }] }, "minecraft:timer": { looping: false, time: 70, time_down_event: { event: "umbral:fin" } } },
    events: { "umbral:fin": { add: { component_groups: ["umbral:fin"] } } } } });
}

// ───────── Iconos ─────────
const PAL = { ".": null, k: [14, 8, 24], d: [38, 20, 70], v: [92, 40, 180], l: [160, 95, 255], w: [235, 215, 255], g: [120, 130, 150], s: [190, 200, 220], b: [70, 45, 90] };
const icon = (n, rows) => { rows.forEach((r) => { if (r.length !== 16) throw new Error(n + " " + r); }); png(`RP/textures/umbral/${n}.png`, 16, 16, (x, y) => PAL[rows[y][x]]); };
icon("nucleo", ["................", ".......kk.......", "......kllk......", ".....kvllvk.....", "....kvvwwvvk....", "...kdvlwwlvdk...", "..kdvllkkllvdk..", ".kdvlwkkkkwlvdk.", ".kdvlwkkkkwlvdk.", "..kdvllkkllvdk..", "...kdvlwwlvdk...", "....kvvwwvvk....", ".....kvllvk.....", "......kllk......", ".......kk.......", "................"]);
icon("extraccion", ["................", ".....kkkkkk.....", "...kkddddddkk...", "..kddvv..vvddk..", "..kdv......vdk..", ".kdv...ll...vdk.", ".kd...lwwl...dk.", ".kd...lwwl...dk.", ".kd...vllv...dk.", ".kdv..vllv..vdk.", "..kdv.vvvv.vdk..", "..kddvdvvdvddk..", "...kkddddddkk...", ".....kkkkkk.....", "................", "................"]);
icon("artes", ["................", ".kkkkkkkkkkkkk..", ".kdddddddddddk..", ".kdv...l...vdk..", ".kd...lwl...dk..", ".kd..lw.wl..dk..", ".kd.lw...wl.dk..", ".kd.l.www.l.dk..", ".kd.lw...wl.dk..", ".kd..lw.wl..dk..", ".kd...lwl...dk..", ".kdv...l...vdk..", ".kdddddddddddk..", ".kkkkkkkkkkkkk..", "................", "................"]);
icon("daga", ["................", "............kkk.", "...........klwk.", "..........klwlk.", ".........klwlk..", "........klwvk...", ".......klwvk....", "......klwvk.....", "..kk.klwvk......", "..kvkkwvk.......", "...kvvvk........", "...kkvvk........", "..kbkkkvk.......", ".kbbk..kk.......", ".kbk............", "..k............."]);
icon("filo", [".............kkk", "............klwk", "...........klwlk", "..........klwwk.", ".........kdlwlk.", "........kdvlwk..", ".......kdvlwk...", "......kdvlwk....", ".kk..kdvlwk.....", ".kvkkdvlwk......", "..kvvdvlk.......", "..kkvvvk........", "..kkkvvvk.......", ".kbbk.kkvk......", "kbbk....kk......", "kkk............."]);
const packIcon = (x, y) => { const dx = x - 64, dy = y - 60, r = Math.hypot(dx, dy); let c = mix([10, 6, 20], [46, 16, 92], Math.max(0, 1 - r / 85)); const moon = r < 44 && Math.hypot(dx - 13, dy + 9) > 37; if (moon) c = mix([124, 60, 230], [225, 190, 255], noise(x >> 2, y >> 2, 2) * 0.5); const a = Math.atan2(dy, dx); if (r > 50 && r < 53 + 3 * Math.sin(a * 12)) c = [120, 60, 220]; for (const s of [-1, 1]) { const ex = dx - 6 - s * 11, ey = dy + 2 - s * 0; if (Math.abs(ex) < 6 && Math.abs(ey - s * ex * 0.3) < 2.4) c = [240, 220, 255]; } if (y > 96 + 12 * Math.abs(Math.sin(x * 0.12)) ) c = [6, 3, 12]; return c; };
png("BP/pack_icon.png", 128, 128, packIcon); png("RP/pack_icon.png", 128, 128, packIcon);
const items = { nucleo: "Núcleo del Sistema", extraccion: "Sello de Extracción", artes: "Sello de Artes", daga: "Daga Umbral", filo: "Filo del Soberano" };
J("RP/textures/item_texture.json", { resource_pack_name: "umbral", texture_name: "atlas.items", texture_data: Object.fromEntries(Object.keys(items).map((k) => [`umbral_${k}`, { textures: `textures/umbral/${k}` }])) });
for (const [k] of Object.entries(items)) { const w = { daga: [8, 900], filo: [14, 2400] }[k];
  J(`BP/items/${k}.json`, { format_version: "1.21.90", "minecraft:item": { description: { identifier: `umbral:${k}`, menu_category: { category: "equipment" } }, components: { "minecraft:icon": `umbral_${k}`, "minecraft:display_name": { value: `item.umbral:${k}` }, "minecraft:max_stack_size": 1, ...(w ? { "minecraft:damage": w[0], "minecraft:durability": { max_durability: w[1] }, "minecraft:hand_equipped": true, "minecraft:enchantable": { slot: "sword", value: 15 }, "minecraft:can_destroy_in_creative": false, "minecraft:tags": { tags: ["minecraft:is_sword"] }, "minecraft:repairable": { repair_items: [{ items: ["minecraft:amethyst_shard"], repair_amount: 200 }] } } : { "minecraft:glint": true }) } } }); }
const rec = (k, pattern, key) => J(`BP/recipes/${k}.json`, { format_version: "1.21.90", "minecraft:recipe_shaped": { description: { identifier: `umbral:${k}` }, tags: ["crafting_table"], pattern, key: Object.fromEntries(Object.entries(key).map(([a, b]) => [a, { item: b }])), unlock: [{ item: "minecraft:amethyst_shard" }], result: { item: `umbral:${k}` } } });
rec("nucleo", [" A ", "ACA", " A "], { A: "minecraft:amethyst_shard", C: "minecraft:coal" }); rec("extraccion", ["BAB", "ACA", "BAB"], { A: "minecraft:amethyst_shard", B: "minecraft:bone", C: "minecraft:coal" }); rec("artes", ["PAP", "ACA", "PAP"], { A: "minecraft:amethyst_shard", P: "minecraft:paper", C: "minecraft:coal" });
rec("daga", [" A", "AI", "S "].map((r) => r.padEnd(2)), { A: "minecraft:amethyst_shard", I: "minecraft:iron_ingot", S: "minecraft:stick" }); rec("filo", [" AD", "ADA", "GA "], { A: "minecraft:amethyst_shard", D: "minecraft:diamond", G: "umbral:daga" });
const lang = [...Object.entries(items).map(([k, v]) => `item.umbral:${k}=${v}`), ...Object.entries(MOBS).map(([k, m]) => `entity.umbral:s_${k}.name=Sombra de ${m.n}`)].join("\n") + "\n";
for (const p of ["RP", "BP"]) { J(`${p}/texts/languages.json`, ["en_US", "es_ES", "es_MX"]); for (const l of ["en_US", "es_ES", "es_MX"]) J(`${p}/texts/${l}.lang`, lang); }

// ───────── Interfaz ─────────
J("BP/scripts/glifos.js", `// Generado por tools/build.mjs\nexport const CODE = ${JSON.stringify(CODE)};\n`);
png("RP/font/glyph_E3.png", 256, 256, sheet);
for (const n of GLYPHS) png(`RP/textures/umbral/i/${n}.png`, 32, 32, (x, y) => glyphPixel(n, x >> 1, y >> 1));
for (const [n, [S, cut, o]] of Object.entries(FRAMES)) { png(`RP/textures/umbral/ui/${n}.png`, S, S, frame(S, o)); J(`RP/textures/umbral/ui/${n}.json`, { nineslice_size: cut, base_size: [S, S] }); }
{
  const F = { win: "§u§m§b§r", tab: "§1§2§r", act: "§1§3§r", card: "§1§4§r", solo: "§1§5§r" }; // mismas marcas que menus.js
  const has = (prop, f) => `(not ((${prop} - '${f}') = ${prop}))`, no = (prop, f) => `((${prop} - '${f}') = ${prop})`;
  const see = (e) => ({ binding_type: "view", source_property_name: e, target_property_name: "#visible" });
  const col = (n, o) => ({ binding_name: n, ...(o ? { binding_name_override: o } : {}), binding_type: "collection", binding_collection_name: "form_buttons" });
  const T = "#form_button_text", tx = (n) => `textures/umbral/ui/${n}`, title = { binding_name: "#title_text" };
  const img = (n, layer = 1, extra = {}) => ({ type: "image", texture: tx(n), size: ["100%", "100%"], layer, ...extra });
  const label = (o) => ({ type: "label", text: T, localize: false, shadow: true, layer: 6, anchor_from: "left_middle", anchor_to: "left_middle", bindings: [col(T)], ...o });
  const icon = (px, x) => ({ type: "image", size: [px, px], offset: [x, 0], layer: 6, anchor_from: "left_middle", anchor_to: "left_middle", bindings: [col("#form_button_texture", "#texture"), col("#form_button_texture_file_system", "#texture_file_system"), see("(not ((#texture = '') or (#texture = 'loading')))")] });
  // Un botón visible solo si su texto cumple `cond`; los ocultos no ocupan sitio en la lista.
  const item = (h, cond, controls, w = "100%") => ({ type: "panel", size: [w, h], bindings: [col(T), see(cond)], controls: [{ "boton@common.button": { $pressed_button_name: "button.form_button_click", size: ["100%", "100% - 2px"], anchor_from: "top_left", anchor_to: "top_left", bindings: [{ binding_type: "collection_details", binding_collection_name: "form_buttons" }], controls } }] });
  const list = (id) => ({ type: "stack_panel", orientation: "vertical", size: ["100%", "100%c"], anchor_from: "top_left", anchor_to: "top_left", factory: { name: "buttons", control_ids: { button: `@server_form.${id}` } }, collection_name: "form_buttons", bindings: [{ binding_name: "#form_button_contents", binding_name_override: "#collection_length" }] });
  const states = (n, h) => [{ default: img(n) }, { hover: img(h) }, { pressed: img(h, 1, { alpha: 0.8 }) }];
  J("RP/ui/server_form.json", {
    namespace: "server_form",
    main_screen_content: { type: "panel", size: [0, 0], controls: [{ server_form_factory: { type: "factory", control_ids: { long_form: "@server_form.umbral_router", custom_form: "@server_form.custom_form" } } }] },
    umbral_router: { type: "panel", size: [0, 0], controls: [
      { "clasica@server_form.long_form": { bindings: [title, see(no("#title_text", F.win))] } },
      { "umbral@server_form.umbral_window": { bindings: [title, see(has("#title_text", F.win))] } }] },
    umbral_window: { type: "panel", size: [332, 206], layer: 2, controls: [
      { fondo: img("ventana", 0) },
      { titulo: { type: "label", text: "#title_text", localize: false, shadow: true, layer: 6, text_alignment: "center", anchor_from: "top_middle", anchor_to: "top_middle", offset: [0, 9], bindings: [title] } },
      { "cerrar@common.close_button": { $close_button_offset: [-8, 6] } },
      { emblema: { type: "image", texture: "textures/umbral/i/rango6", size: [72, 72], offset: [16, 8], layer: 2, anchor_from: "left_middle", anchor_to: "left_middle", bindings: [title, see(has("#title_text", F.solo))] } },
      { pestanas: { type: "panel", size: [84, "100% - 36px"], offset: [10, 26], layer: 2, anchor_from: "top_left", anchor_to: "top_left", controls: [{ "lista@server_form.umbral_tabs": {} }] } },
      { contenido: { type: "panel", size: ["100% - 108px", "100% - 36px"], offset: [-10, 26], layer: 2, anchor_from: "top_right", anchor_to: "top_right", controls: [
        { fondo: img("panel", 0) },
        { "scroll@common.scrolling_panel": { anchor_from: "top_left", anchor_to: "top_left", $show_background: false, size: ["100% - 6px", "100% - 6px"], offset: [3, 3], $scrolling_content: "server_form.umbral_content", $scroll_size: [4, "100% - 4px"], $scrolling_pane_size: ["100%", "100%"], $scrolling_pane_offset: [0, 0], $scroll_bar_right_padding_size: [0, 0] } }] } }] },
    umbral_tabs: list("umbral_tab"),
    umbral_content: { type: "stack_panel", orientation: "vertical", size: ["100% - 5px", "100%c"], anchor_from: "top_left", anchor_to: "top_left", controls: [{ "lista@server_form.umbral_rows": {} }] },
    umbral_rows: { ...list("umbral_row") },
    umbral_tab: item(24, has(T, F.tab), [...states("pest", "pest_h"), { activa: img("pest_a", 2, { bindings: [col(T), see(has(T, F.act))] }) }, { icono: icon(14, 5) }, { texto: label({ offset: [23, 0], size: ["100% - 26px", "default"] }) }]),
    umbral_row: { type: "stack_panel", orientation: "vertical", size: ["100%", "100%c"], controls: [{ "fila@server_form.umbral_plain": {} }, { "ficha@server_form.umbral_card": {} }] },
    umbral_plain: item(36, `(${no(T, F.tab)} and ${no(T, F.card)})`, [...states("fila", "fila_h"), { icono: icon(26, 5) }, { texto: label({ offset: [36, 0], size: ["100% - 40px", "default"] }) }]),
    umbral_card: item(76, has(T, F.card), [{ default: img("ficha") }, { hover: img("ficha") }, { pressed: img("ficha") }, { icono: icon(52, 8) }, { texto: label({ offset: [66, 0], size: ["100% - 72px", "default"] }) }]),
  });
}

// ───────── Diagnóstico sin scripts ─────────
// Si el paquete carga pero los scripts no arrancan, el jugador nunca recibe la etiqueta y ve este aviso.
J("BP/functions/tick.json", { values: ["umbral_aviso"] });
J("BP/functions/umbral_aviso.mcfunction", `scoreboard objectives add umbral_t dummy
scoreboard players add @a[tag=!umbral_ok] umbral_t 1
execute as @a[tag=!umbral_ok,scores={umbral_t=300}] run titleraw @s actionbar {"rawtext":[{"text":"§cMonarca Umbral: scripts apagados"}]}
execute as @a[tag=!umbral_ok,scores={umbral_t=300..}] run tellraw @s {"rawtext":[{"text":"§c[Monarca Umbral] El paquete cargó, pero tu Minecraft no puede ejecutar sus scripts. Actualiza el juego a 1.21.90 o superior."}]}
scoreboard players set @a[tag=!umbral_ok,scores={umbral_t=300..}] umbral_t 0
`);

// ───────── Empaquetado ─────────
fs.mkdirSync(path.join(ROOT, "dist"), { recursive: true }); for (const f of fs.readdirSync(path.join(ROOT, "dist"))) if (f.endsWith(".mcaddon")) fs.rmSync(path.join(ROOT, "dist", f));
const out = path.join(ROOT, "dist/MonarcaUmbral_v0.8.mcaddon"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "umbral-"));
for (const [d, n] of [["BP", "MonarcaUmbral_BP"], ["RP", "MonarcaUmbral_RP"]]) fs.cpSync(path.join(ROOT, d), path.join(tmp, n), { recursive: true });
execFileSync("zip", ["-q", "-r", "-X", "-D", out, "."], { cwd: tmp }); fs.rmSync(tmp, { recursive: true });
console.log(Object.keys(MOBS).length, "sombras ·", (fs.statSync(out).size / 1024).toFixed(0), "KB");
