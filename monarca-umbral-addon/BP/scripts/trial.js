// Prueba del Despertar: tres oleadas que desbloquean la clase de invocador.
import { world, system, Difficulty } from "@minecraft/server";
import { ok, alive, attempt, dist, eff, freeSpot, burst, mid, sound, hpOf } from "./util.js";
import { getP, save, maxMana } from "./player.js";

const WAVES = [
  ["zombie", "zombie", "zombie", "husk"],
  ["skeleton", "skeleton", "stray", "spider", "zombie"],
  ["wither_skeleton", "wither_skeleton", "vindicator"],
];
const running = new Map(); // idJugador → { wave, mobs, next, at, dim }
export const inTrial = (id) => running.has(id);

export function startTrial(pl) {
  const p = getP(pl);
  if (p.cls || running.has(pl.id)) return;
  if (p.lvl < 10) return pl.sendMessage("§5[Sistema]§c Necesitas nivel 10.");
  if (world.getDifficulty() === Difficulty.Peaceful) return pl.sendMessage("§5[Sistema]§c La prueba no puede hacerse en dificultad Pacífica.");
  running.set(pl.id, { wave: -1, mobs: [], next: system.currentTick + 60, at: { ...pl.location }, dim: pl.dimension.id });
  pl.onScreenDisplay.setTitle("§5§lPRUEBA DEL DESPERTAR", { subtitle: "§7Sobrevive a tres oleadas. No te alejes.", fadeInDuration: 5, stayDuration: 50, fadeOutDuration: 10 });
  sound(pl.dimension, "mob.wither.ambient", pl.location, 1, 0.6);
}
export function awaken(pl) {
  const p = getP(pl); p.cls = 1; p.mana = maxMana(p); save(pl);
  pl.onScreenDisplay.setTitle("§5§lHAS DESPERTADO", { subtitle: "§dInvocador Umbral", fadeInDuration: 10, stayDuration: 60, fadeOutDuration: 20 });
  pl.sendMessage("§5[Sistema]§r Nueva clase: §dInvocador Umbral§r. Derrota enemigos y usa el §5Sello de Extracción§r cerca de sus ecos para hacerlos surgir.");
  burst(pl.dimension, mid(pl), "7a20ff"); sound(pl.dimension, "random.totem", pl.location);
}
export function failTrial(id, msg) {
  const r = running.get(id); if (!r) return; running.delete(id);
  for (const m of r.mobs) if (ok(m)) attempt(() => m.remove());
  world.getAllPlayers().find((p) => p.id === id)?.sendMessage(`§5[Sistema]§c Prueba fallida: ${msg}. Puedes intentarlo de nuevo.`);
}
export function initTrial() {
  system.runInterval(() => {
    for (const [id, r] of [...running]) {
      const pl = world.getAllPlayers().find((p) => p.id === id);
      if (!pl) { failTrial(id, "saliste"); continue; }
      if (!alive(pl)) { failTrial(id, "caíste en combate"); continue; }
      if (pl.dimension.id !== r.dim || dist(pl.location, r.at) > 40) { failTrial(id, "abandonaste la zona"); continue; }
      if (r.next) {
        if (system.currentTick < r.next) continue;
        r.next = 0; r.wave++;
        for (const t of WAVES[r.wave]) attempt(() => {
          const m = pl.dimension.spawnEntity(`minecraft:${t}`, freeSpot(pl.dimension, { x: pl.location.x + (Math.random() - 0.5) * 8, y: pl.location.y, z: pl.location.z + (Math.random() - 0.5) * 8 }));
          m.addTag("umbral_prueba"); m.nameTag = "§5Heraldo del Umbral"; eff(m, "fire_resistance", 600, 0, false); r.mobs.push(m); burst(m.dimension, mid(m), "7a20ff");
        });
        if (!r.mobs.length) { failTrial(id, "no hay espacio para los heraldos"); continue; }
        pl.onScreenDisplay.setTitle(`§dOleada ${r.wave + 1}/3`, { fadeInDuration: 2, stayDuration: 25, fadeOutDuration: 5 });
        continue;
      }
      r.mobs = r.mobs.filter((m) => ok(m) && (hpOf(m)?.currentValue ?? 0) > 0);
      if (r.mobs.length) continue;
      if (r.wave >= WAVES.length - 1) { running.delete(id); awaken(pl); } else r.next = system.currentTick + 60;
    }
  }, 10);
}
