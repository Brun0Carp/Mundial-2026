// Modelos originales de las sombras. Unidades: píxeles (16 = 1 bloque). El frente mira a -Z.
// Materiales por cubo: d cuerpo oscuro · m placa violeta · t tinte propio del mob · e brillo (ojos, vetas)
const cu = (o, s, m = "d", rot, pivot) => ({ o, s, m, rot, pivot });
const box = (cx, y, cz, w, h, d, m) => cu([cx - w / 2, y, cz - d / 2], [w, h, d], m);
const bone = (name, parent, pivot, cubes = [], rotation) => ({ name, parent, pivot, cubes, rotation });
const eyes = (z, y, gap, s = 1.4, h = 1) => [box(-gap, y, z - 0.15, s, h, 0.4, "e"), box(gap, y, z - 0.15, s, h, 0.4, "e")];

function weapon(k, x, y) {
  switch (k) {
    case "sword": return [box(x, y - 1, -5, 1, 1.5, 4, "m"), box(x, y - 0.7, -13, 0.8, 1.8, 13, "t")];
    case "axe": return [box(x, y - 0.5, -8, 1, 1, 14, "m"), box(x, y - 3, -13, 1, 7, 4, "t")];
    case "bow": return [box(x, y - 5, -4, 1, 10, 1, "t"), box(x, y + 4, -3, 1, 3, 1, "t"), box(x, y - 7, -3, 1, 3, 1, "t")];
    case "xbow": return [box(x, y - 0.5, -6, 1.4, 1.4, 9, "m"), box(x, y, -10, 9, 1, 1.4, "t")];
    case "trident": return [box(x, y, -8, 1, 1, 24, "t"), box(x - 1.5, y, -21, 0.7, 0.7, 5, "e"), box(x + 1.5, y, -21, 0.7, 0.7, 5, "e")];
    case "potion": return [box(x, y - 3, -4, 3, 3, 3, "e"), box(x, y, -4, 1, 1.5, 1, "m")];
    case "club": return [box(x, y - 1.5, -7, 3, 3, 12, "t")];
  }
  return [];
}
// arms: down | front (brazos extendidos) | cross (cruzados)
function humanoid({ arms = "down", w = 8, hd = 8, hh = hd, limb = 4, leg = 12, torso = 12, robe = 0, arm = torso, wp, extra = () => [], face = 0 } = {}) {
  const T = leg + torso, ax = w / 2 + limb / 2;
  const front = arms === "front" ? [-80, 0, 0] : undefined;
  const b = [bone("root", null, [0, 0, 0]),
    bone("body", "root", [0, leg, 0], [box(0, leg, 0, w, torso, 4), box(0, leg + torso * 0.55, -0.3, w + 0.6, torso * 0.4, 4.4, "m"), box(0, leg + torso * 0.25, -2.1, 1.2, torso * 0.45, 0.5, "e")]),
    bone("head", "body", [0, T, 0], [box(0, T, 0, hd, hh, hd), ...eyes(-hd / 2, T + hh * 0.45, hd * 0.24, hd * 0.22), ...(face ? [box(0, T + hh * 0.15, -hd / 2 - face / 2, 2, 3.4, face, "t")] : [])]),
    bone("leg_a", "root", [-w / 4, leg, 0], [box(-w / 4, 0, 0, limb * 0.95, leg, limb * 0.95)]), bone("leg_b", "root", [w / 4, leg, 0], [box(w / 4, 0, 0, limb * 0.95, leg, limb * 0.95)])];
  if (robe) b[1].cubes.push(box(0, leg - robe, 0, w + 1, robe + 2, 5.5, "t"));
  if (arms === "cross") b.push(bone("arms", "body", [0, T - 2, 0], [box(0, T - 6, -4, w + 4, 4, 4, "t")]), bone("noarm", "body", [0, T, 0], [box(-ax, T - 6, -1, 3, 6, 4), box(ax, T - 6, -1, 3, 6, 4)]));
  else b.push(bone("arm_r", "body", [-ax, T - 2, 0], [box(-ax, T - arm, 0, limb, arm, limb), box(-ax, T - 4, 0, limb + 0.8, 4, limb + 0.8, "m"), ...weapon(wp, -ax, T - arm + 1)], front), bone("arm_l", "body", [ax, T - 2, 0], [box(ax, T - arm, 0, limb, arm, limb), box(ax, T - 4, 0, limb + 0.8, 4, limb + 0.8, "m")], front));
  for (const [n, c] of extra({ T, w, hd, leg, ax, hh })) b.find((x) => x.name === n).cubes.push(...c);
  return b;
}
function quad({ W = 8, H = 8, L = 14, leg = 8, lw = 3.4, hd = [6, 6, 7], neck = 0, lift = 2, snout, ears, horns, tail = 6, tw = 1.6, tailUp = 20, mane, hump, wool = 0, extra = () => [], six } = {}) {
  const T = leg + H, z0 = -L / 2, hy = T - hd[1] / 2 + lift + neck, hz = z0 - hd[2] / 2 + (neck ? 0 : 0.5);
  const headC = [cu([-hd[0] / 2, hy, hz - hd[2] / 2], hd), ...eyes(hz - hd[2] / 2, hy + hd[1] * 0.55, hd[0] * 0.3, hd[0] * 0.2)];
  if (snout) headC.push(box(0, hy + 0.3, hz - hd[2] / 2 - snout[2] / 2, snout[0], snout[1], snout[2], "t"));
  const ex = hd[0] / 2, ey = hy + hd[1];
  if (ears) headC.push(box(-ex + ears[0] / 2, ey, hz + 1, ears[0], ears[1], 1.2, "t"), box(ex - ears[0] / 2, ey, hz + 1, ears[0], ears[1], 1.2, "t"));
  if (horns) headC.push(...horns({ ex, ey, hy, hz, hd }));
  const b = [bone("root", null, [0, 0, 0]),
    bone("body", "root", [0, leg, 0], [box(0, leg, 0, W, H, L), box(0, T - 1.2, 0, W * 0.7, 1.8, L * 0.85, "m"), box(-W / 2, leg + H * 0.5, 0, 0.5, 1, L * 0.7, "e"), box(W / 2, leg + H * 0.5, 0, 0.5, 1, L * 0.7, "e")]),
    bone("head", "body", [0, hy, z0 + 1], headC),
    bone("leg_a", "root", [-W / 2 + lw / 2, leg, z0 + lw / 2], [box(-W / 2 + lw / 2, 0, z0 + lw / 2 + 0.5, lw, leg, lw)]), bone("leg_b", "root", [W / 2 - lw / 2, leg, z0 + lw / 2], [box(W / 2 - lw / 2, 0, z0 + lw / 2 + 0.5, lw, leg, lw)]),
    bone("leg_b2", "root", [-W / 2 + lw / 2, leg, -z0 - lw / 2], [box(-W / 2 + lw / 2, 0, -z0 - lw / 2 - 0.5, lw, leg, lw)]), bone("leg_a2", "root", [W / 2 - lw / 2, leg, -z0 - lw / 2], [box(W / 2 - lw / 2, 0, -z0 - lw / 2 - 0.5, lw, leg, lw)])];
  if (six) b.push(bone("leg_b3", "root", [-W / 2, leg, 0], [box(-W / 2 + lw / 2, 0, 0, lw, leg, lw)]), bone("leg_a3", "root", [W / 2, leg, 0], [box(W / 2 - lw / 2, 0, 0, lw, leg, lw)]));
  if (neck) b[1].cubes.push(cu([-hd[0] * 0.35, T - 3, z0 - hd[2] * 0.35], [hd[0] * 0.7, neck + lift + 2, hd[2] * 0.6], "d"));
  if (mane) b[1].cubes.push(box(0, T - 1, z0 + 1.5, 1.6, neck + lift + 3, 2.5, "t"));
  if (hump) b[1].cubes.push(box(0, T, 1, W * 0.55, hump, L * 0.4, "t"));
  if (wool) b[1].cubes.push(box(0, leg - 1, 0, W + wool, H + wool, L + wool * 0.6, "t"));
  if (tail) b.push(bone("tail", "body", [0, T - 1.5, L / 2], [cu([-tw / 2, T - 2.5, L / 2], [tw, tw, tail], "t")], [tailUp, 0, 0]));
  for (const [n, c] of extra({ T, z0, hy, hz, hd, leg, W, L, H })) b.find((x) => x.name === n).cubes.push(...c);
  return b;
}
function spider(big) {
  const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 6, 0], [box(0, 5, 0, 6, 5, 6), box(0, 4, 8, big ? 11 : 8, big ? 8 : 6, 11), box(0, big ? 11.6 : 9.6, 8, 3, 1, 7, "e")]),
    bone("head", "body", [0, 7, -3], [box(0, 4, -6, 8, 6.5, 7), ...eyes(-9.5, 7.5, 2.4, 1.8, 1.4), ...eyes(-9.5, 5.8, 1, 1, 0.8), box(-1.8, 2.4, -9.4, 1.2, 3, 1.2, "t"), box(1.8, 2.4, -9.4, 1.2, 3, 1.2, "t")])];
  [-38, -13, 13, 38].forEach((a, i) => { for (const s of [-1, 1]) b.push(bone(`${(i + (s > 0 ? 1 : 0)) % 2 ? "sleg_b" : "sleg_a"}${i}${s > 0 ? "l" : "r"}`, "body", [s * 3, 7, -2 + i * 1.6], [cu([s > 0 ? 3 : -13, 6.4, -2.7 + i * 1.6], [10, 1.5, 1.5], "d"), cu([s > 0 ? 12 : -13, -0.6, -2.7 + i * 1.6], [1.3, 8, 1.3], "t")], [0, s * a, 0])); });
  return b;
}
function bug(n, w, tint) {
  const b = [bone("root", null, [0, 0, 0])];
  for (let i = 0; i < n; i++) { const s = w * (1 - Math.abs(i - 1) / (n + 1)); b.push(bone(i ? `seg${i}` : "head", "root", [0, 1, i * 3 - n * 1.5], [box(0, 0, i * 3 - n * 1.5, s, s * 0.7, 3.2, i % 2 ? "m" : "d"), box(0, s * 0.7, i * 3 - n * 1.5, 0.8, tint ? 1 : 2.4, 1.6, "t"), ...(i ? [] : eyes(-n * 1.5 - 1.6, s * 0.3, s * 0.25, 0.9, 0.9))])); }
  return b;
}
function fish({ L = 9, H = 4, W = 2.4, fin = 3, spikes, beak, back = 3 } = {}) {
  const y = 2; const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, y, 0], [box(0, y, 0, W, H, L), box(0, y + H, 0, 0.6, back, L * 0.5, "t"), box(-W / 2, y + H / 2, 0, 0.4, 0.8, L * 0.6, "e"), box(W / 2, y + H / 2, 0, 0.4, 0.8, L * 0.6, "e")]),
    bone("head", "body", [0, y + H / 2, -L / 2], [box(0, y + 0.3, -L / 2 - 1.2, W * 0.9, H * 0.85, 2.6, "m"), box(-W * 0.46, y + H * 0.5, -L / 2 - 1.6, 0.4, 1.1, 1.1, "e"), box(W * 0.46, y + H * 0.5, -L / 2 - 1.6, 0.4, 1.1, 1.1, "e"), ...(beak ? [box(0, y + 0.4, -L / 2 - 2.5 - beak / 2, W * 0.5, H * 0.35, beak, "t")] : [])]),
    bone("tail", "body", [0, y + H / 2, L / 2], [cu([-0.4, y - 0.5, L / 2], [0.8, H + 1, fin + 1], "t")]), bone("wing_r", "body", [-W / 2, y + 1, -1], [cu([-W / 2 - 2.5, y + 0.6, -2], [2.5, 0.6, 2.5], "t")]), bone("wing_l", "body", [W / 2, y + 1, -1], [cu([W / 2, y + 0.6, -2], [2.5, 0.6, 2.5], "t")])];
  if (spikes) for (const [x, yy, z] of [[0, 1, 0], [-1, 0, 0], [1, 0, 0], [-0.7, 0.7, 0.5], [0.7, 0.7, -0.5], [0, -1, 0]]) b[1].cubes.push(box(x * (W / 2 + 1), y + H / 2 + yy * (H / 2 + 1) - 0.5, z * L * 0.4, x && !yy ? 2.4 : 0.9, yy ? 2.4 : 0.9, 0.9, "t"));
  return b;
}
function squid() { const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 12, 0], [box(0, 9, 0, 10, 13, 10), box(0, 20, 0, 7, 3, 7, "m"), box(0, 12, -4.8, 7, 1, 0.8, "t"), ...eyes(-5, 13.5, 2.8, 2, 2)])]; for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4, x = Math.sin(t) * 3.6, z = -Math.cos(t) * 3.6; b.push(bone(`tent${i}`, "body", [x, 9, z], [box(x, 0, z, 1.6, 9, 1.6, i % 2 ? "t" : "d")], [Math.round(Math.cos(t) * -14 * 10) / 10, 0, Math.round(Math.sin(t) * 14 * 10) / 10])); } return b; }
function blob(kind) { const s = 14; return [bone("root", null, [0, 0, 0]), bone("blob", "root", [0, 0, 0], [box(0, 0, 0, s, s, s), ...eyes(-s / 2, s * 0.58, 3.4, 3, 2.4), ...(kind === "magma" ? [3, 7, 11].map((y) => box(0, y, 0, s + 0.6, 1, s + 0.6, "e")) : kind === "slime" ? [box(0, 1, 0, s + 2.4, 2, s + 2.4, "t"), box(0, s, 0, 8, 1.6, 8, "t"), box(2, 4.4, -s / 2 - 0.1, 2, 1.4, 0.4, "e")] : [box(-4, s, 3, 3, 4, 3, "t"), box(3, s, -2, 4, 6, 3, "t"), box(4, s, 4, 2, 3, 2, "e"), box(-3, s, -4, 2, 2.4, 2, "e")])])]; }
function winged({ W, H, L, leg = 0, hd, beak, ears, wing, ww = 5, tail = 4, crest, y = leg, two, comb } = {}) {
  const T = y + H, b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, y, 0], [box(0, y, 0, W, H, L), box(0, y + H * 0.4, -L / 2, W * 0.6, H * 0.4, 0.6, "m")]),
    bone("head", "body", [0, T, -L / 2], [cu([-hd / 2, T - 1, -L / 2 - hd / 2], [hd, hd, hd]), ...eyes(-L / 2 - hd / 2, T - 1 + hd * 0.5, hd * 0.28, hd * 0.22), ...(beak ? [box(0, T - 1 + hd * 0.15, -L / 2 - hd / 2 - beak / 2, 1.8, 1.4, beak, "t")] : []), ...(ears ? [box(-hd * 0.35, T - 1 + hd, -L / 2, 1.8, ears, 0.8, "t"), box(hd * 0.35, T - 1 + hd, -L / 2, 1.8, ears, 0.8, "t")] : []), ...(crest ? [box(0, T - 1 + hd, -L / 2, 0.8, crest, 3, "t")] : []), ...(comb ? [box(0, T - 1 + hd, -L / 2 - 0.5, 1, 1.6, 2.6, "e")] : [])])];
  for (const [n, s] of [["wing_r", -1], ["wing_l", 1]]) { b.push(bone(n, "body", [s * W / 2, T - 1, 0], [cu([s > 0 ? W / 2 : -W / 2 - wing, T - 1.4, -ww / 2], [wing, 0.8, ww], "t")])); if (two) b.push(bone(n + "2", n, [s * (W / 2 + wing), T - 1, 0], [cu([s > 0 ? W / 2 + wing : -W / 2 - wing * 1.9, T - 1.3, -ww / 2 + 0.6], [wing * 0.9, 0.6, ww - 1.4], "m")])); }
  if (tail) b.push(bone("tail", "body", [0, y + 2, L / 2], [cu([-W * 0.3, y + 1, L / 2], [W * 0.6, 1, tail], "t")]));
  if (leg) for (const [n, s] of [["leg_a", -1], ["leg_b", 1]]) b.push(bone(n, "root", [s * W / 4, leg, 0], [box(s * W / 4, 0, 0, 1, leg, 1, "t"), box(s * W / 4, 0, -1, 2, 0.5, 2.4, "t")]));
  return b;
}
function guardian(elder) { const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 8, 0], [box(0, 2, 0, 12, 12, 14), box(0, 3.5, 0, 14, 9, 10, "m"), box(0, 5.5, -7.2, 5, 5, 0.6, "e"), box(0, 7, -7.5, 1.6, 2, 0.6, "d")]), bone("tail", "body", [0, 8, 7], [box(0, 6, 10, 4, 4, 6), box(0, 7, 15, 2.4, 2.4, 5, "m"), box(0, 5, 18, 0.8, 7, 4, "t")])]; const n = elder ? 5 : 3.4; for (const [x, y, z] of [[0, 1, 0], [0, -1, 0], [-1, 0, 0], [1, 0, 0], [-0.7, 0.8, -0.6], [0.7, 0.8, -0.6], [-0.7, 0.8, 0.6], [0.7, 0.8, 0.6], [-0.7, -0.7, -0.6], [0.7, -0.7, 0.6]]) b[1].cubes.push(box(x * (6 + n / 2), 8 + y * (6 + n / 2) - (y ? n / 2 : 0.7), z * 7, y ? 1.3 : n, y ? n : 1.3, 1.3, "t")); return b; }
function blaze() { const b = [bone("root", null, [0, 0, 0]), bone("head", "root", [0, 22, 0], [box(0, 20, 0, 8, 8, 8), ...eyes(-4, 24, 2, 2, 1.2), box(0, 28, 0, 5, 1.4, 5, "t"), box(0, 12, 0, 3, 9, 3, "e")])]; [[9, 14, 0], [6.5, 7, 45], [4, 0, 0]].forEach(([r, y, a], i) => { const k = bone(`spin${i}`, "root", [0, 0, 0], []); for (let j = 0; j < 4; j++) { const t = (a + j * 90) * Math.PI / 180; k.cubes.push(box(Math.cos(t) * r, y, Math.sin(t) * r, 2, 8, 2, j % 2 ? "t" : "m")); } b.push(k); }); return b; }
function breeze() { return [bone("root", null, [0, 0, 0]), bone("head", "root", [0, 20, 0], [box(0, 20, 0, 8, 8, 8), ...eyes(-4, 24, 2, 2, 1.6), box(0, 28, 0, 9, 1.4, 9, "t")]), bone("spin0", "root", [0, 0, 0], [0, 1, 2, 3].map((j) => box(Math.cos(j * 1.57) * 5, 11, Math.sin(j * 1.57) * 5, 1.6, 8, 1.6, "m"))), bone("spin1", "root", [0, 0, 0], [box(0, 8, 0, 13, 2.4, 13, "t"), box(0, 5, 0, 10, 2.4, 10, "d")]), bone("spin2", "root", [0, 0, 0], [box(0, 2, 0, 7, 2.4, 7, "t"), box(0, 0, 0, 4, 1.8, 4, "e")])]; }
function shulker() { return [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 0, 0], [box(0, 0, 0, 16, 7, 16), box(0, 6, 0, 16.6, 1.4, 16.6, "t")]), bone("head", "root", [0, 8, 0], [box(0, 7, 0, 7, 6, 7, "m"), ...eyes(-3.5, 9.5, 1.7, 1.8, 1.4)]), bone("lid", "root", [0, 12, 0], [box(0, 12, 0, 16, 8, 16), box(0, 20, 0, 9, 1.2, 9, "t"), box(0, 12, 0, 16.6, 1.2, 16.6, "e")])]; }
function nautilus(z) { const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 6, 2], [box(0, 2, 3, 9, 13, 12, "t"), box(0, 4, 3, 10, 9, 8, "m"), box(0, 8, 4, 10.6, 2, 3, "e"), ...(z ? [box(-3, 15, 3, 1.4, 5, 1.4, "e"), box(2, 15, 5, 1.4, 4, 1.4, "e"), box(3, 14, 0, 1.4, 4, 1.4, "e")] : [])]), bone("head", "body", [0, 6, -3], [box(0, 2, -6, 7, 7, 7), box(-3.6, 6, -7, 0.5, 2, 2, "e"), box(3.6, 6, -7, 0.5, 2, 2, "e")])]; for (let i = 0; i < 5; i++) b.push(bone(`tent${i}`, "head", [(i - 2) * 1.5, 4, -9], [cu([(i - 2) * 1.5 - 0.5, 3 + (i % 2) * 2, -14], [1, 1, 5], "d")])); return b; }
function dragon() { const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 12, 0], [box(0, 9, 0, 12, 11, 26), ...[-9, -3, 3, 9].map((z) => box(0, 20, z, 1.6, 4, 3.4, "t")), box(0, 8.6, 0, 7, 1, 22, "e")]),
  bone("head", "body", [0, 18, -13], [box(0, 15, -17, 6, 6, 9), box(0, 16, -25, 9, 8, 9, "d"), box(0, 16, -32, 7, 4, 7, "m"), box(-3, 24, -23, 1.4, 5, 1.4, "t"), box(3, 24, -23, 1.4, 5, 1.4, "t"), ...eyes(-29.6, 20.6, 2.6, 2.2, 1.6)]), bone("tail", "body", [0, 16, 13], [box(0, 13, 19, 6, 6, 13), box(0, 19, 19, 1.4, 3, 8, "t")]), bone("tail2", "tail", [0, 16, 25], [box(0, 14, 31, 4, 4, 13), box(0, 14.5, 39, 8, 2, 5, "t")])];
  for (const [n, s] of [["wing_r", -1], ["wing_l", 1]]) b.push(bone(n, "body", [s * 6, 19, -4], [cu([s > 0 ? 6 : -26, 18.5, -8], [20, 2.4, 2.4], "m"), cu([s > 0 ? 6 : -26, 19, -6], [20, 0.6, 18], "t")]), bone(n + "2", n, [s * 26, 19, -4], [cu([s > 0 ? 26 : -46, 18.7, -8], [20, 1.8, 1.8], "m"), cu([s > 0 ? 26 : -46, 19, -6.5], [20, 0.5, 14], "t")]));
  for (const [n, x, z] of [["leg_a", -5, -8], ["leg_b", 5, -8], ["leg_b2", -5, 9], ["leg_a2", 5, 9]]) b.push(bone(n, "root", [x, 11, z], [box(x, 1, z, 4, 11, 4), box(x, 0, z - 1.6, 5, 2, 6, "t")])); return b; }
