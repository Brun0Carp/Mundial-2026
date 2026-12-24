import { world, system, ItemStack } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { FORMAS } from "./formas.js";
import { HABILIDADES, alGolpearHuevo } from "./habilidades.js";

/** Muertes necesarias para desbloquear cada mob. */
const MUERTES = 5;
const CRISTAL = "formas:cristal";
const GARRA = "formas:garra";

const porId = new Map(FORMAS.map((f) => [f.id, f]));
/** Fin de la espera de cada habilidad: "jugador:forma" -> tick */
const esperas = new Map();

const formaDe = (jugador) => porId.get(jugador.getDynamicProperty("formas:actual"));
const muertesDe = (jugador, forma) => jugador.getDynamicProperty(`formas:k_${forma.id}`) ?? 0;

// ---------- Contar muertes ----------
world.afterEvents.entityDie.subscribe(({ deadEntity, damageSource }) => {
  const jugador = damageSource.damagingEntity;
  if (jugador?.typeId !== "minecraft:player") return;
  const forma = porId.get(deadEntity.typeId.replace("minecraft:", ""));
  if (!forma) return;

  const antes = muertesDe(jugador, forma);
  if (antes >= MUERTES) return;
  const ahora = antes + 1;
  jugador.setDynamicProperty(`formas:k_${forma.id}`, ahora);

  if (ahora >= MUERTES) {
    jugador.sendMessage(`§a¡Desbloqueaste la forma de §e${forma.nombre}§a! Usa el Cristal de Formas.`);
    jugador.playSound("random.levelup");
  } else {
    jugador.onScreenDisplay.setActionBar(`§e${forma.nombre}: ${ahora}/${MUERTES}`);
    jugador.playSound("random.orb");
  }
});

// ---------- Transformarse ----------
function aplicarForma(jugador, forma) {
  const anterior = formaDe(jugador);
  const salud = jugador.getComponent("minecraft:health");
  // Se conserva el porcentaje de vida para que transformarse no sirva de curación gratis.
  const porcentaje = salud ? salud.currentValue / salud.effectiveMax : 1;

  for (const [efecto] of anterior?.efectos ?? []) jugador.removeEffect(efecto);
  jugador.setDynamicProperty("formas:actual", forma?.id);
  jugador.setProperty("formas:forma", forma?.num ?? 0);
  jugador.triggerEvent(forma ? `formas:${forma.id}` : "formas:humano");
  aplicarPasivas(jugador);

  system.runTimeout(() => {
    if (!jugador.isValid) return;
    const nueva = jugador.getComponent("minecraft:health");
    if (!nueva || nueva.currentValue <= 0) return;
    nueva.setCurrentValue(Math.max(1, Math.min(nueva.effectiveMax, Math.round(nueva.effectiveMax * porcentaje))));
  }, 3);
}

function transformar(jugador, forma) {
  aplicarForma(jugador, forma);
  const { x, y, z } = jugador.location;
  jugador.dimension.spawnParticle("minecraft:large_explosion", { x, y: y + 1, z });
  jugador.playSound("mob.endermen.portal");
  jugador.onScreenDisplay.setActionBar(
    forma ? `§aAhora eres: §e${forma.nombre}§a  |  Habilidad: §b${forma.habilidad}` : "§aVolviste a ser humano"
  );
}

function aplicarPasivas(jugador) {
  for (const [efecto, nivel] of formaDe(jugador)?.efectos ?? []) {
    jugador.addEffect(efecto, 300, { amplifier: nivel, showParticles: false });
  }
}

