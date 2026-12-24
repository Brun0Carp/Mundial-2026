import { world, system, ItemStack, EntityDamageCause } from "@minecraft/server";

const EFECTOS_MALOS = [
  "poison", "fatal_poison", "wither", "weakness", "slowness", "mining_fatigue",
  "nausea", "blindness", "hunger", "darkness", "levitation",
];
const SUELO_CON_TRUFAS = [
  "minecraft:grass_block", "minecraft:dirt", "minecraft:coarse_dirt",
  "minecraft:podzol", "minecraft:mycelium", "minecraft:dirt_with_roots",
];
const TRUFAS = ["carrot", "potato", "beetroot", "brown_mushroom", "red_mushroom", "golden_carrot"];

/** Ids de los huevos lanzados por la gallina. */
const huevos = new Set();

function curar(jugador, puntos) {
  const salud = jugador.getComponent("minecraft:health");
  salud?.setCurrentValue(Math.min(salud.effectiveMax, salud.currentValue + puntos));
}

function sonido(jugador, id, opciones) {
  jugador.dimension.playSound(id, jugador.location, opciones);
}

/** Entidad viva que el jugador está mirando. */
function objetivo(jugador, distancia) {
  return jugador
    .getEntitiesFromViewDirection({ maxDistance: distancia })
    .map((r) => r.entity)
    .find((e) => esAtacable(jugador, e));
}

/** Evita dañar objetos, mascotas y (si no hay PvP) a otros jugadores. */
function esAtacable(jugador, e) {
  if (!e.isValid || e.id === jugador.id || !e.getComponent("minecraft:health")) return false;
  if (e.typeId === "minecraft:player") return world.gameRules.pvp;
  return !e.getComponent("minecraft:tameable")?.isTamed && !e.getComponent("minecraft:is_tamed");
}

/** Lanza un proyectil hacia donde mira el jugador, girado `grados` a los lados. */
function lanzar(jugador, tipo, fuerza, grados = 0) {
  const d = jugador.getViewDirection();
  const a = (grados * Math.PI) / 180;
  const dir = {
    x: d.x * Math.cos(a) - d.z * Math.sin(a),
    y: d.y,
    z: d.x * Math.sin(a) + d.z * Math.cos(a),
  };
  const c = jugador.getHeadLocation();
  const proyectil = jugador.dimension.spawnEntity(tipo, { x: c.x + dir.x, y: c.y + dir.y, z: c.z + dir.z });
  const comp = proyectil.getComponent("minecraft:projectile");
  comp.owner = jugador;
  comp.shoot({ x: dir.x * fuerza, y: dir.y * fuerza, z: dir.z * fuerza });
  return proyectil;
}

export function alGolpearHuevo(evento) {
  if (!huevos.has(evento.projectile.id)) return;
  const victima = evento.getEntityHit()?.entity;
  if (!victima || !evento.source || !esAtacable(evento.source, victima)) return;
  victima.applyDamage(3, { cause: EntityDamageCause.entityAttack, damagingEntity: evento.source });
  if (victima.isValid) victima.addEffect("slowness", 60, { amplifier: 1 });
}

/**
 * Una habilidad por mob. Si no se puede usar, devuelve el motivo
 * y no se gasta el tiempo de espera.
 */