function crawler({ W = 8, H = 4, L = 11, hd = [8, 5, 5], gill, shell, tail = 8, fin, ball, y = 1.5 } = {}) { const T = y + H, z0 = -L / 2, b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, y, 0], [box(0, y, 0, W, H, L), ...(fin ? [box(0, T, 1, 0.8, 1.6, L * 0.7, "t")] : []), ...(shell ? [box(0, T - 1.5, 0.5, W + 2, shell, L + 1, "t"), box(0, T - 1.5 + shell, 0.5, W * 0.6, 1.4, L * 0.6, "m"), box(0, T - 0.6, 0.5, W + 2.5, 0.8, L + 1.5, "e")] : [])]), bone("head", "body", [0, y + 1, z0], [cu([-hd[0] / 2, y + 0.4, z0 - hd[2]], hd), ...eyes(z0 - hd[2], y + hd[1] * 0.6, hd[0] * 0.32, 1.2), ...(gill ? [-1, 1].flatMap((s) => [0, 1, 2].map((i) => box(s * (hd[0] / 2 + 1.4), y + 1 + i * 1.7, z0 - 1.4, 3, 0.8, 0.8, "e"))) : []), ...(ball ? [box(-hd[0] / 2, T, z0 - 1, 1, 3, 1.6, "t"), box(hd[0] / 2, T, z0 - 1, 1, 3, 1.6, "t")] : [])])]; if (tail) b.push(bone("tail", "body", [0, y + 2, L / 2], [cu([-0.6, y + 0.4, L / 2], [1.2, H * 0.8, tail], "t")])); for (const [n, sx, sz] of [["leg_a", -1, -1], ["leg_b", 1, -1], ["leg_b2", -1, 1], ["leg_a2", 1, 1]]) b.push(bone(n, "root", [sx * W / 2, y + 1, sz * L * 0.32], [box(sx * (W / 2 + 0.8), 0, sz * L * 0.32, 2.6, y + 1.4, 2.6, "d")])); return b; }
function frog() { return [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 1, 0], [box(0, 1, 0, 7, 4, 9), box(0, 1.5, -4.7, 5, 1.5, 0.6, "e")]), bone("head", "body", [0, 5, 4], [box(0, 5, 0, 7.4, 2.4, 9, "m"), box(-2.8, 7, -2, 2.2, 2.2, 2.2, "t"), box(2.8, 7, -2, 2.2, 2.2, 2.2, "t"), box(-2.8, 7.4, -3.2, 1.2, 1.2, 0.5, "e"), box(2.8, 7.4, -3.2, 1.2, 1.2, 0.5, "e")]), bone("leg_a", "root", [-4, 2, -3], [box(-4.4, 0, -3, 2, 3, 2.4)]), bone("leg_b", "root", [4, 2, -3], [box(4.4, 0, -3, 2, 3, 2.4)]), bone("leg_b2", "root", [-4, 2, 3], [box(-4.8, 0, 3, 2.6, 3.4, 4.6, "t")]), bone("leg_a2", "root", [4, 2, 3], [box(4.8, 0, 3, 2.6, 3.4, 4.6, "t")])]; }
const hornsUp = (l, m = "m") => ({ ex, ey, hz }) => [box(-ex + 0.6, ey - 0.5, hz, 1.2, l, 1.2, m), box(ex - 0.6, ey - 0.5, hz, 1.2, l, 1.2, m)];
const tusks = (n) => ({ ex, hy, hz, hd }) => [box(-ex, hy, hz - hd[2] * 0.4, 1.4, n, 1.4, "e"), box(ex, hy, hz - hd[2] * 0.4, 1.4, n, 1.4, "e")];
const on = (n, f) => (c) => [[n, f(c)]];
const horse = (o = {}) => quad({ W: 10, H: 10, L: 20, leg: 11, lw: 3.6, hd: [6, 6, 10], neck: 7, lift: 2, snout: [4.6, 4, 3], ears: [1.6, 3], tail: 11, tw: 2.4, tailUp: -55, mane: true, ...o });
const llama = (o) => quad({ W: 11, H: 10, L: 17, leg: 11, hd: [7, 7, 6], neck: 9, lift: 1, snout: [4, 3.4, 3], ears: [2, 3.4], tail: 3, wool: 1, ...o });
const camel = (o) => quad({ W: 14, H: 12, L: 24, leg: 17, lw: 4.6, hd: [7, 8, 9], neck: 9, lift: 0, snout: [5, 4.6, 4], ears: [2, 2], tail: 9, tailUp: -70, hump: 6, ...o });
const hog = (o) => quad({ W: 14, H: 13, L: 22, leg: 8, lw: 5.4, hd: [12, 7, 14], lift: -4, ears: [3, 2], tail: 0, mane: true, horns: tusks(9), ...o });
const hood = on("head", ({ T, hd, hh }) => [box(0, T + hh - 1.5, 0.6, hd + 1.6, 3, hd + 1.6, "t"), box(0, T, hd / 2 + 0.4, hd + 1.2, hh, 1.2, "t")]);
const villagerHead = { hd: 8, hh: 10, face: 2, arms: "cross", robe: 9 };

