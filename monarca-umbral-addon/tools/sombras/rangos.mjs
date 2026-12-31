import { soberano } from "./jefes.mjs";
// Aspecto de cada rango: color y adornos. Los adornos se miden según la cabeza y el cuerpo de cada mob.
export const COLOR = ["7fb4d8", "d6efff", "46f0a4", "3f92ff", "ffb02e", "ff3f58", "c85cff"]; // Eco … Astro Oscuro
/** Desde qué rango (y hasta cuál) se ve cada hueso de adorno. */
export const VISIBLE = {};
const RG = (n, a, b = 6) => { VISIBLE[n] = [a, b]; return n; };
for (const l of ["l", "r"]) { for (const k of [0, 1]) RG(`cuerno_${l}${k}`, 1, 3); for (const k of [0, 1, 2]) RG(`gran_cuerno_${l}${k}`, 4); RG(`hombrera_${l}`, 2); for (const k of [0, 1, 2, 3]) { RG(`ala_${l}${k}`, 5); RG(`punta_${l}${k}`, 5); } RG(`cuchilla_${l}`, 3); }
for (let k = 0; k < 4; k++) RG(`pua_${k}`, 3); RG("corona", 4); RG("eclipse", 6); RG("orbita", 6);
const R2 = (a) => a.map((v) => +v.toFixed(3));
const caja = (cs) => [0, 1, 2].map((k) => [Math.min(...cs.map((c) => c.origin[k])), Math.max(...cs.map((c) => c.origin[k] + c.size[k]))]);
const vol = (c) => c.size[0] * c.size[1] * c.size[2];
/** Región de la lámina (256×256): arriba marcos por tamaño, abajo materiales de los adornos. */
export const marco = (w, h, roto) => { const t = (v) => (v <= 3 ? 0 : v <= 6 ? 1 : v <= 12 ? 2 : 3); return { uv: [t(w) * 32 + (roto ? 128 : 0), t(h) * 32], uv_size: [32, 32] }; };
const MAT = { hueso: 0, filo: 1, luz: 2 };
const cubo = (m, x, y, z, w, h, d, extra = {}) => { const u = { uv: [MAT[m] * 32, 128], uv_size: [32, 32] }; return { origin: R2([x, y, z]), size: R2([w, h, d]), uv: { north: u, south: u, east: u, west: u, up: u, down: u }, ...extra }; };
export function adornos(F, id) {
  const H = F.bones.find((b) => b.name === F.ojos[0]?.[0] && b.cubes.length) ?? F.bones.find((b) => b.cubes.length), hc = [...H.cubes].filter((c) => !c.luz).sort((a, b) => vol(b) - vol(a))[0] ?? H.cubes[0];
  const C = F.bones.find((b) => /^(body|upperbody|upperbodypart1|body0|body1|sulfur_cube|cube)$/i.test(b.name) && b.cubes.length) ?? H, cc = [...C.cubes].sort((a, b) => vol(b) - vol(a))[0];
  const giradas = (c) => { let b = caja([c]); if (c.rotation && Math.abs(c.rotation[0]) > 45) { const p = c.pivot, [y, z] = [b[1], b[2]]; b = [b[0], [p[1] + z[0] - p[2], p[1] + z[1] - p[2]], [p[2] - (y[1] - p[1]), p[2] - (y[0] - p[1])]]; } return b; };
  const h = giradas(hc), c = giradas(cc), hw = h[0][1] - h[0][0], cw = c[0][1] - c[0][0], ch = c[1][1] - c[1][0], cd = c[2][1] - c[2][0], hx = (h[0][0] + h[0][1]) / 2, hz = (h[2][0] + h[2][1]) / 2, cx = (c[0][0] + c[0][1]) / 2;
  const u = Math.max(0.35, Math.min(2.2, hw / 8)), g = Math.max(0.35, Math.min(2.2, Math.max(cw, ch, cd * 0.7) / 12)), B = [], hu = (name, parent, pivot, rot, cubes) => B.push({ name, parent, pivot: R2(pivot), rotation: rot, cubes });
  const top = h[1][1];
  for (const [l, s] of [["l", 1], ["r", -1]]) {
    const x = hx + s * hw * 0.36, z = hz - (h[2][1] - h[2][0]) * 0.12;
    hu(`cuerno_${l}0`, H.name, [x, top, z], [0, 0, s * 24], [cubo("hueso", x - 0.8 * u, top - 0.4 * u, z - 0.8 * u, 1.6 * u, 2.6 * u, 1.6 * u)]);
    hu(`cuerno_${l}1`, `cuerno_${l}0`, [x, top + 2 * u, z], [0, 0, -s * 34], [cubo("filo", x - 0.5 * u, top + 2 * u, z - 0.5 * u, u, 2.4 * u, u)]);
    // Cuernos grandes: salen del lateral y se curvan hacia arriba y atrás.
    const X = hx + s * hw * 0.42, Y = top - 1.2 * u;
    hu(`gran_cuerno_${l}0`, H.name, [X, Y, z], [0, 0, s * 62], [cubo("hueso", X - 1.1 * u, Y, z - 1.1 * u, 2.2 * u, 3.6 * u, 2.2 * u)]);
    hu(`gran_cuerno_${l}1`, `gran_cuerno_${l}0`, [X, Y + 3.2 * u, z], [-14, 0, -s * 48], [cubo("hueso", X - 0.8 * u, Y + 3 * u, z - 0.8 * u, 1.6 * u, 3.8 * u, 1.6 * u)]);
    hu(`gran_cuerno_${l}2`, `gran_cuerno_${l}1`, [X, Y + 6.4 * u, z], [-16, 0, -s * 26], [cubo("filo", X - 0.45 * u, Y + 6.2 * u, z - 0.45 * u, 0.9 * u, 3.6 * u, 0.9 * u)]);
    // Hombreras: sobre el brazo si lo hay; si no, en el costado.
    const arm = F.bones.find((b) => (l === "l" ? /^left_?arm$|^arm1$/i : /^right_?arm$|^arm0$/i).test(b.name) && b.cubes.length), a = arm && caja([arm.cubes[0]]);
    if (a && a[1][1] - a[1][0] > a[0][1] - a[0][0]) { const izq = (a[0][0] + a[0][1]) / 2 > 0 ? 1 : -1, y = a[1][1]; hu(`hombrera_${l}`, arm.name, [(a[0][0] + a[0][1]) / 2, y, (a[2][0] + a[2][1]) / 2], [0, 0, izq * 10], [cubo("hueso", a[0][0] - 0.7, y - 2.4 * g, a[2][0] - 0.7, a[0][1] - a[0][0] + 1.4, 3 * g, a[2][1] - a[2][0] + 1.4), cubo("filo", izq > 0 ? a[0][1] - 0.6 * g : a[0][0] - 0.6 * g, y, (a[2][0] + a[2][1]) / 2 - 0.6 * g, 1.2 * g, 3 * g, 1.2 * g)]); const yb = a[1][0] + (a[1][1] - a[1][0]) * 0.18, xb = izq > 0 ? a[0][1] : a[0][0]; hu(`cuchilla_${l}`, arm.name, [xb, yb, a[2][1]], [-28, 0, 0], [cubo("filo", xb - 0.3 * g, yb, a[2][1] - 0.8 * g, 0.6 * g, 6.5 * g, 1.8 * g), cubo("luz", xb - 0.2 * g, yb + 6 * g, a[2][1] - 0.3 * g, 0.4 * g, 2.2 * g, 0.8 * g)]); }
    else { const x2 = cx + s * cw / 2, z2 = c[2][0] + cd * 0.25; hu(`hombrera_${l}`, C.name, [x2, c[1][1], z2], [0, 0, s * 18], [cubo("hueso", s > 0 ? x2 - 1.6 * g : x2 - 0.8 * g, c[1][1] - 2.6 * g, z2 - 2 * g, 2.4 * g, 3.2 * g, 4 * g), cubo("filo", x2 - 0.5 * g, c[1][1] + 0.4 * g, z2 - 0.5 * g, g, 2.6 * g, g)]); }
    // Alas de jirones: tres hojas en abanico desde la espalda.
    const de = cd > ch * 1.15, ax = cx + s * Math.min(cw * 0.3, 3 * g), ay = c[1][1] - (de ? 0.2 : 2 * g), az = de ? c[2][0] + cd * 0.35 : c[2][1];
    // Cada hoja tiene base ancha, codo y punta afilada, con una vena de luz.
    [[128, 13, 3.6], [98, 12, 3.4], [70, 9.5, 3], [44, 7, 2.4]].forEach(([an, L, w], k) => {
      const z = az + k * 0.3 * g, y1 = ay + L * 0.55 * g, y2 = ay + L * 0.95 * g;
      hu(`ala_${l}${k}`, C.name, [ax, ay, z], [0, s * -24, s * (180 - an)], [cubo("hueso", ax - w * 0.3 * g, ay, z, w * 0.6 * g, L * 0.6 * g, 0.5 * g), cubo("filo", ax - (s > 0 ? 0.1 : 0.9) * w * g, ay + L * 0.18 * g, z + 0.06 * g, w * g, L * 0.42 * g, 0.35 * g), cubo("luz", ax - 0.18 * g, ay + 0.6 * g, z - 0.08 * g, 0.36 * g, L * 0.5 * g, 0.66 * g)]);
      hu(`punta_${l}${k}`, `ala_${l}${k}`, [ax, y1, z], [0, 0, s * 20], [cubo("filo", ax - w * 0.24 * g, y1, z, w * 0.48 * g, L * 0.42 * g, 0.45 * g), cubo("luz", ax - w * 0.1 * g, y2, z, w * 0.2 * g, L * 0.24 * g, 0.4 * g)]);
    });
  }
  const echado = cd > ch * 1.15;
  for (let k = 0; k < 4; k++) { const t = (k + 0.5) / 4, L = (3.8 - Math.abs(k - 1.2) * 0.7) * g, y = echado ? c[1][1] - 0.3 : c[1][1] - ch * t * 0.85, z = echado ? c[2][0] + cd * (0.12 + t * 0.8) : c[2][1] - 0.3; hu(`pua_${k}`, C.name, [cx, y, z], [echado ? 28 : 62, 0, 0], [cubo("hueso", cx - 0.7 * g, y - 0.3, z - 0.7 * g, 1.4 * g, L * 0.6, 1.4 * g), cubo("filo", cx - 0.4 * g, y + L * 0.5, z - 0.4 * g, 0.8 * g, L * 0.6, 0.8 * g)]); }
  const anillo = (n, f) => Array.from({ length: n }, (_, k) => f(k / n * Math.PI * 2, k));
  const cy = top + 4.4 * u; hu("corona", H.name, [hx, cy, hz], [0, 0, 0], anillo(7, (a, k) => { const r = 4.2 * u, x = hx + Math.cos(a) * r, z = hz + Math.sin(a) * r, L = (k % 2 ? 2 : 3.4) * u; return cubo(k % 2 ? "luz" : "filo", x - 0.5 * u, cy, z - 0.5 * u, u, L, u, { pivot: R2([x, cy, z]), rotation: R2([0, -a * 180 / Math.PI, 0]) }); }));
  const ez = Math.max(h[2][1], hz) + 3 * u, ey = (h[1][0] + top) / 2 + u; hu("eclipse", H.name, [hx, ey, ez], [0, 0, 0], [...anillo(18, (a) => { const r = 9.5 * u, x = hx + Math.cos(a) * r, y = ey + Math.sin(a) * r; return cubo("luz", x - 0.35 * u, y - 1.75 * u, ez, 0.7 * u, 3.5 * u, 0.5 * u, { pivot: R2([x, y, ez]), rotation: R2([0, 0, -a * 180 / Math.PI]) }); }), ...anillo(6, (a) => { const r = 11.5 * u, x = hx + Math.cos(a) * r, y = ey + Math.sin(a) * r; return cubo("filo", x - 1.6 * u, y - 0.45 * u, ez, 3.2 * u, 0.9 * u, 0.6 * u, { pivot: R2([x, y, ez]), rotation: R2([0, 0, -a * 180 / Math.PI]) }); })]);
  const oy = (c[1][0] + c[1][1]) / 2, or = Math.max(cw, cd * 0.8) * 0.75 + 4 * g, ozz = (c[2][0] + c[2][1]) / 2; hu("orbita", "root", [cx, oy, ozz], [0, 0, 0], anillo(5, (a, k) => { const x = cx + Math.cos(a) * or, z = ozz + Math.sin(a) * or, y = oy + (k % 2 ? 2 : -2) * g; return cubo(k % 2 ? "luz" : "filo", x - 0.6 * g, y - 1.7 * g, z - 0.6 * g, 1.2 * g, 3.4 * g, 1.2 * g, { pivot: R2([x, y, z]), rotation: R2([0, -a * 180 / Math.PI, 18]) }); }));
  // Contorno: marcos de color sobre cada cara del cuerpo.
  const DESH = /leg|foot|haunch|^(right|left)_?arm|^arm[01]|tail|tentac|wing|fin$|spin|tornado|rods/i;
  const cuerpo = F.bones.map((b) => ({ name: b.name, ...(b.parent ? { parent: b.parent } : {}), pivot: R2(b.pivot), ...(b.rot.some(Boolean) ? { rotation: R2(b.rot) } : {}), cubes: b.cubes.filter((q) => !q.luz && Math.min(...q.size) > 0.2 && [...q.size].sort((x, y) => y - x)[1] >= 1.5).map((q) => { const [w, y, d] = q.size, r = DESH.test(b.name); return { origin: R2(q.origin), size: R2(q.size), inflate: +((q.inflate || 0) + 0.05).toFixed(3), ...(q.rotation ? { pivot: R2(q.pivot), rotation: R2(q.rotation) } : {}), uv: { north: marco(w, y, r), south: marco(w, y, r), east: marco(d, y, r), west: marco(d, y, r), up: marco(w, d, r), down: marco(w, d, r) } }; }) }));
  // Los jefes cambian los cuernos y hombreras comunes por su forma de Soberano.
  const propia = soberano(id), quita = propia.length ? (id === "warden" ? /cuerno|hombrera|pua_/ : id === "wither" ? /cuerno|hombrera|pua_|^ala_|punta_/ : /cuerno|hombrera|pua_|^ala_|punta_|corona/) : /^$/;
  return [...cuerpo, ...B.filter((b) => !quita.test(b.name)), ...propia];
}
