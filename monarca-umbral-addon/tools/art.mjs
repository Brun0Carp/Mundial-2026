// Arte de interfaz: glifos (fuente E3), iconos y marcos. Todo dibujado aquí, píxel a píxel.
// Mapas simétricos: 8 columnas que se reflejan. k contorno · 1 oscuro · 2 medio · 3 claro · w brillo · . vacío
const H = (s) => s.trim().split(/\s+/).map((r) => r + [...r].reverse().join(""));
const F = (s) => s.trim().split(/\s+/);
const PAL = { fuego: ["1d060c", "a02008", "f06a14", "ffb83a", "fff6c8"], gris: ["15111d", "4a4658", "858096", "c4bfd4", "ffffff"], hueso: ["15111d", "6b6478", "b8b0c8", "ece6f7", "ffffff"], verde: ["0a1712", "1d5a44", "35a878", "8af0bf", "eafff5"], azul: ["0a1220", "1f4c86", "3b8de0", "9bd4ff", "f0faff"], oro: ["1c1006", "7a4a12", "d9942a", "ffd877", "fff8e0"], rojo: ["1d060c", "7d1228", "d9304a", "ff8d92", "fff0ee"], viola: ["12081f", "4a1f8c", "8f45f0", "cfa4ff", "fbf4ff"], rosa: ["1c0720", "7a1f7d", "d84fd6", "ffb0f5", "fff2fd"] };
const E = {
  rango0: ["gris", H(`........ ........ ........ .......k ......k3 .....k32 ....k322 ...k3221 ...k2211 ....k211 .....k11 ......k1 .......k ........ ........ ........`)],
  rango1: ["hueso", H(`........ ........ ..kkkkkk .k333333 .k322222 .k32kkkk ..k32k.. ..k32k.. ..k322k. ...k32k. ...k322k ....k32k ....k3k. .....kk. ........ ........`)],
  rango2: ["verde", H(`........ .......k ..kkkkk3 .k333332 .k322222 .k32222w .k3222w3 .k322w32 .k322232 ..k32223 ..k32222 ...k3222 ....k322 .....k32 ......k3 .......k`)],
  rango3: ["azul", H(`........ kk...... k3k....k k33k..k3 .k323kk3 .k322k32 ..k32232 ...k322w ...k322w ..k32232 .k32kk32 k32k..k3 k3k...k3 kk....k3 ......k3 .......k`)],
  rango4: ["oro", H(`........ .......k ......k3 .kk...kw k33k.k33 k323kk32 .k323332 .k322222 .k32222w .k3222w3 ..k322w3 ..k32222 ..kkkkkk ..k33333 ..k22222 ..kkkkkk`)],
  rango5: ["rojo", H(`k......k kk....k3 k3k..k33 k33kkk3w k3233k33 .k322332 .k322222 k32222ww k3222w11 .k322w1k ..k32w11 ..k322ww ...k3222 ....k322 .....k33 ......kk`)],
  rango6: ["rosa", H(`.......k .k....k3 k3k...kw .k3k.k33 ..k3k33w ...k33ww ...k3w11 kkk3w11k k33ww1kk kkk3w11k ...k3w11 ..k333ww .k3k.k33 k3k...kw .k....k3 .......k`)],
  vida: ["rojo", H(`........ ........ ..kkkk.. .k3333k. k33ww33k k3ww2222 k3w22222 k3222222 k3222221 .k322221 ..k32221 ...k3221 ....k321 .....k31 ......k1 .......k`)],
  dano: ["hueso", F(`............kkkk ...........k33wk ..........k33w3k .........k33w3k. ........k33w3k.. .......k33w3k... ......k33w3k.... .kk..k33w3k..... k11kk33w3k...... k111k3w3k....... .k111k3k........ ..k111k......... .k1k111k........ k22kk11k........ k22k.kk......... .kk.............`)],
  nivel: ["viola", F(`................ .....kkkkk...... ...kk33333k..... ..k33322kk...... .k3322kk........ .k322k.....k.... k3322k....kwk... k322k....kwwwk.. k322k.....kwk... k3222k.....k.... .k322k.......... .k3322kk...kk... ..k33222kkk3k... ...kk333333k.... .....kkkkkk..... ................`)],
  mana: ["azul", H(`.......k ......k3 ......k3 .....k33 .....k32 ....k332 ....k322 ...k3322 ...k3222 ..k3w222 ..k3w222 ..k33222 ..k33222 ...k3322 ....k333 .....kkk`)],
  xp: ["viola", H(`.......k ......k3 ......k3 ......k3 .....k33 .....k3w ..kkk3ww kk3333ww kk3333ww ..kkk3ww .....k3w .....k33 ......k3 ......k3 ......k3 .......k`)],
  esencia: ["rosa", H(`.......k ......k3 .....k3w ....k33w ...k3322 ..k33222 ..k32222 ..k32222 ..k22221 ..k22221 ..k22211 ...k2211 ....k211 .....k11 ......k1 .......k`)],
  poder: ["viola", H(`........ ........ ........ .....kkk ...kk333 ..k33222 .k3322ww k3322w11 k3322w1k .k3322w1 ..k33222 ...kk333 .....kkk ........ ........ ........`)],
  sombra: ["viola", H(`.......k .....kk3 ....k333 ...k3322 ...k3222 ..k32221 ..k321kk ..k31kww ..k311kk ..k32111 .k332221 .k322222 k3322222 k3222222 k3222k32 .kkkk.kk`)],
  fue: ["rojo", F(`................ ................ ...kkkkkkkk..... ..k33k33k33kk... ..k32k32k32k3k.. ..k32k32k32k32k. ..k22k22k22k22k. .kkkkkkkk22k22k. .k3333333k2222k. .k3222222k2222k. .kkkkkkkk22221k. ..k22222222221k. ...k222222211k.. ....kkkkkkkkk... ................ ................`)],
  agi: ["verde", F(`................ ........kkkkkkk. ......kk333333k. ....kk333222k... ..kk33322kkk.... .k33322kk333kk.. .k322kk33322k... .kkkk33322kk.... ...k3322kk333k.. ...k22kk3322k... ...kkk3322kk.... .....k322k...... .....k22k....... .....kkk........ ................ ................`)],
  vit: ["oro", H(`........ ........ .kkkkkkk k3333333 k3222222 k32222kk k3222k3w k3222kww k32kkkww k32k3www k32kkkww .k322kww .k322kkk ..k32222 ...kk222 .....kkk`)],
  int: ["azul", F(`................ ................ ..kkkkk.kkkkk... .k33333k33333k.. .k3222232222 3k. .k32kk232kk23k.. .k322223222223k. .k32kk232kk23k.. .k322223222223k. .k32kk232kk23k.. .k322223222223k. .k333332333333k. ..kkkkkkkkkkkk.. ................ ................ ................`.replace("2222 3k.", "22223k.."))],
  per: ["oro", H(`........ ....k..k ....k3k3 .....k.k ...kkkkk .kk33333 k3322kkk k322k3w1 k322kw11 k322k111 k3322kkk .kk33333 ...kkkkk ........ ........ ........`)],
  estado: ["viola", H(`........ .....kkk ....k333 ....k322 ....k322 .....k22 ......kk ...kkkkk ..k33333 .k332222 .k322222 .k322w22 .k322222 .kkkkkkk ........ ........`)],
  mision: ["hueso", F(`................ ..kkkkkkkkkk.... .k3333333333k... .k32222222223k.. ..k3kkkkkk223k.. ..k3222222223k.. ..k3kkkkkkk23k.. ..k3222222223k.. ..k3kkkkk2223k.. ..k3222222223k.. ..k3kkkkkk223k.. .kk3222222223k.. k33333333333k... k322222222k..... .kkkkkkkkk...... ................`)],
  tienda: ["oro", H(`........ ......kk .....k33 ....k3kk ....k3k. ....kk33 ...k3322 ..k33222 .k332222 .k3222ww .k322w22 .k3222ww .k322222 ..k33222 ...kkkkk ........`)],
  libro: ["rosa", H(`........ ........ .kkkkk.. k33333kk k322223k k3kkk223 k3222222 k3kkk222 k3222222 k3kkk222 k3222222 k3333322 .kkkkk33 ......kk ........ ........`)],
  ajustes: ["gris", H(`........ ......kk ..k..k33 .k3kkk32 k3333322 .k322222 ..k322kk .k322k.. .k322k.. ..k322kk .k322222 k3333322 .k3kkk32 ..k..k33 ......kk ........`)],
  volver: ["gris", F(`................ ......kk........ .....k3k........ ....k33k........ ...k33kkkkkkk... ..k3333333333k.. .k33222222222k.. .k32222222222k.. ..k3222222222k.. ...k322kkkkkk... ....k32k........ .....k2k........ ......kk........ ................ ................ ................`)],
  peligro: ["rojo", H(`........ ....kkkk ..kk3333 .k333222 .k322222 .k32kk22 .k3kkk22 .k32kk2k .k33222k ..kk3222 ...k3222 ...k3k3k ...k3k3k ....kkkk ........ ........`)],
  modoA: ["rojo", H(`kk...... k3k..... k33k.... .k33k... ..k33k.. ...k33k. ....k33k .....k33 ......k3 .....k33 .kk.k33k .k3k33k. ..k33k.. .k33kk.. k3k..... kk......`)],
  fuego: ["fuego", H(`.......k ......k3 .....k32 .....k32 ....k322 .k..k322 k3kk3222 k323222w k322222w k32222ww k3222www k3222www k3222www .k3222ww ..kk2222 ....kkkk`)],
  modoD: ["azul", H(`........ .......k ..kkkkk3 .k333332 .k322222 .k322223 .k322223 .k323333 .k323333 ..k32223 ..k32223 ...k3222 ....k322 .....k32 ......k3 .......k`)],
};
export const GLYPHS = Object.keys(E);
export const BARS = { vio: ["5a22b8", "a565ff", "e6ccff"], amb: ["8a4c0c", "f0a030", "ffe2a0"], roj: ["7d1228", "ee3852", "ffb0b4"], azu: ["1c478a", "4699f0", "c2e6ff"], vac: ["120c1e", "2a2040", "3a2e58"] };
const hex = (h) => [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
for (const [n, [, r]] of Object.entries(E)) if (r.length !== 16 || r.some((x) => x.length !== 16)) throw new Error(`glifo ${n}: ${r.length} filas, ${r.map((x) => x.length)}`);
export function glyphPixel(n, x, y) { const [p, r] = E[n], i = "k123w".indexOf(r[y][x]); return i < 0 ? null : hex(PAL[p][i]); }
// Tramo de barra: 7 px de ancho con remate inclinado. Extremos: colmillos del marco.
function bar(n, x, y) { const c = BARS[n].map(hex), s = Math.floor((y - 4) / 4); if (y < 3 || y > 12 || x > 6) return null; if (y === 3 || y === 12) return hex("120818"); const q = x - (1 - s); if (q < 0 || x > 6) return hex("120818"); return y < 6 ? c[2] : y < 10 ? c[1] : c[0]; }
const CAPI = F(`................ ........kk...... ......kk3k...... ....kk332k...... ...k3322kk...... ..k3322k........ .k33w2k......... k33ww2k......... k33ww2k......... .k33w2k......... ..k3322k........ ...k3322kk...... ....kk332k...... ......kk3k...... ........kk...... ................`).map((r) => r.slice(0, 10));
const ORN = F(`................ ................ ................ .............kk. ...........kk3k. ........kkk332k. ....kkkk33322k.. kkkk3333222kkw3k kkkk3333222kkw3k ....kkkk33322k.. ........kkk332k. ...........kk3k. .............kk. ................ ................ ................`);
const viol = (c) => { const i = "k123w".indexOf(c); return i < 0 ? null : hex(PAL.viola[i]); };
export const EXTRA = { ...Object.fromEntries(Object.keys(BARS).map((b) => ["b_" + b, (x, y) => bar(b, x, y)])), capI: (x, y) => viol(CAPI[y][x] ?? "."), capD: (x, y) => viol(x < 10 ? CAPI[y][9 - x] : "."), ornI: (x, y) => viol(ORN[y][x]), ornD: (x, y) => viol(ORN[y][15 - x]) };
export const ORDER = [...GLYPHS, ...Object.keys(EXTRA)];
export const CODE = Object.fromEntries(ORDER.map((n, i) => [n, 0xe300 + i]));
export const sheet = (x, y) => { const n = ORDER[(y >> 4) * 16 + (x >> 4)]; return n ? (EXTRA[n] ?? ((a, b) => glyphPixel(n, a, b)))(x & 15, y & 15) : null; };

// ───────── Marcos de 9 cortes ─────────
const mix = (a, b, t) => a.map((v, i) => v * (1 - t) + b[i] * t), n2 = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
// st: fill arriba/abajo, borde, brillo, corner = tamaño de la garra de esquina
export function frame(S, { a, b, edge, glow, claw = 0, alpha = 255, gem }) {
  const A = hex(a), B = hex(b), ED = hex(edge), G = hex(glow), K = hex("08050e");
  return (x, y) => {
    const dx = Math.min(x, S - 1 - x), dy = Math.min(y, S - 1 - y), d = Math.min(dx, dy), s = dx + dy;
    if (s < 2) return null;
    if (d === 0 || s === 2) return [...K, alpha];
    if (claw) { // esquinas: garra + gema
      if (gem && Math.abs(dx - 5) + Math.abs(dy - 5) <= 2) return [...(Math.abs(dx - 5) + Math.abs(dy - 5) < 1 ? hex("ffffff") : Math.abs(dx - 5) + Math.abs(dy - 5) < 2 ? hex(gem) : K), 255];
      if (dx < claw && dy < claw && ((dx === 3 && dy > 2) || (dy === 3 && dx > 2))) return [...mix(G, ED, Math.max(dx, dy) / claw), 255];
    }
    if (d === 1) return [...mix(ED, G, s < claw + 4 ? 1 - s / (claw + 4) : 0), 255];
    if (d === 2) return [...K, alpha];
    return [...mix(A, B, y / S).map((v) => v * (0.93 + n2(x, y) * 0.14)), alpha];
  };
}
export const FRAMES = {
  ventana: [48, 16, { a: "160d26", b: "08050f", edge: "4a2a86", glow: "b478ff", claw: 15, gem: "c48aff", alpha: 250 }],
  panel: [24, 6, { a: "0c0716", b: "0f091b", edge: "2a1a4a", glow: "2a1a4a", alpha: 235 }],
  pest: [24, 6, { a: "1a1130", b: "100a1e", edge: "33215a", glow: "4a2f82" }], pest_h: [24, 6, { a: "2c1a54", b: "1a1034", edge: "6a3fc0", glow: "9a62ff" }], pest_a: [24, 6, { a: "4a2492", b: "241048", edge: "b07aff", glow: "f0dcff" }],
  fila: [24, 6, { a: "1c1233", b: "130c24", edge: "382462", glow: "4f3390" }], fila_h: [24, 6, { a: "35206a", b: "1f123f", edge: "8a55e8", glow: "c9a0ff" }],
  ficha: [40, 14, { a: "24143f", b: "0f0820", edge: "6237b0", glow: "d9b0ff", claw: 13, gem: "ff9af0" }],
};