export const MODELS = {
  zombie: humanoid({ arms: "front", extra: on("head", ({ T }) => [box(0, T + 1, -4.1, 4, 1, 0.5, "e"), box(2, T + 8, 1, 3, 1, 4, "t")]) }),
  zombie_villager_v2: humanoid({ arms: "front", hh: 10, face: 2, robe: 6 }),
  husk: humanoid({ arms: "front", extra: ({ T, leg }) => [["head", [box(0, T + 5.8, 0, 8.6, 1.4, 8.6, "t"), box(0, T + 1.4, 0, 8.6, 1.2, 8.6, "t")]], ["body", [box(0, leg + 2, 0, 8.6, 1.4, 4.6, "t")]]] }),
  drowned: humanoid({ wp: "trident", extra: on("head", ({ T }) => [box(-3, T + 7, 0, 2, 4, 1, "t"), box(3, T + 7, 2, 1, 3, 1, "t"), box(0, T - 3, 3.6, 7, 9, 1, "t")]) }),
  frostbite: humanoid({ arms: "front", extra: ({ T, ax }) => [["head", [box(-2, T + 8, 0, 1.4, 5, 1.4, "e"), box(1, T + 8, 1, 1.4, 7, 1.4, "e"), box(3, T + 8, -1, 1.2, 3, 1.2, "e")]], ["arm_l", [box(ax, T - 13, 0, 5, 3, 5, "t")]], ["arm_r", [box(-ax, T - 13, 0, 5, 3, 5, "t")]]] }),
  zombie_pigman: humanoid({ wp: "sword", extra: on("head", ({ T }) => [box(0, T + 2, -4.6, 4, 3, 1.4, "t"), box(-5, T + 3, 0, 1, 5, 3, "t")]) }),
  skeleton: humanoid({ limb: 2, wp: "bow", w: 7, extra: on("body", ({ leg }) => [3, 5.5, 8].map((y) => box(0, leg + y, -0.2, 7.6, 0.8, 4.6, "t"))) }),
  stray: humanoid({ limb: 2.2, wp: "bow", w: 7, robe: 3, extra: hood }),
  bogged: humanoid({ limb: 2, wp: "bow", w: 7, extra: on("head", ({ T }) => [box(-2, T + 8, 1, 1, 2, 1, "m"), box(-2, T + 10, 1, 4, 1.4, 4, "t"), box(2.4, T + 8, -1, 1, 1, 1, "m"), box(2.4, T + 9, -1, 3, 1.2, 3, "e")]) }),
  parched: humanoid({ limb: 2, wp: "bow", w: 7, extra: on("head", ({ T }) => [box(0, T + 5.4, 0, 9, 3, 9, "t"), box(0, T - 2, 4.6, 6, 9, 0.8, "t")]) }),
  wither_skeleton: humanoid({ limb: 2.2, leg: 14, wp: "sword", w: 8, extra: on("head", ({ T }) => [box(-3.4, T + 8, 0, 1, 3, 1, "t"), box(0, T + 8, 0, 1, 4, 1, "t"), box(3.4, T + 8, 0, 1, 3, 1, "t")]) }),
  piglin: humanoid({ wp: "xbow", hd: 9, extra: on("head", ({ T }) => [box(0, T + 1.4, -5, 4.4, 4, 1.4, "t"), box(-5.2, T + 2, 0, 1, 5, 4, "t"), box(5.2, T + 2, 0, 1, 5, 4, "t")]) }),
  piglin_brute: humanoid({ wp: "axe", hd: 9, w: 10, limb: 4.6, extra: ({ T, leg }) => [["head", [box(0, T + 1.4, -5, 4.4, 4, 1.4, "t"), box(-2.6, T + 0.6, -5.4, 1, 3, 1, "e"), box(2.6, T + 0.6, -5.4, 1, 3, 1, "e")]], ["body", [box(0, leg + 6, 0, 11.4, 5, 6, "t")]]] }),
  pillager: humanoid({ hh: 10, face: 2, wp: "xbow" }), vindicator: humanoid({ hh: 10, face: 2, wp: "axe", extra: on("body", ({ leg }) => [box(0, leg - 1, 0, 8.8, 5, 4.8, "t")]) }),
  evocation_illager: humanoid({ hh: 10, face: 2, robe: 10, extra: on("head", ({ T }) => [box(0, T + 10, 0, 5, 2, 5, "e")]) }),
  witch: humanoid({ ...villagerHead, extra: on("head", ({ T }) => [box(0, T + 9, 0, 13, 1.4, 13, "t"), box(0, T + 10, 0, 8, 3, 8, "m"), box(0.8, T + 13, 0.6, 5, 3, 5, "m"), box(1.8, T + 16, 1.4, 2, 3, 2, "e")]) }),
  villager_v2: humanoid(villagerHead), wandering_trader: humanoid({ ...villagerHead, extra: hood }),
  vex: [...humanoid({ hd: 6, leg: 3, torso: 6, w: 4, limb: 2, wp: "sword" }), bone("wing_r", "body", [-1, 8, 2], [cu([-9, 5, 2], [8, 6, 0.6], "t")]), bone("wing_l", "body", [1, 8, 2], [cu([1, 5, 2], [8, 6, 0.6], "t")])],
  allay: [...humanoid({ hd: 6, leg: 2, torso: 5, w: 4, limb: 1.6 }), bone("wing_r", "body", [-1, 6, 2], [cu([-8, 4, 2], [7, 6, 0.6], "e")]), bone("wing_l", "body", [1, 6, 2], [cu([1, 4, 2], [7, 6, 0.6], "e")])],
  creaking: humanoid({ limb: 3, leg: 18, torso: 13, arm: 24, w: 7, hd: 7, extra: on("head", ({ T }) => [box(-4, T + 5, 0, 1.4, 9, 1.4, "t"), box(4, T + 6, 1, 1.4, 11, 1.4, "t"), box(-6, T + 9, 0, 4, 1.2, 1.2, "t"), box(0, T + 7, 0, 1.4, 5, 1.4, "t")]) }),
  iron_golem: humanoid({ w: 18, hd: 8, hh: 10, face: 2, limb: 6, leg: 15, torso: 14, arm: 27, extra: on("body", ({ leg }) => [box(0, leg + 4, 0, 19, 11, 8, "d"), box(-6, leg + 6, -4.2, 2, 8, 0.5, "t"), box(3, leg + 9, -4.2, 6, 1.4, 0.5, "t")]) }),
  snow_golem: [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 0, 0], [box(0, 0, 0, 12, 11, 12), box(0, 11, 0, 10, 9, 10, "m"), box(0, 13, -5.2, 1.4, 1.4, 0.5, "e"), box(0, 16.5, -5.2, 1.4, 1.4, 0.5, "e")]), bone("head", "body", [0, 20, 0], [box(0, 20, 0, 8, 8, 8, "t"), ...eyes(-4, 24, 2, 2, 1.8), box(0, 21.4, -4.1, 5, 1, 0.5, "e"), box(0, 28, 0, 1.6, 2, 1.6, "m")]), bone("arm_r", "body", [-5, 17, 0], [cu([-15, 16, -0.5], [10, 1, 1], "t")]), bone("arm_l", "body", [5, 17, 0], [cu([5, 16, -0.5], [10, 1, 1], "t")])],
  copper_golem: humanoid({ hd: 9, hh: 6, w: 7, limb: 3, leg: 4, torso: 6, face: 1.6, extra: on("head", ({ T }) => [box(0, T + 6, 0, 1, 4, 1, "m"), box(0, T + 10, 0, 3, 3, 3, "e")]) }),
  spider: spider(true), cave_spider: spider(false), silverfish: bug(6, 5), endermite: bug(4, 5, true),
  bee: [...winged({ W: 7, H: 7, L: 10, y: 3, hd: 5, wing: 7, ww: 5, tail: 0 }), bone("tail", "body", [0, 6, 5], [box(0, 5.6, 6, 0.9, 0.9, 3, "e")]), bone("bands", "body", [0, 3, 0], [box(0, 2.8, 0, 7.5, 7.4, 2, "t"), box(0, 2.8, 3.6, 7.5, 7.4, 1.6, "t")])],
  slime: blob("slime"), magma_cube: blob("magma"), sulfur_cube: blob("sulfur"),
  guardian: guardian(false), elder_guardian: guardian(true), shulker: shulker(), blaze: blaze(), breeze: breeze(), ender_dragon: dragon(),
  phantom: winged({ W: 5, H: 3, L: 9, y: 2, hd: 5, wing: 8, ww: 9, two: true, tail: 9 }), bat: winged({ W: 4, H: 6, L: 4, y: 3, hd: 5, wing: 6, ww: 6, two: true, ears: 4, tail: 0 }),
  chicken: winged({ W: 6, H: 6, L: 8, leg: 4, hd: 4.4, wing: 1.2, ww: 6, beak: 2, comb: true, tail: 2 }), parrot: winged({ W: 4, H: 7, L: 4, leg: 2, hd: 4, wing: 1.4, ww: 4, beak: 1.8, crest: 4, tail: 5 }),
  ravager: quad({ W: 14, H: 16, L: 26, leg: 16, lw: 7, hd: [14, 16, 14], lift: -6, snout: [4, 6, 3], tail: 0, horns: ({ ex, hy, hz }) => [box(-ex - 1, hy + 9, hz - 3, 3, 3, 12, "t"), box(ex + 1, hy + 9, hz - 3, 3, 3, 12, "t"), box(-ex - 1, hy + 11, hz - 9, 3, 8, 3, "t"), box(ex + 1, hy + 11, hz - 9, 3, 8, 3, "t")] }),
  hoglin: hog(), zoglin: hog({ extra: ({ T, leg }) => [["body", [-6, -2, 2, 6].map((z) => box(0, leg + 2, z, 14.8, 9, 1.4, "t")).concat(box(0, T, 6, 2, 3, 6, "e"))]] }),
  strider: [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 15, 0], [box(0, 14, 0, 16, 13, 15), box(0, 17, -7.6, 9, 1.2, 0.6, "e"), ...eyes(-7.5, 21, 5.5, 2, 2), ...[-1, 1].flatMap((s) => [16, 20, 24].map((y) => box(s * 11.5, y, 0, 7, 0.8, 0.8, "t")))]), bone("leg_a", "root", [-4, 15, 0], [box(-4, 0, 0, 3.6, 15, 3.6, "m"), box(-4, 0, -1.5, 5, 1.6, 6, "t")]), bone("leg_b", "root", [4, 15, 0], [box(4, 0, 0, 3.6, 15, 3.6, "m"), box(4, 0, -1.5, 5, 1.6, 6, "t")])],
  skeleton_horse: horse({ W: 8, H: 8, lw: 2.2, extra: ({ leg, W }) => [["body", [-6, -2, 2, 6].map((z) => box(0, leg, z, W + 0.8, 8.6, 1.2, "t"))]] }), zombie_horse: horse({ extra: ({ leg, W }) => [["body", [box(-W / 2, leg + 2, -3, 0.8, 5, 6, "t"), box(W / 2, leg + 3, 5, 0.8, 5, 5, "t")]]] }), horse: horse(),
  donkey: horse({ ears: [1.8, 6], leg: 9, neck: 5, tail: 9 }), mule: horse({ ears: [1.8, 5], leg: 10, extra: ({ leg, W }) => [["body", [box(-W / 2 - 1.5, leg + 3, 4, 3, 7, 7, "t"), box(W / 2 + 1.5, leg + 3, 4, 3, 7, 7, "t")]]] }),
  camel: camel(), camel_husk: camel({ extra: ({ leg, W, H }) => [["body", [-8, -1, 8].map((z) => box(0, leg - 0.4, z, W + 0.9, H + 0.8, 2, "t"))]] }),
  llama: llama(), trader_llama: llama({ extra: ({ T, leg }) => [["body", [box(0, T + 0.2, 1, 13, 1.4, 11, "m"), box(-6.6, leg + 3, 1, 1, 8, 11, "m"), box(6.6, leg + 3, 1, 1, 8, 11, "m"), box(0, T + 1.4, 1, 13.4, 0.6, 2, "e")]]] }),
  cow: quad({ W: 12, H: 10, L: 18, leg: 11, lw: 4, hd: [8, 8, 6], lift: 3, snout: [6, 3, 1.4], horns: hornsUp(4), tail: 9, tailUp: -75 }),
  mooshroom: quad({ W: 12, H: 10, L: 18, leg: 11, lw: 4, hd: [8, 8, 6], lift: 3, snout: [6, 3, 1.4], horns: hornsUp(4), tail: 9, tailUp: -75, extra: ({ T }) => [["body", [box(-2, T, -4, 1.4, 3, 1.4, "m"), box(-2, T + 3, -4, 6, 2, 6, "t"), box(3, T, 4, 1.4, 2, 1.4, "m"), box(3, T + 2, 4, 5, 2, 5, "t"), box(3, T + 4, 4, 2, 0.6, 2, "e")]]] }),
  pig: quad({ W: 10, H: 8, L: 16, leg: 6, lw: 4, hd: [8, 8, 8], lift: 2, snout: [4, 3, 1.6], tail: 3, tailUp: 40 }),
  sheep: quad({ W: 7, H: 7, L: 15, leg: 10, lw: 3.6, hd: [6, 6, 8], lift: 3, tail: 0, wool: 4 }),
  rabbit: quad({ W: 5, H: 5, L: 8, leg: 2.4, lw: 2, hd: [4.6, 4.4, 4.6], lift: 2, ears: [1.6, 5.6], tail: 2, tw: 2.4 }),
  goat: quad({ W: 10, H: 11, L: 16, leg: 9, lw: 3, hd: [5, 7, 9], lift: 3, horns: ({ ey, hz }) => [box(-1.6, ey, hz + 2, 1.4, 7, 1.6, "t"), box(1.6, ey, hz + 2, 1.4, 7, 1.6, "t")], tail: 2, extra: ({ hy, hz }) => [["head", [box(0, hy - 4, hz - 2, 1, 4.6, 3, "t")]]] }),
  sniffer: quad({ W: 22, H: 18, L: 32, leg: 7, lw: 6, six: true, hd: [13, 14, 10], lift: -7, snout: [13, 6, 6], ears: [2, 2], tail: 0, extra: ({ T }) => [["body", [box(0, T, 0, 23, 2, 33, "t"), box(-6, T + 2, 5, 3, 3, 3, "e"), box(5, T + 2, -6, 3, 4, 3, "e")]]] }),
  wolf: quad({ W: 6, H: 6, L: 12, leg: 7.5, lw: 2.2, hd: [6, 6, 5], lift: 1, snout: [3, 2.6, 3.4], ears: [2, 2.4], tail: 8, tw: 2.2, tailUp: -30, extra: ({ leg, z0 }) => [["body", [box(0, leg - 0.5, z0 + 2.5, 7.6, 7.4, 6, "m")]]] }),
  cat: quad({ W: 4, H: 5, L: 13, leg: 6, lw: 1.8, hd: [5, 4.4, 5], lift: 2, snout: [2.6, 1.8, 1], ears: [1.4, 1.6], tail: 11, tw: 1.1, tailUp: 55 }),
  ocelot: quad({ W: 4.4, H: 5.4, L: 15, leg: 6.6, lw: 2, hd: [5.4, 4.6, 5], lift: 1, snout: [3, 2, 1.6], ears: [1.4, 1.4], tail: 12, tw: 1.3, tailUp: -20, extra: ({ T }) => [["body", [-5, -1.5, 2, 5.5].map((z) => box(0, T + 0.3, z, 4.8, 0.8, 1.2, "e"))]] }),
  fox: quad({ W: 6, H: 6, L: 11, leg: 5, lw: 2, hd: [8, 6, 6], lift: 1, snout: [3.4, 2, 3], ears: [2, 3], tail: 9, tw: 4.4, tailUp: -12 }),
  panda: quad({ W: 17, H: 14, L: 22, leg: 8, lw: 6, hd: [13, 10, 9], lift: 0, snout: [6, 4, 1.8], ears: [4, 3], tail: 2, tw: 3, extra: ({ leg, z0 }) => [["body", [box(0, leg - 0.4, z0 + 5, 18, 15, 5, "t")]]] }),
  polar_bear: quad({ W: 14, H: 13, L: 25, leg: 10, lw: 5, hd: [7.4, 7, 8], lift: -2, snout: [5, 3, 3.4], ears: [2, 1.6], tail: 2, tw: 3, extra: ({ T }) => [["body", [-6, -1, 4].map((z) => box(0, T + 0.4, z, 1.6, 4, 2, "e"))]] }),
  armadillo: crawler({ W: 7, H: 6, L: 11, y: 2.4, hd: [4, 4, 5], shell: 4, ball: true, tail: 5 }), axolotl: crawler({ gill: true, fin: true, tail: 9, y: 1 }), turtle: crawler({ W: 15, H: 3, L: 17, hd: [6, 5, 6], shell: 4.5, tail: 0, y: 1 }),
  frog: frog(), tadpole: fish({ L: 4, H: 3, W: 3.4, fin: 6, back: 0.5 }), cod: fish({ L: 9, H: 4, W: 2.2 }), salmon: fish({ L: 14, H: 5, W: 3, fin: 5, back: 2 }), tropicalfish: fish({ L: 6, H: 6, W: 2, fin: 4, back: 5 }), pufferfish: fish({ L: 7, H: 7, W: 7, fin: 2, spikes: true, back: 1 }), dolphin: fish({ L: 17, H: 7, W: 7, fin: 7, beak: 5, back: 5 }),
  squid: squid(), glow_squid: squid(), nautilus: nautilus(false), zombie_nautilus: nautilus(true),
};

