// Modelos, movimientos y partículas de los ataques. Fuente única: la usan tools/build.mjs (juego) y visor/index.html.
// Medidas en píxeles de Minecraft (16 = 1 bloque). El frente del modelo mira a -Z.
const C = (m, x, y, z, w, h, d) => ({ m, o: [x - w / 2, y - h / 2, z - d / 2], s: [w, h, d] }); // cubo por su centro
const R = (n) => Math.round(n * 1000) / 1000, rad = Math.PI / 180;

// ───────── Textura: 6 materiales de 16×16 en una lámina de 64×64 ─────────
export const MAT = { nucleo: [0, 0], lava: [16, 0], llama: [32, 0], brasa: [48, 0], roca: [0, 16], umbral: [16, 16] };
const RAMPA = { nucleo: ["fff3b0", "ffffff"], lava: ["ff8a14", "ffe45c"], llama: ["ff4d0a", "ffb02e"], brasa: ["b81408", "ff5a1a"], umbral: ["6a22d8", "d8a0ff"] };
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)), mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t);
const ruido = (x, y, s) => { const n = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return n - Math.floor(n); };
/** Color [r,g,b] y si brilla. Los píxeles que brillan no se oscurecen de noche. */
export function pixel(x, y) {
  const i = Object.values(MAT).findIndex(([a, b]) => x >= a && x < a + 16 && y >= b && y < b + 16); if (i < 0) return null;
  const k = Object.keys(MAT)[i], g = ruido(x >> 1, y >> 1, i) * 0.6 + ruido(x, y, i + 9) * 0.4;
  if (k !== "roca") return { c: mix(hex(RAMPA[k][0]), hex(RAMPA[k][1]), Math.round(g * 4) / 4), luz: true };
  const u = x % 16, v = y % 16, d = (u + (v >> 1)) % 7; // vetas de lava cada 7 píxeles
  if (d === 0) return { c: hex(g > 0.5 ? "ffb02e" : "ff6a10"), luz: true };
  return { c: mix([62, 36, 58], [112, 66, 82], d === 1 || d === 6 ? 0.9 : g * 0.8), luz: false };
}

