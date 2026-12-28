// Genera BP/ y RP/ a partir del catálogo (BP/scripts/mobs.js) y de los modelos (models.mjs).
// Uso: node tools/build.mjs   → también crea dist/MonarcaUmbral.mcaddon
import fs from "node:fs"; import path from "node:path"; import os from "node:os"; import zlib from "node:zlib"; import { fileURLToPath } from "node:url"; import { execFileSync } from "node:child_process";
import { MOBS, RANKS } from "../BP/scripts/mobs.js"; import { MODELS, FIT } from "./models.mjs"; import { ORDER, CODE, GLYPHS, FRAMES, sheet, glyphPixel, frame } from "./art.mjs"; import * as AT from "../visor/ataques.js";
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), ".."), VER = [0, 5, 0], ENGINE = [1, 21, 90];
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
J("BP/manifest.json", { format_version: 2, header: { name: "Monarca Umbral v0.5 [Comportamiento]", description: "Sube de nivel, despierta y haz surgir un ejército de sombras.", uuid: U.bp, version: VER, min_engine_version: ENGINE }, modules: [{ type: "data", uuid: U.bd, version: VER }, { type: "script", language: "javascript", uuid: U.bs, entry: "scripts/main.js", version: VER }], dependencies: [{ uuid: U.rp, version: VER }, { module_name: "@minecraft/server", version: "2.0.0" }, { module_name: "@minecraft/server-ui", version: "2.0.0" }], metadata: meta });
J("RP/manifest.json", { format_version: 2, header: { name: "Monarca Umbral v0.5 [Recursos]", description: "Modelos, iconos y partículas originales.", uuid: U.rp, version: VER, min_engine_version: ENGINE }, modules: [{ type: "resources", uuid: U.rr, version: VER }], metadata: meta });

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
  J(`BP/entities/${id}.json`, { format_version: "1.21.90", "minecraft:entity": { description: { identifier: `umbral:s_${id}`, is_spawnable: false, is_summonable: true },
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

const REG = { d: [0, 0], m: [32, 0], t: [0, 32], e: [32, 32] };
const face = (r, a, b) => ({ uv: [r[0] + 1, r[1] + 1], uv_size: [Math.max(1, Math.min(30, +a.toFixed(2))), Math.max(1, Math.min(30, +b.toFixed(2)))] });
const R2 = (a) => a.map((v) => +v.toFixed(3));
function client(id, m) {
  const M = MODELS[id]; let lo = Infinity, hi = -Infinity;
  const bones = M.map((b) => ({ name: b.name, ...(b.parent ? { parent: b.parent } : {}), pivot: R2(b.pivot), ...(b.rotation ? { rotation: [b.rotation[0], -b.rotation[1], -b.rotation[2]] } : {}) /* el juego gira Y y Z al revés que models.mjs */, cubes: b.cubes.map((c) => { lo = Math.min(lo, c.o[1]); hi = Math.max(hi, c.o[1] + c.s[1]); const [w, h, d] = c.s, r = REG[c.m]; return { origin: R2(c.o), size: R2(c.s), uv: { north: face(r, w, h), south: face(r, w, h), east: face(r, d, h), west: face(r, d, h), up: face(r, w, d), down: face(r, w, d) } }; }) }));
  J(`RP/models/entity/${id}.geo.json`, { format_version: "1.12.0", "minecraft:geometry": [{ description: { identifier: `geometry.umbral.${id}`, texture_width: 64, texture_height: 64, visible_bounds_width: 7, visible_bounds_height: 5, visible_bounds_offset: [0, 1.5, 0] }, bones }] });
  const sc = +(FIT[id] ?? (m.h * 16) / (hi - Math.min(0, lo))).toFixed(3), float = m.m === "f";
  J(`RP/entity/${id}.entity.json`, { format_version: "1.10.0", "minecraft:client_entity": { description: { identifier: `umbral:s_${id}`, materials: { default: "entity_emissive_alpha" }, textures: { default: `textures/entity/umbral/${id}` }, geometry: { default: `geometry.umbral.${id}` },
    animations: { base: "animation.umbral.base", attack: "animation.umbral.attack", ...(float ? { float: "animation.umbral.float" } : {}) }, scripts: { scale: String(sc), animate: ["base", { attack: "variable.attack_time > 0.0" }, ...(float ? ["float"] : [])] }, render_controllers: ["controller.render.umbral"] } } });
  const c = hex(m.a.c), night = [16, 10, 26], S = id.length * 7 + id.charCodeAt(0);
  png(`RP/textures/entity/umbral/${id}.png`, 64, 64, (x, y) => {
    const n = noise(x, y, S), g = noise(Math.floor(x / 4), Math.floor(y / 4), S + 3), v = 0.8 + n * 0.3 + g * 0.25;
    if (x < 32 && y < 32) return mix(night, [70, 30, 130], n > 0.93 ? 0.6 : 0.05).map((k) => k * v);
    if (y < 32) return mix([48, 26, 84], c, 0.12).map((k) => k * v);
    if (x < 32) return mix([30, 16, 50], c, 0.5).map((k) => k * v);
    return [...mix(c, [225, 190, 255], 0.35 + n * 0.25), 12]; // alfa baja = píxel que brilla
  });
}
for (const [id, m] of Object.entries(MOBS)) { if (!MODELS[id]) throw new Error("falta modelo " + id); server(id, m); client(id, m); }

const legs = (p) => ({ rotation: [`math.cos(query.modified_distance_moved * 38.17 + ${p}) * 45.0 * query.modified_move_speed`, 0, 0] });
const B = { head: { rotation: ["math.clamp(query.target_x_rotation, -40, 40)", "math.clamp(query.target_y_rotation, -60, 60)", 0] }, body: { rotation: [0, 0, "math.sin(query.life_time * 90) * 0.6"] }, blob: { scale: ["1.0 - math.sin(query.life_time * 200) * 0.04", "1.0 + math.sin(query.life_time * 200) * 0.07", "1.0 - math.sin(query.life_time * 200) * 0.04"] },
  arm_r: { rotation: ["math.cos(query.modified_distance_moved * 38.17 + 180) * 35.0 * query.modified_move_speed", 0, "2.0 + math.cos(query.life_time * 100) * 2.0"] }, arm_l: { rotation: ["math.cos(query.modified_distance_moved * 38.17) * 35.0 * query.modified_move_speed", 0, "-2.0 - math.cos(query.life_time * 100) * 2.0"] },
  tail: { rotation: ["math.cos(query.life_time * 120) * 4.0", "math.sin(query.life_time * 260) * 14.0", 0] }, tail2: { rotation: [0, "math.sin(query.life_time * 260 - 50) * 16.0", 0] }, lid: { position: [0, "0.8 + math.sin(query.life_time * 80) * 1.2", 0] } };
for (const n of ["leg_a", "leg_a2", "leg_a3"]) B[n] = legs(0); for (const n of ["leg_b", "leg_b2", "leg_b3"]) B[n] = legs(180);
for (const [n, s] of [["wing_l", 1], ["wing_r", -1]]) { B[n] = { rotation: [0, 0, `${s} * (math.sin(query.life_time * 540) * 24.0)`] }; B[n + "2"] = { rotation: [0, 0, `${s} * (math.sin(query.life_time * 540 - 60) * 20.0)`] }; }
for (let i = 0; i < 9; i++) B[`tent${i}`] = { rotation: [`math.sin(query.life_time * 140 + ${i * 40}) * 11.0`, 0, `math.cos(query.life_time * 110 + ${i * 55}) * 7.0`] };
for (let i = 0; i < 3; i++) B[`spin${i}`] = { rotation: [0, `query.life_time * ${[140, -180, 220][i]}`, 0], position: [0, `math.sin(query.life_time * 120 + ${i * 60}) * 1.2`, 0] };
for (let i = 1; i < 7; i++) B[`seg${i}`] = { rotation: [0, `math.sin(query.life_time * 400 + ${i * 50}) * 7.0`, 0], position: [`math.sin(query.life_time * 400 + ${i * 50}) * 0.7`, 0, 0] };
for (let i = 0; i < 4; i++) for (const s of ["l", "r"]) for (const p of ["a", "b"]) B[`sleg_${p}${i}${s}`] = { rotation: [0, `math.cos(query.modified_distance_moved * 50 + ${p === "a" ? 0 : 180}) * 20.0 * query.modified_move_speed`, `${s === "l" ? -1 : 1} * math.abs(math.sin(query.modified_distance_moved * 50 + ${p === "a" ? 0 : 180})) * 18.0 * query.modified_move_speed`] };
const hit = "math.sin(variable.attack_time * 180.0)";
J("RP/animations/umbral.animation.json", { format_version: "1.8.0", animations: { "animation.umbral.base": { loop: true, bones: B }, "animation.umbral.float": { loop: true, bones: { root: { position: [0, "math.sin(query.life_time * 130) * 1.2", 0] } } },
  "animation.umbral.attack": { loop: true, bones: { arm_r: { rotation: [`${hit} * -75.0`, 0, 0] }, head: { rotation: [`${hit} * 22.0`, 0, 0], position: [0, 0, `${hit} * -2.5`] }, root: { position: [0, 0, `${hit} * -3.0`] } } } } });
J("RP/render_controllers/umbral.render.json", { format_version: "1.8.0", render_controllers: { "controller.render.umbral": { geometry: "Geometry.default", materials: [{ "*": "Material.default" }], textures: ["Texture.default"] } } });

// ───────── Partículas ─────────
const part = (id, comps, mat = "particles_blend") => J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: mat, texture: "textures/umbral/particulas" } }, components: comps } });
const uv = (i) => ({ texture_width: 32, texture_height: 16, uv: [i * 16, 0], uv_size: [16, 16] }), once = { "minecraft:emitter_lifetime_once": { active_time: 0.1 } }, fade = (rgb) => ({ "minecraft:particle_appearance_tinting": { color: [...rgb, "1.0 - variable.particle_age / variable.particle_lifetime"] } }), V = ["variable.color.r", "variable.color.g", "variable.color.b"];
part("chispa", { ...once, "minecraft:emitter_rate_instant": { num_particles: 1 }, "minecraft:emitter_shape_point": { direction: [0, 1, 0] }, "minecraft:particle_initial_speed": 0.3, "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.4, 0.8)" }, "minecraft:particle_motion_dynamic": {}, "minecraft:particle_appearance_billboard": { size: ["0.13 * (1 - variable.particle_age / variable.particle_lifetime)", "0.13 * (1 - variable.particle_age / variable.particle_lifetime)"], facing_camera_mode: "lookat_xyz", uv: uv(0) }, ...fade(V) });
part("estallido", { ...once, "minecraft:emitter_rate_instant": { num_particles: 12 }, "minecraft:emitter_shape_sphere": { radius: 0.3, direction: "outwards" }, "minecraft:particle_initial_speed": "math.random(1.5, 3.5)", "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.3, 0.7)" }, "minecraft:particle_motion_dynamic": { linear_drag_coefficient: 3 }, "minecraft:particle_appearance_billboard": { size: ["0.14 * (1 - variable.particle_age / variable.particle_lifetime)", "0.14 * (1 - variable.particle_age / variable.particle_lifetime)"], facing_camera_mode: "lookat_xyz", uv: uv(0) }, ...fade(V) });
part("bruma", { ...once, "minecraft:emitter_rate_instant": { num_particles: 4 }, "minecraft:emitter_shape_disc": { radius: 0.5, direction: [0, 1, 0] }, "minecraft:particle_initial_speed": "math.random(0.3, 0.9)", "minecraft:particle_lifetime_expression": { max_lifetime: "math.random(0.8, 1.5)" }, "minecraft:particle_motion_dynamic": {}, "minecraft:particle_appearance_billboard": { size: ["0.12 + variable.particle_age * 0.12", "0.12 + variable.particle_age * 0.12"], facing_camera_mode: "lookat_xyz", uv: uv(1) }, ...fade([0.22, 0.08, 0.4]) });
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
  for (const [id, p] of Object.entries(AT.PART)) {
    const t = p.crece ? `${p.tam} + ${p.crece} * ${edad}` : `${p.tam} * (1.0 - 0.75 * ${edad})`;
    J(`RP/particles/${id}.json`, { format_version: "1.10.0", particle_effect: { description: { identifier: `umbral:${id}`, basic_render_parameters: { material: p.suma ? "particles_add" : "particles_blend", texture: "textures/umbral/fuego" } }, components: {
      ...once, "minecraft:emitter_rate_instant": { num_particles: p.n }, "minecraft:emitter_shape_sphere": { radius: p.radio, direction: "outwards" }, "minecraft:particle_initial_speed": azar(p.v), "minecraft:particle_lifetime_expression": { max_lifetime: azar(p.vida) }, "minecraft:particle_initial_spin": { rotation: p.tile === 1 ? "math.random(-25, 25)" : "math.random(0, 360)" },
      "minecraft:particle_motion_dynamic": { linear_acceleration: [0, p.g, 0], linear_drag_coefficient: p.roce }, ...(p.rebote ? { "minecraft:particle_motion_collision": { collision_drag: 2, coefficient_of_restitution: p.rebote, collision_radius: 0.06 } } : {}),
      "minecraft:particle_appearance_billboard": { size: [t, t], facing_camera_mode: "lookat_xyz", uv: { texture_width: 64, texture_height: 16, uv: [p.tile * 16, 0], uv_size: [16, 16] } },
      "minecraft:particle_appearance_tinting": { color: { interpolant: edad, gradient: Object.fromEntries(p.grad.map(([k, c, a]) => [k.toFixed(2), `#${a2(a)}${c}`.toUpperCase()])) } } } } });
  }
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
execFileSync("python3", [path.join(ROOT, "tools/preview.py"), "--retratos"]);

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
const out = path.join(ROOT, "dist/MonarcaUmbral_v0.5.mcaddon"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "umbral-"));
for (const [d, n] of [["BP", "MonarcaUmbral_BP"], ["RP", "MonarcaUmbral_RP"]]) fs.cpSync(path.join(ROOT, d), path.join(tmp, n), { recursive: true });
execFileSync("zip", ["-q", "-r", "-X", "-D", out, "."], { cwd: tmp }); fs.rmSync(tmp, { recursive: true });
console.log(Object.keys(MOBS).length, "sombras ·", (fs.statSync(out).size / 1024).toFixed(0), "KB");