// ───────── Diseños propios para las criaturas más icónicas ─────────
const orb = (x, y, z, r, m) => [box(x, y, z, r, r, r, m), box(x, y + r * 0.2, z, r * 1.25, r * 0.6, r * 0.6, "m")];
// Brote detonante: un capullo con espinas y brasa interior sobre tres raíces.
const pod = () => [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 7, 0], [box(0, 7, 0, 10, 11, 10), box(0, 10, 0, 11, 1.2, 11, "e"), box(0, 14, 0, 11, 1.2, 11, "e"), ...[-1, 1].flatMap((s) => [box(s * 6.5, 11, 0, 4, 1.4, 1.4, "t"), box(0, 12, s * 6.5, 1.4, 1.4, 4, "t")])]),
  bone("head", "body", [0, 18, 0], [box(0, 18, 0, 6, 3, 6, "m"), box(0, 21, 0, 2, 4, 2, "e"), ...[[-3.5, 0], [3.5, 0], [0, -3.5], [0, 3.5]].map(([x, z]) => box(x, 18, z, 2, 6, 2, "t")), box(0, 19, -3.2, 4, 0.8, 0.5, "e")]),
  bone("leg_a", "root", [-4, 7, -3], [box(-4, 0, -3, 2.4, 8, 2.4, "t")]), bone("leg_b", "root", [4, 7, -3], [box(4, 0, -3, 2.4, 8, 2.4, "t")]), bone("leg_a2", "root", [0, 7, 4], [box(0, 0, 4, 2.4, 8, 2.4, "t")])];
