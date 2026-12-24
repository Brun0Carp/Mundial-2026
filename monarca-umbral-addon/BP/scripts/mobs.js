// Catálogo de sombras: un registro por cada mob del juego.
// n nombre · t categoría (1-6) · m movimiento (w camina, c trepa, f flota) · hp/dm/sp vida, daño y velocidad base
// w,h tamaño · z escala · a habilidad exclusiva
// Habilidad: k = "hit" (al golpear) | "cast" (a distancia r) | "aura" (periódica, no necesita enemigo)
//            cd segundos de espera · c color de partículas · s sonido · fx efectos (ver fx.js)
const M = (n, t, m, hp, dm, sp, w, h, z, a) => ({ n, t, m, hp, dm, sp, w, h, z, a });
const A = (n, d, k, cd, r, c, s, fx) => ({ n, d, k, cd, r, c, s, fx });

export const MOBS = {
  // ───────── Muertos vivientes ─────────
  zombie: M("Zombi", 2, "w", 24, 4, 0.28, 0.6, 1.9, 1, A("Mordida Desgarradora", "Muerde y deja al enemigo sangrando.", "hit", 4, 0, "b01020", "mob.zombie.say", [["dot", 2, 5]])),
  zombie_villager_v2: M("Aldeano Zombi", 2, "w", 24, 4, 0.28, 0.6, 1.9, 1, A("Contagio", "La mordida infecta y se propaga a los enemigos cercanos.", "hit", 7, 0, "6fae3a", "mob.zombie.unfect", [["dot", 1, 6], ["aoe", 3.5, 0, [["dot", 1, 4]]]])),
  husk: M("Momia", 2, "w", 26, 4, 0.28, 0.6, 1.9, 1, A("Maldición de Sequía", "Reseca al enemigo: lo debilita y le roba velocidad.", "hit", 6, 0, "d9b36a", "mob.husk.ambient", [["eff", "weakness", 6, 1], ["eff", "slowness", 4, 1]])),
  drowned: M("Ahogado", 2, "w", 24, 4, 0.28, 0.6, 1.9, 1, A("Tridente Abisal", "Lanza un tridente de agua oscura que empuja.", "cast", 5, 14, "2aa6a0", "item.trident.throw", [["beam", 5], ["knock", 1.2, 0.3]])),
  frostbite: M("Zombi Helado", 3, "w", 28, 5, 0.27, 0.6, 1.9, 1, A("Garra Glacial", "Congela al enemigo en el sitio y le causa daño por frío.", "hit", 7, 0, "a8ecff", "random.glass", [["stun", 2], ["dot", 1, 4]])),
  zombie_pigman: M("Piglin Zombificado", 3, "w", 26, 6, 0.3, 0.6, 1.9, 1, A("Venganza de la Horda", "Cada golpe enfurece a todas tus sombras cercanas.", "hit", 9, 0, "e8a13c", "mob.zombiepig.zpigangry", [["ally", "speed", 5, 1], ["ally", "strength", 5, 0]])),
  skeleton: M("Esqueleto", 2, "w", 20, 3, 0.27, 0.6, 1.9, 1, A("Flecha Perforante", "Dispara una flecha oscura que atraviesa en línea.", "cast", 3, 16, "d8d8e8", "random.bow", [["pierce", 5]])),
  stray: M("Esqueleto Glacial", 2, "w", 20, 3, 0.27, 0.6, 1.9, 1, A("Flecha Escarchada", "Flecha helada que ralentiza mucho.", "cast", 3.5, 16, "8fd3ff", "random.bow", [["beam", 4], ["eff", "slowness", 5, 2]])),
  bogged: M("Esqueleto Pantanoso", 2, "w", 18, 3, 0.27, 0.6, 1.9, 1, A("Flecha de Esporas", "La flecha estalla en una nube tóxica.", "cast", 6, 15, "7c9a3a", "random.bow", [["beam", 2], ["zone", 2.5, 5, 1.5, "poison"]])),
  parched: M("Esqueleto Reseco", 2, "w", 18, 3, 0.27, 0.6, 1.9, 1, A("Flecha del Desierto", "Quita la fuerza y nubla la vista.", "cast", 5, 15, "c9a26b", "random.bow", [["beam", 3], ["eff", "weakness", 7, 1], ["eff", "blindness", 3, 0]])),
  wither_skeleton: M("Esqueleto del Wither", 3, "w", 32, 7, 0.29, 0.72, 2.0, 1.2, A("Tajo Marchito", "Su espada marchita el cuerpo del enemigo.", "hit", 5, 0, "2b2b33", "mob.wither.shoot", [["eff", "wither", 6, 1], ["mark", 6, 1.15]])),
  phantom: M("Fantasma", 2, "f", 22, 5, 0.32, 0.9, 0.5, 1, A("Picado Nocturno", "Se lanza en picado y golpea muy fuerte.", "cast", 6, 12, "4a63c8", "mob.phantom.swoop", [["leap"], ["dmg", 8]])),
  skeleton_horse: M("Caballo Esqueleto", 3, "w", 32, 5, 0.34, 1.4, 1.6, 1, A("Galope Fúnebre", "Embiste e invoca una descarga sobre el objetivo.", "cast", 10, 10, "bfe3ff", "ambient.weather.thunder", [["leap"], ["bolt", 9]])),
  zombie_horse: M("Caballo Zombi", 3, "w", 34, 5, 0.33, 1.4, 1.6, 1, A("Coz Putrefacta", "Patea lejos al enemigo y le pudre la herida.", "hit", 7, 0, "5b8f4a", "mob.horse.angry", [["knock", 2.6, 0.5], ["dot", 2, 4]])),
  zombie_nautilus: M("Nautilo Zombi", 3, "f", 28, 5, 0.3, 0.9, 0.95, 1, A("Embate Coralino", "Carga con su concha y astilla la armadura del enemigo.", "cast", 7, 9, "d0688a", "random.break", [["leap"], ["dmg", 5], ["mark", 6, 1.3]])),
  camel_husk: M("Camello Momia", 3, "w", 40, 5, 0.26, 1.7, 2.4, 1, A("Tormenta de Arena", "Levanta arena que ciega y daña a todos alrededor.", "cast", 11, 6, "e0c080", "mob.breeze.whirl", [["self", [["aoe", 5, 3, [["eff", "blindness", 5, 0], ["eff", "slowness", 3, 0]]]]]])),
  zoglin: M("Zoglin", 4, "w", 46, 8, 0.3, 0.9, 1.4, 1, A("Furia Ciega", "Cornea a todo lo que tiene cerca.", "hit", 6, 0, "c97b84", "mob.zoglin.attack", [["self", [["aoe", 3.5, 6, [["knock", 1.6, 0.6]]]]]])),

  // ───────── Arácnidos e insectos ─────────
  spider: M("Araña", 2, "c", 20, 4, 0.32, 1.4, 0.9, 1, A("Telaraña y Ponzoña", "Lanza una telaraña que atrapa y ralentiza, y su mordida envenena.", "hit", 7, 0, "e8e8f0", "mob.spider.say", [["web", 4], ["eff", "slowness", 4, 2], ["tox", 1, 5]])),
  cave_spider: M("Araña de Cueva", 2, "c", 16, 3, 0.34, 0.7, 0.5, 0.7, A("Veneno Letal", "Veneno concentrado que se acumula con cada mordida.", "hit", 2, 0, "2f9e6b", "mob.spider.say", [["tox", 2, 8]])),
  silverfish: M("Lepisma", 1, "w", 12, 2, 0.3, 0.4, 0.3, 1, A("Enjambre Roedor", "Aparece una plaga que muerde muchas veces seguidas.", "hit", 6, 0, "9aa3ad", "mob.silverfish.say", [["flurry", 5, 1.5]])),
  endermite: M("Endermite", 1, "w", 12, 2, 0.3, 0.4, 0.3, 1, A("Parásito del Vacío", "Se incrusta en el enemigo y lo teletransporta sin control.", "hit", 6, 0, "7a2fb8", "mob.endermen.portal", [["blink", 4], ["dot", 1, 4]])),
  bee: M("Abeja", 1, "f", 12, 2, 0.32, 0.55, 0.5, 1, A("Aguijón Real", "Pica con veneno y te cura con miel.", "hit", 6, 0, "f5c431", "mob.bee.sting", [["tox", 2, 4], ["heal", 3]])),

  // ───────── Monstruos ─────────
  creeper: M("Creeper", 3, "w", 26, 4, 0.27, 0.6, 1.8, 1, A("Detonación Umbral", "Explota sin morir y sin romper bloques.", "cast", 9, 3.5, "6dff5a", "random.explode", [["boom", 4, 14]])),
  slime: M("Slime", 1, "w", 22, 3, 0.27, 1.0, 1.0, 1.9, A("Cuerpo Pegajoso", "Rebota al enemigo y lo deja pegado al suelo.", "hit", 5, 0, "7fd46a", "mob.slime.big", [["knock", 0.5, 0.6], ["eff", "slowness", 5, 3]])),
  magma_cube: M("Cubo de Magma", 2, "w", 28, 5, 0.29, 1.0, 1.0, 1.9, A("Salto Volcánico", "Cae sobre el enemigo y deja un charco ardiente.", "cast", 8, 8, "ff6a1a", "mob.magmacube.big", [["leap"], ["zone", 3, 4, 2, "fire"]])),
  sulfur_cube: M("Cubo de Azufre", 2, "w", 24, 4, 0.27, 1.0, 1.0, 1.5, A("Gas Sulfúrico", "Suelta un gas que marea y corroe.", "cast", 9, 5, "e6e04a", "random.fizz", [["zone", 3.5, 6, 1.5, "nausea"], ["eff", "weakness", 6, 0]])),
  enderman: M("Enderman", 4, "w", 44, 8, 0.32, 0.6, 2.9, 1, A("Paso Fantasma", "Aparece a la espalda del enemigo y asesta un golpe crítico.", "cast", 5, 16, "b04bff", "mob.endermen.portal", [["behind"], ["dmg", 9]])),
  witch: M("Bruja", 3, "w", 30, 3, 0.27, 0.6, 1.9, 1, A("Caldero Maldito", "Lanza una pócima al azar: veneno, debilidad, fuego o ceguera.", "cast", 5, 12, "a24bd6", "mob.witch.throw", [["beam", 3], ["random", [["tox", 2, 6]], [["eff", "weakness", 8, 2]], [["fire", 6]], [["eff", "blindness", 5, 0]]]])),
  guardian: M("Guardián", 3, "f", 34, 5, 0.28, 0.85, 0.85, 1, A("Rayo Marino", "Rayo continuo que aumenta su daño.", "cast", 6, 14, "ff9a5a", "mob.guardian.attack_loop", [["ray", 4, 2]])),
  elder_guardian: M("Guardián Anciano", 5, "f", 90, 9, 0.26, 2.0, 2.0, 1, A("Maldición del Océano", "Rayo potente que agota y marca al objetivo.", "cast", 8, 16, "cfc9b8", "mob.elderguardian.curse", [["ray", 5, 4], ["eff", "mining_fatigue", 10, 2], ["mark", 8, 1.35]])),
  shulker: M("Shulker", 4, "f", 40, 5, 0.2, 1.0, 1.0, 1, A("Proyectil Ingrávido", "Eleva al enemigo por los aires para que caiga.", "cast", 7, 15, "c79bd8", "mob.shulker.shoot", [["beam", 4], ["eff", "levitation", 3, 2]])),
  creaking: M("Crujidor", 4, "w", 50, 8, 0.3, 0.9, 2.7, 1, A("Raíces del Jardín Pálido", "Raíces que inmovilizan y drenan vida.", "hit", 8, 0, "ff8a1f", "mob.creaking.attack", [["stun", 3], ["steal", 6]])),
  breeze: M("Brisa", 4, "f", 38, 5, 0.33, 0.6, 1.8, 1, A("Carga de Viento", "Ráfaga que lanza muy alto a un grupo de enemigos.", "cast", 6, 14, "b9d3ff", "mob.breeze.shoot", [["beam", 4], ["aoe", 3, 2, [["knock", 0.8, 1.1]]]])),
  warden: M("Warden", 5, "w", 160, 16, 0.3, 0.9, 2.9, 1, A("Estallido Sónico", "Onda que atraviesa todo y sume en la oscuridad.", "cast", 9, 18, "1fd6d0", "mob.warden.sonic_boom", [["pierce", 18], ["eff", "darkness", 8, 0], ["knock", 2, 0.4]])),

  // ───────── Illagers ─────────
  pillager: M("Saqueador", 3, "w", 26, 4, 0.29, 0.6, 1.9, 1, A("Ráfaga de Ballesta", "Dispara tres virotes seguidos.", "cast", 5, 16, "8d99a6", "crossbow.shoot", [["volley", 3, 3.5]])),
  vindicator: M("Vindicador", 4, "w", 34, 9, 0.32, 0.6, 1.9, 1, A("Hacha del Verdugo", "Ejecuta a los enemigos con menos de una cuarta parte de vida.", "hit", 4, 0, "c0c7d0", "random.anvil_land", [["exec", 0.25], ["dmg", 4]])),
  evocation_illager: M("Evocador", 4, "w", 34, 4, 0.28, 0.6, 1.9, 1, A("Colmillos del Suelo", "Hilera de colmillos que brota bajo los enemigos.", "cast", 7, 13, "b9a46a", "mob.evocation_fangs.attack", [["fangs", 9]])),
  vex: M("Vex", 3, "f", 20, 6, 0.38, 0.4, 0.8, 1, A("Estocada Espectral", "Atraviesa al enemigo tres veces ignorando obstáculos.", "cast", 6, 10, "a9c4e6", "mob.vex.charge", [["leap"], ["flurry", 3, 4]])),
  ravager: M("Devastador", 5, "w", 110, 13, 0.29, 1.95, 2.2, 1, A("Rugido Demoledor", "Rugido que aturde y arroja a todos a su alrededor.", "cast", 10, 5, "8a7f77", "mob.ravager.roar", [["self", [["aoe", 5.5, 8, [["knock", 2.2, 0.7], ["stun", 1.5]]]]]])),

  // ───────── Nether ─────────
  blaze: M("Blaze", 3, "f", 28, 5, 0.29, 0.5, 1.8, 1, A("Trío Ígneo", "Tres bolas de fuego que incendian.", "cast", 5, 15, "ffb02e", "mob.blaze.shoot", [["volley", 3, 3], ["fire", 6]])),
  ghast: M("Ghast", 4, "f", 40, 6, 0.24, 2.0, 2.0, 0.5, A("Llanto Explosivo", "Bola de fuego que explota a gran distancia.", "cast", 7, 24, "ffd9d9", "mob.ghast.fireball", [["beam", 4], ["boomt", 4, 10], ["fire", 4]])),
  piglin: M("Piglin", 3, "w", 26, 6, 0.31, 0.6, 1.9, 1, A("Codicia Dorada", "Cada tanto arranca oro del enemigo para ti.", "hit", 10, 0, "ffd84a", "mob.piglin.jealous", [["dmg", 3], ["loot", "minecraft:gold_nugget", 0.6]])),
  piglin_brute: M("Piglin Bruto", 4, "w", 56, 11, 0.31, 0.6, 1.9, 1, A("Golpe Brutal", "Hachazo que rompe la guardia: el enemigo recibe más daño.", "hit", 6, 0, "ffbf3a", "mob.piglin_brute.angry", [["dmg", 7], ["mark", 6, 1.4]])),
  hoglin: M("Hoglin", 4, "w", 46, 8, 0.3, 0.9, 1.4, 1, A("Colmillada Ascendente", "Lanza al enemigo por los aires y lo remata al caer.", "hit", 5, 0, "c4715b", "mob.hoglin.attack", [["knock", 0.4, 1.1], ["late", 1, 6]])),
  strider: M("Lavagante", 2, "w", 28, 3, 0.28, 0.9, 1.7, 1, A("Manto de Lava", "Te da resistencia al fuego y quema a los enemigos próximos.", "aura", 8, 0, "ff5a2a", "mob.strider.idle", [["own", "fire_resistance", 12, 0], ["self", [["aoe", 4, 0, [["fire", 5]]]]]])),

  // ───────── Jefes ─────────
  wither: M("Wither", 6, "f", 260, 16, 0.3, 1.0, 3.0, 0.75, A("Tríada de la Ruina", "Tres cráneos que explotan y marchitan en área.", "cast", 6, 20, "3a3a55", "mob.wither.shoot", [["volley", 3, 5], ["boomt", 4, 12], ["aoe", 4, 0, [["eff", "wither", 7, 2]]]])),
  ender_dragon: M("Dragón del End", 6, "f", 300, 18, 0.32, 2.0, 1.6, 1, A("Aliento del Vacío", "Aliento que deja una gran zona de energía destructiva.", "cast", 9, 18, "d63bff", "mob.enderdragon.growl", [["beam", 10], ["zone", 5, 7, 6, "wither"]])),

  // ───────── Gólems ─────────
  iron_golem: M("Gólem de Hierro", 4, "w", 110, 12, 0.27, 1.4, 2.9, 1, A("Puño de Coloso", "Eleva al enemigo, atrae la atención y te protege.", "hit", 5, 0, "e6e0d6", "mob.irongolem.throw", [["knock", 0.3, 1.0], ["taunt", 8], ["own", "resistance", 4, 0]])),
  snow_golem: M("Gólem de Nieve", 1, "w", 16, 1, 0.27, 0.4, 1.8, 1, A("Ventisca", "Metralla de nieve que daña y frena.", "cast", 3, 13, "ffffff", "mob.snowgolem.shoot", [["volley", 4, 1.2], ["eff", "slowness", 3, 1]])),
  copper_golem: M("Gólem de Cobre", 2, "w", 26, 3, 0.26, 0.6, 1.0, 1, A("Pararrayos Viviente", "Descarga que salta entre varios enemigos.", "cast", 7, 10, "ffa877", "item.trident.thunder", [["bolt", 5], ["chain", 4, 4]])),

  // ───────── Aldea ─────────
  villager_v2: M("Aldeano", 1, "w", 22, 2, 0.28, 0.6, 1.9, 1, A("Trato Justo", "De vez en cuando consigue esmeraldas y Esencia para ti.", "aura", 60, 0, "3ddc6b", "mob.villager.yes", [["gold", 4], ["loot", "minecraft:emerald", 0.35]])),
  wandering_trader: M("Vendedor Ambulante", 2, "w", 24, 2, 0.28, 0.6, 1.9, 1, A("Pócima de Viajero", "Te vuelve invisible un momento si estás malherido y te cura.", "aura", 25, 0, "4b7bd8", "random.drink", [["low", 0.4, [["own", "invisibility", 6, 0], ["heal", 8]]]])),

  // ───────── Granja ─────────
  cow: M("Vaca", 1, "w", 20, 2, 0.26, 0.9, 1.3, 1, A("Leche Purificadora", "Elimina tus efectos negativos.", "aura", 12, 0, "ffffff", "mob.cow.say", [["cleanse"], ["heal", 2]])),
  mooshroom: M("Champivaca", 2, "w", 24, 3, 0.26, 0.9, 1.3, 1, A("Estofado Vital", "Quita el hambre y suelta esporas que confunden al enemigo.", "aura", 20, 0, "d8322e", "mob.mooshroom.suspicious_milk", [["own", "saturation", 1, 0], ["self", [["aoe", 5, 1, [["eff", "nausea", 5, 0]]]]]])),
  pig: M("Cerdo", 1, "w", 18, 3, 0.28, 0.9, 0.9, 1, A("Embestida Glotona", "Embiste y se cura con lo que muerde.", "cast", 6, 7, "f0a0a8", "mob.pig.say", [["leap"], ["dmg", 3], ["steal", 4]])),
  sheep: M("Oveja", 1, "w", 18, 2, 0.26, 0.9, 1.3, 1, A("Vellón Protector", "Te envuelve en lana que absorbe daño.", "aura", 20, 0, "e8e8e8", "mob.sheep.say", [["own", "absorption", 15, 0]])),
  chicken: M("Gallina", 1, "w", 10, 1, 0.3, 0.6, 0.8, 1, A("Pluma Ligera", "Evita que te hagas daño al caer y bombardea con huevos.", "aura", 5, 0, "fff4c0", "mob.chicken.plop", [["own", "slow_falling", 6, 0], ["near", 8, [["beam", 1.5]]]])),
  rabbit: M("Conejo", 1, "w", 10, 2, 0.34, 0.5, 0.5, 1, A("Patada Lunar", "Patadas veloces y te presta su salto.", "hit", 5, 0, "c9b79c", "mob.rabbit.hop", [["flurry", 3, 1.5], ["own", "jump_boost", 6, 1]])),
  horse: M("Caballo", 2, "w", 30, 4, 0.35, 1.4, 1.6, 1, A("Carga de Caballería", "Carga que derriba y te contagia su velocidad.", "cast", 8, 11, "8a5a34", "mob.horse.angry", [["leap"], ["dmg", 5], ["knock", 1.4, 0.4], ["own", "speed", 6, 1]])),
  donkey: M("Burro", 2, "w", 30, 4, 0.3, 1.4, 1.6, 1, A("Coz Terca", "Patea hacia atrás y se vuelve casi inamovible.", "hit", 7, 0, "8f8476", "mob.horse.donkey.angry", [["knock", 2.4, 0.3], ["slf", "resistance", 6, 1]])),
  mule: M("Mula", 2, "w", 32, 4, 0.31, 1.4, 1.6, 1, A("Lomo de Hierro", "Carga con parte del castigo: protege a todas las sombras.", "aura", 12, 0, "7a5040", "mob.horse.donkey.idle", [["ally", "resistance", 8, 0]])),
  goat: M("Cabra", 2, "w", 22, 4, 0.31, 0.9, 1.3, 1, A("Topetazo Montés", "Embestida que lanza lejísimos.", "cast", 7, 10, "d6d0c4", "mob.goat.ram_impact", [["leap"], ["dmg", 4], ["knock", 3.4, 0.7]])),
  llama: M("Llama", 1, "w", 26, 3, 0.28, 0.9, 1.9, 1, A("Escupitajo Ácido", "Escupe y corroe la defensa.", "cast", 4, 11, "cfe8b0", "mob.llama.spit", [["beam", 2], ["mark", 5, 1.2]])),
  trader_llama: M("Llama Mercader", 2, "w", 28, 3, 0.28, 0.9, 1.9, 1, A("Lluvia de Escupitajos", "Escupe a varios enemigos a la vez.", "cast", 6, 11, "9fd0e8", "mob.llama.spit", [["chain", 5, 3]])),
  camel: M("Camello", 2, "w", 38, 4, 0.27, 1.7, 2.4, 1, A("Pisotón del Desierto", "Pisotea y sacude el suelo.", "cast", 8, 4, "e6b36a", "mob.camel.dash", [["self", [["aoe", 4, 5, [["knock", 0.3, 0.6], ["eff", "slowness", 3, 1]]]]]])),
  sniffer: M("Olfateador", 2, "w", 36, 4, 0.24, 1.9, 1.75, 1, A("Olfato Ancestral", "Desentierra semillas y revela enemigos ocultos.", "aura", 30, 0, "c8443a", "mob.sniffer.digging", [["loot", "minecraft:torchflower_seeds", 0.3], ["reveal", 24]])),

  // ───────── Bosque y selva ─────────
  wolf: M("Lobo", 2, "w", 24, 5, 0.33, 0.6, 0.8, 1, A("Instinto de Jauría", "Hace más daño por cada sombra aliada cercana y provoca sangrado.", "hit", 4, 0, "b8b8c0", "mob.wolf.growl", [["pack", 1.2], ["dot", 1, 4]])),
  cat: M("Gato", 1, "w", 18, 3, 0.33, 0.6, 0.7, 1, A("Nueve Vidas", "Araña y cura a la sombra aliada más herida.", "hit", 5, 0, "f2d5a0", "mob.cat.hiss", [["flurry", 2, 2], ["mend", 8]])),
  ocelot: M("Ocelote", 1, "w", 18, 4, 0.35, 0.6, 0.7, 1, A("Acecho Felino", "Salta desde las sombras con daño doble si la víctima está sana.", "cast", 6, 9, "f0c04a", "mob.ocelot.idle", [["leap"], ["fresh", 7, 3]])),
  fox: M("Zorro", 1, "w", 18, 4, 0.34, 0.6, 0.7, 1, A("Ladrón Astuto", "Salta sobre su presa y a veces roba objetos.", "cast", 8, 9, "e8792a", "mob.fox.aggro", [["leap"], ["dmg", 4], ["loot", "minecraft:sweet_berries", 0.3], ["gold", 1]])),
  panda: M("Panda", 2, "w", 38, 6, 0.27, 1.3, 1.25, 1, A("Rodada Aplastante", "Rueda por encima del enemigo y lo aturde.", "cast", 8, 6, "f5f5f5", "mob.panda.bite", [["leap"], ["dmg", 6], ["stun", 1.5]])),
  polar_bear: M("Oso Polar", 3, "w", 42, 8, 0.29, 1.4, 1.4, 1, A("Zarpazo Ártico", "Zarpazo amplio que hiela a los que tiene delante.", "hit", 5, 0, "dff4ff", "mob.polarbear.warning", [["aoe", 3, 4, [["eff", "slowness", 4, 2]]]])),
  parrot: M("Loro", 1, "f", 12, 2, 0.34, 0.5, 1.0, 1, A("Eco Burlón", "Imita ruidos aterradores que espantan al enemigo.", "cast", 8, 8, "ff4a4a", "mob.parrot.idle", [["fear", 4]])),
  bat: M("Murciélago", 1, "f", 12, 2, 0.35, 0.5, 0.9, 1, A("Beso Vampírico", "Drena vida al enemigo y te la entrega.", "hit", 4, 0, "7a1f3a", "mob.bat.takeoff", [["steal", 2], ["heal", 2]])),
  armadillo: M("Armadillo", 1, "w", 22, 2, 0.26, 0.7, 0.65, 1, A("Coraza Rodante", "Se enrolla y devuelve el golpe con púas.", "hit", 8, 0, "c98a7a", "mob.armadillo.roll", [["slf", "resistance", 4, 3], ["self", [["aoe", 2.5, 3, []]]]])),
  allay: M("Allay", 2, "f", 20, 2, 0.32, 0.35, 0.6, 1, A("Melodía Azul", "Canción que regenera tu maná y sana a tus sombras.", "aura", 6, 0, "5ad1ff", "mob.allay.idle", [["mana", 6], ["mend", 4]])),
  happy_ghast: M("Ghast Feliz", 3, "f", 46, 4, 0.24, 2.0, 2.0, 0.5, A("Nube Benévola", "Te regenera y hace caer suavemente a los aliados.", "aura", 14, 0, "f7f0ff", "mob.ghastling.ambient", [["own", "regeneration", 6, 1], ["ally", "regeneration", 6, 1]])),

  // ───────── Pantano ─────────
  frog: M("Rana", 1, "w", 16, 3, 0.29, 0.5, 0.55, 1, A("Lengua Látigo", "Atrapa a distancia y arrastra al enemigo hacia ella.", "cast", 4, 9, "d07a3a", "mob.frog.tongue", [["beam", 2], ["pull", 1.6]])),
  tadpole: M("Renacuajo", 1, "f", 8, 1, 0.3, 0.8, 0.6, 1, A("Potencial Latente", "Débil, pero aprende rápido y te da experiencia extra.", "hit", 8, 0, "6a5030", "mob.tadpole.hurt", [["xp", 4]])),

  // ───────── Mar ─────────
  cod: M("Bacalao", 1, "f", 10, 2, 0.31, 0.6, 0.3, 1, A("Coletazo", "Bofetada húmeda que apaga la fuerza del rival.", "hit", 4, 0, "c8a878", "mob.fish.flop", [["dmg", 2], ["eff", "weakness", 3, 0]])),
  salmon: M("Salmón", 1, "f", 10, 3, 0.33, 0.5, 0.5, 1, A("Salto a Contracorriente", "Sale disparado como un torpedo.", "cast", 5, 10, "e0604a", "random.splash", [["leap"], ["dmg", 4], ["eff", "slowness", 2, 0]])),
  tropicalfish: M("Pez Tropical", 1, "f", 10, 2, 0.32, 0.4, 0.4, 1.2, A("Destello Tropical", "Un estallido de color que deslumbra a varios enemigos.", "cast", 8, 6, "ff8ad0", "random.orb", [["aoe", 4, 1, [["eff", "blindness", 4, 0]]]])),
  pufferfish: M("Pez Globo", 2, "f", 14, 2, 0.28, 0.8, 0.8, 1.2, A("Púas Tóxicas", "Se infla y envenena a todos los que están cerca.", "cast", 6, 3, "f0d020", "mob.fish.hurt", [["self", [["aoe", 3.5, 2, [["tox", 2, 6]]]]]])),
  squid: M("Calamar", 1, "f", 18, 2, 0.28, 0.8, 0.8, 1, A("Tinta Cegadora", "Chorro de tinta que deja a ciegas.", "cast", 6, 9, "1a1a2e", "random.fizz", [["beam", 2], ["eff", "blindness", 6, 0], ["eff", "slowness", 3, 0]])),
  glow_squid: M("Calamar Brillante", 1, "f", 18, 2, 0.28, 0.8, 0.8, 1, A("Tinta Luminosa", "Marca al objetivo y te da visión nocturna.", "cast", 7, 10, "35f0c8", "mob.glow_squid.ink_squirt", [["beam", 2], ["mark", 8, 1.25], ["own", "night_vision", 20, 0]])),
  dolphin: M("Delfín", 2, "f", 24, 4, 0.36, 0.9, 0.6, 1, A("Gracia Marina", "Nado y velocidad para ti, y un golpe sónico al enemigo.", "cast", 8, 9, "7fb4d8", "mob.dolphin.attack", [["beam", 4], ["own", "speed", 8, 1], ["own", "water_breathing", 15, 0]])),
  turtle: M("Tortuga", 2, "w", 46, 3, 0.22, 1.2, 0.4, 1, A("Caparazón Ancestral", "Te cubre con un caparazón que reduce mucho el daño.", "aura", 16, 0, "4fae5a", "mob.turtle.ambient", [["own", "resistance", 6, 1], ["taunt", 5]])),
  axolotl: M("Ajolote", 1, "f", 22, 3, 0.3, 0.75, 0.42, 1, A("Regeneración Rosada", "Muerde y te regenera a ti y al ejército.", "hit", 8, 0, "ff9ac8", "mob.axolotl.attack", [["own", "regeneration", 4, 1], ["ally", "regeneration", 4, 0]])),
  nautilus: M("Nautilo", 2, "f", 28, 4, 0.31, 0.9, 0.95, 1, A("Espiral Marina", "Remolino que arrastra a los enemigos hacia el centro.", "cast", 9, 8, "ffb080", "conduit.attack", [["aoe", 6, 2, [["pull", 1.2]]]])),
};