export const HABILIDADES = {
  cow(j) {
    for (const efecto of EFECTOS_MALOS) j.removeEffect(efecto);
    curar(j, 4);
    sonido(j, "mob.cow.say");
    const { x, y, z } = j.location;
    j.dimension.spawnParticle("minecraft:heart_particle", { x, y: y + 2, z });
  },

  pig(j) {
    const { x, y, z } = j.location;
    const suelo = j.dimension.getBlock({ x, y: y - 0.5, z });
    if (!suelo || !SUELO_CON_TRUFAS.includes(suelo.typeId)) return "Necesitas estar sobre tierra o pasto";
    const premio = TRUFAS[Math.floor(Math.random() * TRUFAS.length)];
    j.dimension.spawnItem(new ItemStack(`minecraft:${premio}`), { x, y: y + 0.5, z });
    sonido(j, "mob.pig.say");
  },

  sheep(j) {
    const { x, y, z } = j.location;
    const suelo = j.dimension.getBlock({ x, y: y - 0.5, z });
    if (suelo?.typeId !== "minecraft:grass_block") return "Necesitas estar sobre pasto";
    suelo.setType("minecraft:dirt");
    curar(j, 3);
    j.dimension.spawnItem(new ItemStack("minecraft:white_wool"), { x, y: y + 1, z });
    sonido(j, "mob.sheep.say");
  },

  chicken(j) {
    for (const grados of [-16, -8, 0, 8, 16]) {
      const id = lanzar(j, "minecraft:egg", 1.6, grados).id;
      huevos.add(id);
      system.runTimeout(() => huevos.delete(id), 200);
    }
    sonido(j, "mob.chicken.plop");
  },

  rabbit(j) {
    const d = j.getViewDirection();
    j.applyKnockback({ x: d.x * 2, z: d.z * 2 }, 1);
    j.addEffect("slow_falling", 50, { showParticles: false });
    sonido(j, "mob.rabbit.hop");
  },

  wolf(j) {
    j.addEffect("strength", 200, { amplifier: 1 });
    j.addEffect("speed", 200, { amplifier: 1 });
    for (const e of j.dimension.getEntities({ location: j.location, maxDistance: 12, families: ["monster"] })) {
      e.addEffect("weakness", 200, { amplifier: 1 });
      e.addEffect("slowness", 200, { amplifier: 1 });
    }
    sonido(j, "mob.wolf.growl", { volume: 2, pitch: 0.7 });
  },

  zombie(j) {
    const v = objetivo(j, 4);
    if (!v) return "Acércate y mira a un mob";
    v.applyDamage(7, { cause: EntityDamageCause.entityAttack, damagingEntity: j });
    if (v.isValid) v.addEffect("wither", 80, { amplifier: 0 });
    curar(j, 4);
    sonido(j, "mob.zombie.say");
  },

  skeleton(j) {
    for (const grados of [-6, 0, 6]) lanzar(j, "minecraft:arrow", 3, grados);
    sonido(j, "random.bow");
  },

  creeper(j) {
    // Resistencia V = inmune un instante, para no morir con la propia explosión.
    j.addEffect("resistance", 20, { amplifier: 4, showParticles: false });
    const breaksBlocks = world.gameRules.mobGriefing;
    try {
      j.dimension.createExplosion(j.location, 3, { source: j, breaksBlocks });
    } catch {
      // Algunas versiones no aceptan a un jugador como origen: explota igual, sin autor.
      j.dimension.createExplosion(j.location, 3, { breaksBlocks });
    }
  },

  spider(j) {
    const v = objetivo(j, 12);
    if (!v) return "Mira a un mob (hasta 12 bloques)";
    v.addEffect("slowness", 100, { amplifier: 4 });
    v.addEffect("poison", 100, { amplifier: 0 });
    // La telaraña solo ocupa aire y desaparece sola.
    const bloque = v.dimension.getBlock(v.location);
    if (bloque?.isAir) {
      bloque.setType("minecraft:web");
      system.runTimeout(() => {
        try {
          if (bloque.typeId === "minecraft:web") bloque.setType("minecraft:air");
        } catch {
          // el chunk se descargó: la telaraña se queda
        }
      }, 100);
    }
    sonido(j, "mob.spider.say");
  },

  enderman(j) {
    const r = j.getBlockFromViewDirection({ maxDistance: 32, includePassableBlocks: false });
    if (!r) return "Mira a un bloque a menos de 32 bloques";
    const { x, y, z } = r.block.location;
    const desde = { ...j.location };
    const lado = { North: [0, -1], South: [0, 1], West: [-1, 0], East: [1, 0] }[r.face] ?? [0, 0];
    // Primero encima del bloque; si no cabe, al lado de la cara que se mira.
    const destinos = [
      { x: x + 0.5, y: y + 1, z: z + 0.5 },
      { x: x + 0.5 + lado[0], y, z: z + 0.5 + lado[1] },
    ];
    if (!destinos.some((d) => j.tryTeleport(d, { checkForBlocks: true }))) return "No cabes ahí";
    j.dimension.playSound("mob.endermen.portal", desde);
    sonido(j, "mob.endermen.portal");
  },

  blaze(j) {
    for (let i = 0; i < 3; i++) {
      system.runTimeout(() => {
        if (!j.isValid) return;
        lanzar(j, "formas:bola_fuego", 1.5);
        sonido(j, "mob.blaze.shoot");
      }, i * 6);
    }
  },

  iron_golem(j) {
    const { x, y, z } = j.location;
    for (const e of j.dimension.getEntities({ location: j.location, maxDistance: 5 })) {
      if (!esAtacable(j, e)) continue;
      const dx = e.location.x - x;
      const dz = e.location.z - z;
      const largo = Math.hypot(dx, dz) || 1;
      e.applyDamage(10, { cause: EntityDamageCause.entityAttack, damagingEntity: j });
      if (e.isValid) e.applyKnockback({ x: dx / largo, z: dz / largo }, 0.9);
    }
    j.dimension.spawnParticle("minecraft:large_explosion", { x, y: y + 0.3, z });
    sonido(j, "mob.irongolem.throw");
  },

  bat(j) {
    const d = j.getViewDirection();
    j.applyKnockback({ x: d.x * 0.9, z: d.z * 0.9 }, 0.65);
    sonido(j, "mob.bat.takeoff");
  },
};