// ───────── Bola de fuego ─────────
const Y = 8; // centro de la bola
const anillo = (m, r, n, w, h, d, eje) => Array.from({ length: n }, (_, i) => { const a = i / n * 360, c = Math.cos(a * rad) * r, s = Math.sin(a * rad) * r; return eje === "z" ? { ...C(m, c, Y + s, 0, w, h, d), p: [c, Y + s, 0], r: [0, 0, -a] } : { ...C(m, c, Y, s, w, h, d), p: [c, Y, s], r: [0, -a, 0] }; }); // cada pieza gira para seguir la curva
export const BOLA = [
  { name: "raiz", pivot: [0, Y, 0], cubes: [] },
  { name: "nucleo", parent: "raiz", pivot: [0, Y, 0], cubes: [C("nucleo", 0, Y, 0, 6, 6, 6)] },
  { name: "manto", parent: "raiz", pivot: [0, Y, 0], cubes: [C("lava", 0, Y, 0, 9, 5, 5), C("lava", 0, Y, 0, 5, 9, 5), C("lava", 0, Y, 0, 5, 5, 9), C("llama", 0, Y, 0, 7.4, 7.4, 4.4), C("llama", 0, Y, 0, 7.4, 4.4, 7.4), C("llama", 0, Y, 0, 4.4, 7.4, 7.4)] },
  { name: "costra", parent: "raiz", pivot: [0, Y, 0], cubes: [
    C("roca", 1.2, Y + 0.8, -4.7, 3.4, 3, 1.4), C("roca", -1.6, Y - 1.2, 4.7, 3, 3.2, 1.4), C("roca", 4.7, Y - 1, 0.8, 1.4, 3.2, 3), C("roca", -4.7, Y + 1.2, -0.8, 1.4, 3, 3.4), C("roca", 0.8, Y + 4.7, 1, 3.2, 1.4, 3), C("roca", -1, Y - 4.7, -0.8, 3.4, 1.4, 3),
    ...[[1, 1, -1], [-1, 1, 1], [1, -1, 1], [-1, -1, -1], [1, 1, 1], [-1, 1, -1]].map(([a, b, c], i) => C("roca", a * 3.2, Y + b * 3.2, c * 3.2, 2 + i % 2, 2.2, 2 + (i + 1) % 2))] },
  { name: "anillo", parent: "raiz", pivot: [0, Y, 0], cubes: [...anillo("umbral", 9.2, 20, 0.7, 3, 0.7, "z"), ...anillo("umbral", 10.7, 4, 2.6, 0.9, 0.9, "z")] },
  { name: "anillo2", parent: "raiz", pivot: [0, Y, 0], cubes: anillo("umbral", 7.6, 6, 0.6, 1.6, 0.6, "z") },
  { name: "ascuas", parent: "raiz", pivot: [0, Y, 0], cubes: Array.from({ length: 7 }, (_, i) => { const a = i * 137.5 * rad, r = 6.8 + i % 3; return C(i % 2 ? "brasa" : "lava", Math.cos(a) * r, Y + (i - 3) * 1.3, Math.sin(a) * r, 1, 1, 1); }) },
  ...[[0, 0, 5.4, 1.25], [2.9, 2.2, 3.6, 1], [-2.9, 2.2, 3.6, 1.05], [2.6, -2.6, 3.4, 0.9], [-2.6, -2.6, 3.4, 0.95], [0, 4, 3, 0.75], [0, -4, 3, 0.7]].flatMap(([x, y, w, l], i) => {
    const seg = [["llama", w, 5 * l], ["brasa", w * 0.68, 5 * l], [i ? "brasa" : "umbral", w * 0.38, 5 * l]]; let z = 2.6;
    return seg.map(([m, s, d], j) => { const b = { name: `cola${i}_${j}`, parent: j ? `cola${i}_${j - 1}` : "raiz", pivot: [x, Y + y, z], cubes: [C(m, x, Y + y, z + d / 2, s, s, d)] }; if (!j) b.cubes.push(C("lava", x, Y + y, z + d * 0.4, s * 0.6, s * 1.15, d * 0.7)); z += d * 0.88; return b; });
  }),
];
/** giro: grados/s por eje · vaiven: [amplitud, grados/s, fase] por eje · pulso: [amplitud, grados/s] */
export const VUELO = {
  nucleo: { giro: [140, 210, 0], pulso: [0.1, 1100] }, manto: { giro: [-90, 130, 70], pulso: [0.05, 800] }, costra: { giro: [70, -110, 40] },
  anillo: { giro: [0, 0, 260], pulso: [0.05, 500] }, anillo2: { giro: [0, 0, -420] }, ascuas: { giro: [60, 330, 0] },
  ...Object.fromEntries(Array.from({ length: 7 }, (_, i) => [0, 1, 2].map((j) => [`cola${i}_${j}`, { vaiven: [[7 + j * 6, 900 + i * 60, i * 70 - j * 65], [7 + j * 6, 780 + i * 50, i * 110 - j * 65], [0, 0, 0]] }])).flat()),
};

// ───────── Impacto ─────────
export const DURA = 1; // segundos
const N = 16, dirs = Array.from({ length: N }, (_, i) => { const y = 1 - 1.55 * (i + 0.5) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996; return [Math.cos(a) * r, y, Math.sin(a) * r]; }); // reparto uniforme: salen a todos lados
export const IMPACTO = [
  { name: "raiz", pivot: [0, Y, 0], cubes: [] },
  { name: "destello", parent: "raiz", pivot: [0, Y, 0], cubes: [C("nucleo", 0, Y, 0, 10, 6, 6), C("nucleo", 0, Y, 0, 6, 10, 6), C("nucleo", 0, Y, 0, 6, 6, 10), C("lava", 0, Y, 0, 8, 8, 8)] },
  { name: "onda", parent: "raiz", pivot: [0, Y, 0], cubes: anillo("llama", 8, 20, 1.2, 1.2, 2.8, "y") },
  { name: "onda2", parent: "raiz", pivot: [0, Y, 0], cubes: anillo("umbral", 8, 20, 0.8, 0.8, 2.8, "y") },
  ...dirs.map((_, i) => ({ name: `frag${i}`, parent: "raiz", pivot: [0, Y, 0], cubes: [C(i % 3 ? "roca" : "brasa", 0, Y, 0, 2.6 + i % 3 * 0.7, 2.2, 2.4 + (i + 1) % 3 * 0.6), C("lava", 0.6, Y + 0.7, 0, 1.8, 1.8, 1.8)] })),
];
const T = [0, 0.08, 0.18, 0.3, 0.45, 0.6, 0.8, 1], uni = (l) => l.map(([t, v]) => [t, [v, v, v]]);
/** Fotogramas clave lineales: [[segundo, [x, y, z]], …] */
export const ESTALLA = {
  destello: { scale: uni([[0, 0.8], [0.07, 2.3], [0.16, 1.5], [0.28, 0]]), rotation: [[0, [0, 0, 0]], [0.28, [60, 140, 30]]] },
  onda: { scale: [[0, [0.3, 1, 0.3]], [0.12, [2.6, 1.4, 2.6]], [0.3, [4.6, 0.9, 4.6]], [0.5, [5.6, 0, 5.6]]] },
  onda2: { scale: [[0, [0.2, 1, 0.2]], [0.16, [1.8, 1.6, 1.8]], [0.4, [3.8, 1, 3.8]], [0.65, [4.6, 0, 4.6]]], rotation: [[0, [18, 0, 12]], [0.65, [18, 120, 12]]] },
  ...Object.fromEntries(dirs.map((d, i) => { const v = 58 + (i * 37 % 5) * 9; return [`frag${i}`, {
    position: T.map((t) => [t, [d[0] * v * t * (1 - 0.25 * t), d[1] * v * t + 26 * t - 78 * t * t, d[2] * v * t * (1 - 0.25 * t)].map(R)]),
    rotation: [[0, [0, 0, 0]], [1, [360 + i * 40, 280 - i * 50, i * 45].map(R)]], scale: uni([[0, 1.25], [0.55, 1], [1, 0]]) }]; })),
};