// Variantes antiguas que comparten sombra con la moderna.
export const ALIAS = { villager: "villager_v2", zombie_villager: "zombie_villager_v2" };

export function mobKey(typeId) {
  if (!typeId.startsWith("minecraft:")) return undefined;
  const id = typeId.slice(10), k = ALIAS[id] ?? id;
  return MOBS[k] ? k : undefined;
}

export const RANKS = [
  { n: "Eco", min: 1, c: "§7", hp: 1, dm: 1 },
  { n: "Colmillo", min: 10, c: "§f", hp: 1.4, dm: 1.2 },
  { n: "Centinela", min: 20, c: "§a", hp: 1.9, dm: 1.45 },
  { n: "Verdugo", min: 35, c: "§b", hp: 2.6, dm: 1.75 },
  { n: "Señor de Guerra", min: 50, c: "§6", hp: 3.5, dm: 2.1 },
  { n: "Tirano", min: 70, c: "§c", hp: 4.8, dm: 2.5 },
  { n: "Astro Oscuro", min: 90, c: "§d", hp: 6.5, dm: 3 },
];
export const rankOf = (lvl) => { let i = 0; while (i + 1 < RANKS.length && lvl >= RANKS[i + 1].min) i++; return i; };
export const TIER_LEVEL = [0, 1, 1, 5, 10, 20, 35];   // nivel mínimo con el que nace cada categoría
export const TIER_XP = [0, 8, 20, 40, 80, 500, 3000]; // experiencia que da cada categoría
