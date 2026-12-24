// Lenguaje visual compartido: glifos, barras y placas. (glifos.js lo genera tools/build.mjs)
import { CODE } from "./glifos.js";
import { MOBS, RANKS, rankOf } from "./mobs.js";
export const g = (n) => String.fromCharCode(CODE[n]);
export const I = (n) => `textures/umbral/i/${n}`;
export const portrait = (t) => `textures/umbral/retratos/${t}`;
/** Barra con remates. kind: "vida" cambia de color según lo que quede. */
export function bar(v, max, n = 10, kind = "vida") {
  const f = Math.max(0, Math.min(1, v / max)), k = f <= 0 ? 0 : Math.max(1, Math.round(f * n));
  const c = kind !== "vida" ? kind : f > 0.5 ? "vio" : f > 0.2 ? "amb" : "roj";
  return "§r§f" + g("capI") + g("b_" + c).repeat(k) + g("b_vac").repeat(n - k) + g("capD");
}
/** Placa flotante de una sombra. modo: 0 completa · 1 compacta · 2 oculta */
export function plate(rec, name, hp, max, dmg, mode = 0) {
  if (mode === 2) return "";
  const r = rankOf(rec.l), k = RANKS[r];
  const top = `§f${g("ornI")} ${g("rango" + r)} ${k.c}§l${name}§r§f ${g("ornD")}`, life = bar(hp, max);
  if (mode === 1) return `${top}\n${life}`;
  return `${top}\n§8« ${k.c}${k.n}§8 »  §f${g("nivel")}§dNv.${rec.l}\n${life}\n§f${g("vida")}§c${Math.ceil(hp)}§8/§7${Math.round(max)}   §f${g("dano")}§f${dmg.toFixed(1)}`;
}