// Farol llorón: linterna flotante con aro y cintas.
const lantern = (calm) => { const b = [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 14, 0], [box(0, 14, 0, 14, 13, 14), box(0, 16, 0, 9, 9, 15, "e"), box(0, 27, 0, 18, 2, 18, "t"), box(0, 29, 0, 11, 3, 11, "m"), box(0, 12, 0, 17, 2, 17, "t"), ...(calm ? [box(0, 32, 0, 4, 5, 1, "e"), box(0, 32, 0, 1, 5, 4, "e")] : [box(-5, 32, 0, 1.6, 6, 1.6, "m"), box(5, 32, 0, 1.6, 6, 1.6, "m")])]), bone("spin1", "root", [0, 0, 0], [[0, -13], [0, 13], [-13, 0], [13, 0]].map(([x, z]) => box(x, 19, z, 3, 3, 3, calm ? "e" : "t")))]; for (let i = 0; i < 6; i++) { const t = i * Math.PI / 3, x = Math.sin(t) * 6, z = Math.cos(t) * 6; b.push(bone(`tent${i}`, "body", [x, 12, z], [box(x, 1 + (i % 2) * 3, z, 1.4, 11 - (i % 2) * 3, 1.4, i % 2 ? "t" : "d")])); } return b; };
// Coloso resonante: monolito astado con un diapasón luminoso en el pecho.
const colossus = () => humanoid({ w: 15, hd: 9, hh: 9, limb: 6, leg: 13, torso: 17, arm: 23, extra: ({ T, leg, ax }) => [["head", [box(0, T + 9, 0, 3, 5, 3, "t"), box(-5, T + 7, 0, 3, 1.6, 1.6, "t"), box(5, T + 7, 0, 3, 1.6, 1.6, "t"), box(-6.5, T + 7, 0, 1.6, 8, 1.6, "t"), box(6.5, T + 7, 0, 1.6, 8, 1.6, "t"), box(0, T + 14, 0, 1.6, 3, 1.6, "e")]], ["body", [box(-3, leg + 7, -2.4, 1.4, 9, 0.8, "e"), box(3, leg + 7, -2.4, 1.4, 9, 0.8, "e"), box(0, leg + 6, -2.4, 7.4, 1.4, 0.8, "e"), box(0, leg + 5, 4, 10, 13, 5, "m")]], ["arm_r", [box(-ax, T - 23, 0, 8, 5, 8, "t")]], ["arm_l", [box(ax, T - 23, 0, 8, 5, 8, "t")]]] });
// Caminante del velo: figura altísima encapuchada, un solo ojo vertical y jirones.
const stalker = () => humanoid({ limb: 2, leg: 24, torso: 13, arm: 22, w: 7, hd: 7, robe: 14, extra: ({ T, hd, ax }) => [["head", [box(0, T - 1, 0.8, hd + 2, hd + 2, hd + 1, "t"), box(0, T, -4.2, 5.4, 6, 0.8, "d"), box(0, T + 1.4, -4.8, 1.4, 4, 0.5, "e"), box(0, T + 8, 2, 4, 3, 4, "m")]], ["arm_r", [box(-ax, T - 14, 1.4, 3, 9, 0.8, "t")]], ["arm_l", [box(ax, T - 14, 1.4, 3, 9, 0.8, "t")]]] });
// Tríada: un cráneo coronado con dos orbes en órbita y columna de huesos.
const triad = () => [bone("root", null, [0, 0, 0]), bone("body", "root", [0, 20, 0], [box(0, 8, 0, 3, 14, 3), ...[[19, 12], [16, 10], [13, 7], [10, 4]].map(([y, w]) => box(0, y, 0, w, 1.6, 4, "t")), box(0, 9, -1.8, 1, 12, 0.5, "e")]), bone("head", "body", [0, 23, 0], [box(0, 23, 0, 10, 9, 10), ...eyes(-5, 27, 2.6, 2.4, 1.6), box(0, 32, 0, 11, 1.6, 11, "t"), ...[-4.6, 0, 4.6].map((x) => box(x, 33, -4.6, 1.6, x ? 3 : 5, 1.6, "e")), ...[-4.6, 4.6].map((x) => box(x, 33, 4.6, 1.6, 4, 1.6, "t"))]), bone("spin1", "root", [0, 0, 0], [...orb(-14, 24, 0, 5, "e"), ...orb(14, 24, 0, 5, "e")]), bone("tail", "body", [0, 8, 0], [box(0, 0, 0, 2, 9, 2, "m")], [25, 0, 0])];
Object.assign(MODELS, { creeper: pod(), ghast: lantern(false), happy_ghast: lantern(true), warden: colossus(), enderman: stalker(), wither: triad() });
// Escala manual para siluetas muy alargadas; el resto se ajusta a la altura de su caja de colisión.
export const FIT = { ender_dragon: 0.95, elder_guardian: 1.5, guardian: 0.75, spider: 1, cave_spider: 0.65, phantom: 1, bat: 0.7, bee: 0.8, turtle: 1, sniffer: 1, ravager: 1, happy_ghast: 1, ghast: 1, squid: 0.7, glow_squid: 0.7, dolphin: 1, axolotl: 1, frog: 1, silverfish: 1, endermite: 1, salmon: 1, cod: 1, tropicalfish: 0.9, tadpole: 1, pufferfish: 0.9, allay: 0.7, vex: 0.8, blaze: 1, breeze: 1, nautilus: 0.9, zombie_nautilus: 0.9 };