// ---------- Menú ----------
async function abrirMenu(jugador) {
  const actual = formaDe(jugador);
  const lista = FORMAS.slice().sort(
    (a, b) => Number(muertesDe(jugador, b) >= MUERTES) - Number(muertesDe(jugador, a) >= MUERTES)
  );
  const menu = new ActionFormData()
    .title("Formas de Mobs")
    .body(`Mata ${MUERTES} veces a un mob para desbloquearlo.\nForma actual: §e${actual?.nombre ?? "Humano"}§r`)
    .button("Volver a humano");
  for (const f of lista) {
    const n = muertesDe(jugador, f);
    const texto = n >= MUERTES
      ? `${f.nombre}\nVida ${f.vida} - Velocidad x${f.velocidad}`
      : `§8${f.nombre}\nBloqueado ${n}/${MUERTES}`;
    menu.button(texto, `textures/items/spawn_eggs/spawn_egg_${f.id}`);
  }

  const { canceled, selection } = await menu.show(jugador);
  if (canceled || selection === undefined || !jugador.isValid) return;
  if (selection === 0) {
    if (actual) transformar(jugador, undefined);
    return;
  }
  const forma = lista[selection - 1];
  if (muertesDe(jugador, forma) < MUERTES) {
    jugador.sendMessage(`§cTe faltan ${MUERTES - muertesDe(jugador, forma)} muertes de ${forma.nombre}.`);
    jugador.playSound("note.bass");
    return;
  }
  const detalle = await new ActionFormData()
    .title(forma.nombre)
    .body(
      `Vida: §c${forma.vida / 2} corazones§r\nVelocidad: §bx${forma.velocidad}§r\n\n` +
      `§e${forma.habilidad}§r\n${forma.descripcion}.\nEspera: ${forma.espera} s`
    )
    .button("Transformarme")
    .button("Atrás")
    .show(jugador);
  if (!jugador.isValid) return;
  if (detalle.selection === 0) transformar(jugador, forma);
  else if (detalle.selection === 1) await abrirMenu(jugador);
}

// ---------- Habilidad ----------
function usarHabilidad(jugador) {
  const forma = formaDe(jugador);
  if (!forma) {
    jugador.onScreenDisplay.setActionBar("§cPrimero transfórmate con el Cristal de Formas");
    return;
  }
  const clave = `${jugador.id}:${forma.id}`;
  const falta = (esperas.get(clave) ?? 0) - system.currentTick;
  if (falta > 0) {
    jugador.onScreenDisplay.setActionBar(`§7${forma.habilidad}: espera ${Math.ceil(falta / 20)} s`);
    return;
  }
  // Una habilidad devuelve un texto cuando no se pudo usar; así no se gasta la espera.
  const problema = HABILIDADES[forma.id](jugador);
  if (problema) {
    jugador.onScreenDisplay.setActionBar(`§c${problema}`);
    return;
  }
  esperas.set(clave, system.currentTick + Math.round(forma.espera * 20));
  jugador.onScreenDisplay.setActionBar(`§b¡${forma.habilidad}!`);
}

world.afterEvents.itemUse.subscribe(({ source, itemStack }) => {
  if (itemStack.typeId === CRISTAL) abrirMenu(source).catch((e) => console.warn(`[Formas] ${e}`));
  else if (itemStack.typeId === GARRA) usarHabilidad(source);
});

world.afterEvents.projectileHitEntity.subscribe(alGolpearHuevo);

// ---------- Entrar al mundo y reaparecer ----------
world.afterEvents.playerSpawn.subscribe(({ player, initialSpawn }) => {
  // Al morir se vuelve a humano; al entrar al mundo se conserva la forma.
  aplicarForma(player, initialSpawn ? formaDe(player) : undefined);

  if (player.getDynamicProperty("formas:items")) return;
  player.setDynamicProperty("formas:items", true);
  for (const id of [CRISTAL, GARRA]) {
    const item = new ItemStack(id);
    item.keepOnDeath = true;
    const sobra = player.getComponent("minecraft:inventory")?.container?.addItem(item);
    if (sobra) player.dimension.spawnItem(sobra, player.location);
  }
  player.sendMessage(
    `§e[Formas de Mobs]§r Mata ${MUERTES} veces a un mob para desbloquearlo. ` +
    "§dCristal§r = transformarte, §cGarra§r = usar la habilidad."
  );
});

world.afterEvents.playerLeave.subscribe(({ playerId }) => {
  for (const clave of esperas.keys()) if (clave.startsWith(`${playerId}:`)) esperas.delete(clave);
});

// ---------- Pasivas ----------
system.runInterval(() => {
  for (const jugador of world.getAllPlayers()) aplicarPasivas(jugador);
}, 40);

// La araña trepa: mantener saltar mirando a una pared.
system.runInterval(() => {
  for (const jugador of world.getAllPlayers()) {
    if (!jugador.isJumping || formaDe(jugador)?.id !== "spider") continue;
    const { x, y, z } = jugador.location;
    const giro = (jugador.getRotation().y * Math.PI) / 180;
    const frente = { x: x - Math.sin(giro) * 0.8, y: y + 0.5, z: z + Math.cos(giro) * 0.8 };
    let bloque;
    try {
      bloque = jugador.dimension.getBlock(frente);
    } catch {
      continue; // fuera de los límites del mundo
    }
    if (bloque && !bloque.isAir && !bloque.isLiquid) jugador.applyKnockback({ x: 0, z: 0 }, 0.3);
  }
}, 2);