// ───────── Partículas ─────────
// n cantidad · v velocidad (bloques/s) · vida (s) · tam (bloques) · g gravedad · roce · rebote · suma: mezcla luminosa · grad: color y alfa según la edad
export const PART = {
  fuego_estela: { n: 5, radio: 0.22, v: [0.1, 0.7], vida: [0.25, 0.55], tam: 0.24, g: 0.8, roce: 1, tile: 1, suma: true, grad: [[0, "fff2b0", 0.95], [0.35, "ff9a1f", 0.85], [0.75, "c22a0c", 0.5], [1, "4a1490", 0]] },
  fuego_destello: { n: 2, radio: 0.05, v: [0, 0.1], vida: [0.16, 0.26], tam: 1.9, g: 0, roce: 0, tile: 3, suma: true, grad: [[0, "ffffff", 1], [0.4, "ffc040", 0.8], [1, "a03ce0", 0]] },
  fuego_llamas: { n: 28, radio: 0.3, v: [2.5, 6], vida: [0.35, 0.8], tam: 0.42, g: 1.5, roce: 4, tile: 1, suma: true, grad: [[0, "fff6c8", 1], [0.3, "ffa51f", 0.95], [0.7, "d0300c", 0.6], [1, "3a1070", 0]] },
  fuego_chispas: { n: 48, radio: 0.2, v: [5, 11], vida: [0.7, 1.5], tam: 0.12, g: -13, roce: 0.6, rebote: 0.4, tile: 0, suma: true, grad: [[0, "ffffff", 1], [0.3, "ffd040", 1], [0.75, "ff5a10", 0.9], [1, "7a20ff", 0]] },
  fuego_humo: { n: 14, radio: 0.5, v: [0.8, 2.2], vida: [1, 1.9], tam: 0.5, crece: 0.55, g: 0.9, roce: 2, tile: 2, grad: [[0, "2a1420", 0], [0.2, "2a1626", 0.6], [1, "120a1e", 0]] },
  fuego_ascuas: { n: 14, radio: 1.1, v: [0.2, 0.9], vida: [1.4, 2.6], tam: 0.07, g: 0.35, roce: 0.6, tile: 0, suma: true, grad: [[0, "ffd060", 1], [0.6, "ff6a18", 0.9], [1, "8a30e0", 0]] },
};
export const EXPLOSION = ["fuego_destello", "fuego_llamas", "fuego_chispas", "fuego_humo", "fuego_ascuas"];
/** Lámina de 64×16: chispa, llama, humo y resplandor (blanco; el color lo pone grad). */
export function pixelPart(x, y) {
  const t = x >> 4, dx = (x & 15) - 7.5, dy = y - 7.5, r = Math.hypot(dx, dy), n = ruido(x >> 1, y >> 1, 3);
  if (t === 0) return Math.max(0, 1 - (Math.abs(dx) * Math.abs(dy) * 0.12 + r * 0.14));
  if (t === 1) { const w = y < 9 ? 1 + y * 0.62 : 6.6 - (y - 9) * 0.7, k = Math.abs(dx + Math.sin(y * 0.7) * 1.2) / w; return k > 1 || y < 1 ? 0 : (1 - k * k * 0.6) * (0.7 + n * 0.3); }
  if (t === 2) return r > 7.4 ? 0 : (1 - r / 7.6) * (0.65 + n * 0.5);
  return Math.max(0, 1 - r / 7.6) ** 1.7;
}
export const ESCALA = 1.35; // tamaño en el juego (también ALTO en BP/scripts/bola.js)
export const VEL = 0.9; // bloques por tick (18 por segundo)
