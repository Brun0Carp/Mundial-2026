// Forma «Soberano» de los jefes: núcleo en el pecho, cristales y armas propias. Se ve siempre, sin importar el rango.
export const JEFES = ["warden", "wither", "ender_dragon", "elder_guardian"];
const R2 = (a) => a.map((v) => +v.toFixed(3)), MAT = { hueso: 0, filo: 1, luz: 2, cristal: 3, nucleo: 4, negro: 5 };
const cubo = (m, x, y, z, w, h, d, extra = {}) => { const u = { uv: [MAT[m] * 32, 128], uv_size: [32, 32] }; return { origin: R2([x, y, z]), size: R2([w, h, d]), uv: { north: u, south: u, east: u, west: u, up: u, down: u }, ...extra }; };
const centro = (m, x, y, z, w, h, d, e) => cubo(m, x - w / 2, y - h / 2, z - d / 2, w, h, d, e);
/** Punto del núcleo de luz: [hueso, posición, tamaño]. */
export const NUCLEO = { warden: ["body", [0, 22.5, -5.4], 3], wither: ["upperbodypart2", [-0.5, 12.3, -2.2], 1.7], ender_dragon: ["body", [0, 13, -13.8], 2.2], elder_guardian: ["body", [0, 8, -9.4], 2] };
export function soberano(id) {
  const B = [], hu = (name, parent, pivot, rotation, ...cubes) => { B.push({ name: `s_${name}`, parent: parent.startsWith("!") ? `s_${parent.slice(1)}` : parent, pivot: R2(pivot), rotation: R2(rotation), cubes }); };
  // Púa recta de dos tramos (base ancha y punta) que nace en `p` hacia arriba y se inclina con `rot`.
  const pua = (n, padre, p, rot, L, w, m = "cristal") => { hu(n, padre, p, rot, cubo(m, p[0] - w / 2, p[1] - 0.6, p[2] - w / 2, w, L * 0.6, w), cubo("filo", p[0] - w * 0.3, p[1] + L * 0.5, p[2] - w * 0.3, w * 0.6, L * 0.5, w * 0.6)); };
  const nucleo = (padre, [x, y, z], t) => {
    hu("nucleo", padre, [x, y, z], [0, 0, 0], centro("nucleo", x, y, z, t * 3.3, t * 3.3, 0.5)); hu("pupila", "!nucleo", [x, y, z], [0, 0, 0], centro("negro", x, y, z - 0.4, t, t, 0.5));
    hu("aro", padre, [x, y, z], [0, 0, 0], ...Array.from({ length: 10 }, (_, k) => { const a = k / 10 * Math.PI * 2, r = t * 2.15, X = x + Math.cos(a) * r, Y = y + Math.sin(a) * r; return centro(k % 2 ? "hueso" : "filo", X, Y, z - 0.2, t * (k % 2 ? 0.7 : 1), t * 0.42, 0.9, { pivot: R2([X, Y, z]), rotation: R2([0, 0, -a * 180 / Math.PI]) }); }));
  };
  if (id === "warden") {
    nucleo("body", [0, 22.5, -4.7], 3);
    for (const [l, s, arm] of [["l", 1, "left_arm"], ["r", -1, "right_arm"]]) {
      // Astas: tronco en tres tramos con dos ramas.
      const x = s * 6.8; hu(`asta_${l}0`, "head", [x, 48, 0], [0, 0, s * 58], cubo("hueso", x - 1.3, 47, -1.3, 2.6, 8.6, 2.6)); hu(`asta_${l}1`, `!asta_${l}0`, [x, 55, 0], [-12, 0, -s * 44], cubo("hueso", x - 1, 54.6, -1, 2, 8, 2)); hu(`asta_${l}2`, `!asta_${l}1`, [x, 62, 0], [-14, 0, -s * 24], cubo("filo", x - 0.6, 61.6, -0.6, 1.2, 8.4, 1.2));
      hu(`rama_${l}0`, `!asta_${l}0`, [x, 52.5, 0], [22, 0, -s * 64], cubo("filo", x - 0.7, 52.3, -0.7, 1.4, 6.4, 1.4)); hu(`rama_${l}1`, `!asta_${l}1`, [x, 59, 0], [-20, 0, s * 48], cubo("filo", x - 0.55, 58.8, -0.55, 1.1, 5.6, 1.1));
      // Antebrazo de cristal, espinas del hombro y cuatro garras articuladas.
      const cx = s * 13; hu(`antebrazo_${l}`, arm, [cx, 34, 1], [0, 0, 0], cubo("cristal", cx - 4.6, 5.6, -3.6, 9.2, 11, 9.2), cubo("cristal", cx + s * 3.6 - 1, 15, -1.5, 2, 6.5, 5));
      for (const [k, y, a, L] of [[0, 34, 26, 10], [1, 31, 52, 9], [2, 26.5, 72, 7]]) pua(`hombro_${l}${k}`, arm, [cx + s * 2.6, y, 1 + (k - 1) * 1.6], [k * 9, 0, s * a], L, 2.7 - k * 0.4);
      for (let k = 0; k < 4; k++) { const gx = cx - 3.3 + k * 2.2; hu(`garra_${l}${k}`, arm, [gx, 6, -1.6], [-16, 0, (k - 1.5) * -5], cubo("cristal", gx - 0.95, 1.2, -2.6, 1.9, 5, 1.9)); hu(`una_${l}${k}`, `!garra_${l}${k}`, [gx, 1.4, -1.6], [38, 0, 0], cubo("filo", gx - 0.55, -3.8, -2.2, 1.1, 5.4, 1.1)); }
    }
    // Corona de hojas flotantes detrás de la cabeza.
    hu("abanico", "head", [0, 44, 7], [0, 0, 0], ...[-64, -38, -13, 13, 38, 64].map((a, k) => { const r = a * Math.PI / 180, R = 15.5, L = [8, 11, 14][k < 3 ? k : 5 - k], X = Math.sin(r) * R, Y = 46 + Math.cos(r) * R; return centro(k % 2 ? "cristal" : "hueso", X, Y, 7, 3.4, L, 1.2, { pivot: R2([X, Y, 7]), rotation: R2([0, 0, a]) }); }));
    [[0, 32, 48, 13, 3.4], [4, 28, 56, 10, 2.8], [-4, 27, 58, 10, 2.8], [1.5, 21, 68, 8.5, 2.4], [-2, 17, 74, 6.5, 2]].forEach(([x, y, a, L, w], k) => pua(`lomo_${k}`, "body", [x, y, 6.4], [a, 0, x * -4], L, w));
  }
  if (id === "wither") {
    nucleo("upperbodypart2", [-0.5, 12.3, -1.5], 1.7);
    hu("corona0", "head1", [0, 28, 0], [0, 0, 0], ...[[-3, 4, 14], [0, 7, 0], [3, 4, -14]].map(([x, L, r]) => cubo("filo", x - 0.8, 27.4, -3.2, 1.6, L, 1.6, { pivot: [x, 28, -2.4], rotation: [0, 0, -r] })));
    for (const [l, s, c] of [["l", 1, "head3"], ["r", -1, "head2"]]) {
      pua(`cresta_${l}0`, c, [s * 9, 24, -1], [14, 0, s * 12], 5, 1.5); pua(`cresta_${l}1`, c, [s * 11.4, 22, -1], [10, 0, s * 58], 5.5, 1.4);
      // Guadañas que nacen de la espalda.
      [[42, 15, 2.8], [78, 13, 2.5], [112, 10, 2.1]].forEach(([a, L, w], k) => { const p = [s * 4, 18.4, 2.2 + k * 0.4]; hu(`hoz_${l}${k}`, "upperbodypart1", p, [10, s * -18, s * a], cubo("hueso", p[0] - w * 0.32, p[1], p[2] - 0.4, w * 0.64, L * 0.62, 0.8), cubo("luz", p[0] - 0.2, p[1] + 1, p[2] - 0.55, 0.4, L * 0.5, 1.1)); hu(`hozp_${l}${k}`, `!hoz_${l}${k}`, [p[0], p[1] + L * 0.58, p[2]], [0, 0, s * 46], cubo("filo", p[0] - w * 0.28, p[1] + L * 0.55, p[2] - 0.35, w * 0.56, L * 0.6, 0.7)); });
      pua(`costilla_${l}`, "upperbodypart2", [s * 5, 11.6, 0.6], [0, 0, s * 98], 4.5, 1.2);
    }
    hu("aguijon", "upperbodypart3", [1.5, 18, 1.5], [0, 0, 0], cubo("cristal", 0.2, 11.5, 0.2, 2.6, 7, 2.6), cubo("filo", 0.9, 6, 0.9, 1.2, 6, 1.2)); for (const s of [1, -1]) hu(`aleta${s > 0 ? "l" : "r"}`, "upperbodypart3", [1.5, 15, 1.5], [0, 0, s * 128], cubo("filo", 0.9, 15, 0.9, 1.2, 5.5, 1.2));
  }
  if (id === "ender_dragon") {
    nucleo("body", [0, 13, -13.5], 2.2);
    for (const [l, s, w1, w2] of [["l", 1, "wing_l", "wing_l2"], ["r", -1, "wing_r", "wing_r2"]]) {
      pua(`cuerno_${l}0`, "head", [s * 3.4, 23.4, -22], [62, 0, s * 20], 13, 2.2, "hueso"); pua(`cuerno_${l}1`, "head", [s * 4.4, 20.6, -22], [78, 0, s * 44], 9, 1.7, "hueso"); pua(`mejilla_${l}`, "head", [s * 4.4, 17.4, -24], [84, 0, s * 66], 6, 1.3);
      pua(`codo_${l}0`, w2, [s * 26, 20, -7], [-22, 0, s * 8], 9, 2); pua(`codo_${l}1`, w2, [s * 26, 20, -7], [24, 0, s * 34], 6.5, 1.6); pua(`puntaala_${l}`, w2, [s * 45.6, 19.6, -7], [0, 0, s * 78], 9, 1.6);
      for (const [k, x, L] of [[0, 11, 16], [1, 17, 16.5], [2, 23, 17]]) hu(`vena_${l}${k}`, w1, [s * x, 19.4, -6], [0, s * 5, 0], cubo("luz", s * x - 0.25, 18.8, -5.6, 0.5, 1, L)); for (const [k, x, L] of [[3, 32, 12.5], [4, 39, 11]]) hu(`vena_${l}${k}`, w2, [s * x, 19.3, -6], [0, s * 8, 0], cubo("luz", s * x - 0.22, 18.85, -6, 0.45, 0.9, L));
    }
    [[-9, 9, 2.8], [-3, 11, 3.2], [3, 10, 3], [9, 8, 2.5]].forEach(([z, L, w], k) => { pua(`lomo_${k}`, "body", [0, 20, z], [34, 0, 0], L, w); for (const s of [1, -1]) pua(`flanco_${k}${s > 0 ? "l" : "r"}`, "body", [s * 3.6, 19.4, z + 1.4], [40, 0, s * 34], L * 0.55, w * 0.6); });
    [[16, 6.5], [21, 5]].forEach(([z, L], k) => pua(`cola_${k}`, "tail", [0, 19, z], [46, 0, 0], L, 1.8)); [[27, 4.6], [32, 3.8]].forEach(([z, L], k) => pua(`colab_${k}`, "tail2", [0, 18, z], [50, 0, 0], L, 1.5)); for (const s of [1, -1]) pua(`remate${s > 0 ? "l" : "r"}`, "tail2", [s * 2, 16, 38], [82, 0, s * 38], 9, 1.8);
  }
  return B;
}
/** Cristales y manos que brotan del charco (entidad aparte). Devuelve huesos y sus animaciones. */
export function brote() {
  const B = [{ name: "raiz", pivot: [0, 0, 0], cubes: [] }], A = {}; let sem = 11; const az = (a, b) => a + ((sem = (sem * 16807) % 2147483647) % 1000) / 1000 * (b - a);
  const crece = (n, t0, y) => { A[n] = { position: { "0.00": [0, -y, 0], [t0.toFixed(2)]: [0, -y, 0], [(t0 + 0.22).toFixed(2)]: [0, y * 0.08, 0], [(t0 + 0.34).toFixed(2)]: [0, 0, 0], "3.10": [0, 0, 0], "3.60": [0, -y, 0] } }; };
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2 + az(-0.2, 0.2), r = az(30, 46), x = Math.cos(a) * r, z = Math.sin(a) * r, n = `mata${k}`; B.push({ name: n, parent: "raiz", pivot: R2([x, 0, z]), cubes: Array.from({ length: 5 }, (_, j) => j).flatMap((j) => { const w = az(2.4, 5), L = az(8, j ? 17 : 24), X = x + az(-5, 5) * (j ? 1 : 0), Z = z + az(-5, 5) * (j ? 1 : 0); const giro = { pivot: R2([X, 0, Z]), rotation: R2([Math.sin(a) * az(10, 34), az(0, 90), Math.cos(a) * az(10, 34)]) }; return [cubo("cristal", X - w / 2, -2, Z - w / 2, w, L * 0.75, w, giro), cubo("cristal", X - w * 0.34, L * 0.7 - 2, Z - w * 0.34, w * 0.68, L * 0.3, w * 0.68, giro), cubo("filo", X - w * 0.17, L * 0.95 - 2, Z - w * 0.17, w * 0.34, L * 0.32, w * 0.34, giro)]; }) }); crece(n, 0.45 + k * 0.07, 28); }
  for (let m = 0; m < 3; m++) { // manos que se aferran al borde
    const a = m / 3 * Math.PI * 2 + 0.5, x = Math.cos(a) * 26, z = Math.sin(a) * 26, n = `mano${m}`, g = -a * 180 / Math.PI; B.push({ name: n, parent: "raiz", pivot: R2([x, 0, z]), rotation: R2([0, g, 0]), cubes: [cubo("cristal", x - 3, -4, z - 4.5, 6, 11, 9)] }); crece(n, 0.95 + m * 0.18, 24);
    for (let d = 0; d < 4; d++) { const zz = z - 3.6 + d * 2.4, L = [6, 8, 7.6, 5.6][d]; B.push({ name: `${n}d${d}`, parent: n, pivot: R2([x, 6.5, zz]), rotation: [0, 0, 0], cubes: [cubo("cristal", x - 1, 6, zz - 1, 2, L, 2)] }); B.push({ name: `${n}u${d}`, parent: `${n}d${d}`, pivot: R2([x, 6 + L, zz]), rotation: [0, 0, 0], cubes: [cubo("filo", x - 0.6, 5.6 + L, zz - 0.6, 1.2, 6, 1.2)] });
      A[`${n}d${d}`] = { rotation: { "0.00": [0, 0, 0], "1.20": [0, 0, 6], [(1.45 + m * 0.18).toFixed(2)]: [0, 0, 44] } }; A[`${n}u${d}`] = { rotation: { "0.00": [0, 0, 0], "1.20": [0, 0, 8], [(1.5 + m * 0.18).toFixed(2)]: [0, 0, 58] } }; }
  }
  return { huesos: B, anim: A };
}
