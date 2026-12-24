import { world, system, ItemStack, GameMode } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { LIBROS } from "./libros.js";
import { HECHIZOS } from "./hechizos.js";
import { LIBRO, V, chispa, circulo, sello, sonido, seguro, cargarTemporales } from "./magia.js";

const MANA_MAX = 100, MANA_POR_TICK = 0.4; // 8 de mana por segundo
const DADO = [[3, 75], [4, 20], [5, 5]];    // probabilidad de cada rareza al romper el sello
const IDS = Object.keys(LIBROS);
const estados = new Map();                  // id del jugador -> estado

const estado = (p) => {
  let e = estados.get(p.id);
  if (!e) estados.set(p.id, (e = { mana: MANA_MAX, pagina: {}, listo: {}, lanza: 0, aviso: 0, inclina: 999 }));
  return e;
};
const enMano = (p) => {
  const id = seguro(() => p.getComponent("minecraft:equippable").getEquipment("Mainhand"))?.typeId;
  return id?.startsWith("grim:") && LIBROS[id.slice(5)] ? id.slice(5) : undefined;
};

// ---------- Libro flotante ----------
/** Punto frente al jugador, siempre en la parte baja de la pantalla. */
function lugar(p) {
  const c = p.getHeadLocation(), d = p.getViewDirection(), r = p.getRotation(), v = p.getVelocity();
  const yaw = (r.y * Math.PI) / 180, pit = (r.x * Math.PI) / 180;
  const arr = { x: -Math.sin(yaw) * Math.sin(pit), y: Math.cos(pit), z: Math.cos(yaw) * Math.sin(pit) };
  return V.mas(V.mas(c, V.por(v, 2)), V.mas(V.por(d, 1.2), V.por(arr, -0.5)));
}
function guardarLibro(e) {
  const l = e.libro; e.libro = undefined; e.tipo = undefined;
  if (!l?.isValid) return;
  l.setProperty("grim:abierto", false); // se cierra y luego desaparece
  system.runTimeout(() => { if (l.isValid) l.remove(); }, 9);
}
function sacarLibro(p, e, tipo) {
  const l = p.dimension.spawnEntity(LIBRO, lugar(p));
  l.setProperty("grim:elemento", LIBROS[tipo].i);
  l.setProperty("grim:pagina", (e.pagina[tipo] ?? 0) + 1);
  l.setProperty("grim:abierto", true);
  e.libro = l; e.tipo = tipo; e.dim = p.dimension.id; e.inclina = 999; e.lanza = 0;
  circulo(p.dimension, lugar(p), LIBROS[tipo].color, 0.7);
  sonido(p.dimension, "item.book.page_turn", p.location, 0.7);
}
function actualizar(p) {
  const e = estado(p);
  e.mana = Math.min(MANA_MAX, e.mana + MANA_POR_TICK);
  const vivo = (p.getComponent("minecraft:health")?.currentValue ?? 0) > 0;
  const tipo = vivo && p.getGameMode() !== GameMode.Spectator ? enMano(p) : undefined;
  if (e.libro && (e.tipo !== tipo || !e.libro.isValid || e.dim !== p.dimension.id)) guardarLibro(e);
  if (!tipo) return;
  if (!e.libro) sacarLibro(p, e, tipo);
  const r = p.getRotation();
  e.libro.teleport(lugar(p), { rotation: { x: 0, y: r.y > 0 ? r.y - 180 : r.y + 180 } });
  if (Math.abs(r.x - e.inclina) > 1) { e.inclina = r.x; e.libro.setProperty("grim:inclina", Math.max(-90, Math.min(90, r.x))); }
  if (e.lanza > 0 && --e.lanza === 0) e.libro.setProperty("grim:lanza", false);
  if (system.currentTick >= e.aviso && system.currentTick % 4 === 0) barra(p, e, tipo);
}
function barra(p, e, tipo) {
  const i = e.pagina[tipo] ?? 0, h = HECHIZOS[tipo][i], n = Math.round(e.mana / 10);
  const falta = ((e.listo[tipo + i] ?? 0) - system.currentTick) / 20;
  const est = falta > 0 ? `§7${falta.toFixed(1)}s` : e.mana < h.m ? "§cSin maná" : "§aListo";
  p.onScreenDisplay.setActionBar(`${LIBROS[tipo].tono}§l${h.n}§r §7(${i + 1}/4)  ${est}\n§b${"|".repeat(n * 2)}§8${"|".repeat(20 - n * 2)} §f${Math.floor(e.mana)} §7(cuesta ${h.m})`);
}
const avisar = (p, e, texto) => { e.aviso = system.currentTick + 30; p.onScreenDisplay.setActionBar(texto); };

// ---------- Usar el libro ----------
function pasarPagina(p, e, tipo) {
  const i = (e.pagina[tipo] = ((e.pagina[tipo] ?? 0) + 1) % 4);
  if (e.libro?.isValid) e.libro.setProperty("grim:pagina", i + 1);
  sonido(p.dimension, "item.book.page_turn", p.location, 1, 1);
  e.aviso = 0; barra(p, e, tipo);
}
function lanzar(p, e, tipo) {
  const i = e.pagina[tipo] ?? 0, h = HECHIZOS[tipo][i], creativo = p.getGameMode() === GameMode.Creative;
  if ((e.listo[tipo + i] ?? 0) > system.currentTick) return;
  if (!creativo && e.mana < h.m) { sonido(p.dimension, "random.fizz", p.location, 1.5, 0.5); return avisar(p, e, `§cNecesitas ${h.m} de maná`); }
  const res = h.f(p, LIBROS[tipo].color);
  if (typeof res === "string") return avisar(p, e, `§e${res}`); // no se pudo: no gasta mana
  if (!creativo) e.mana -= h.m;
  if (res?.mana) e.mana = Math.min(MANA_MAX, e.mana + res.mana);
  e.listo[tipo + i] = system.currentTick + h.cd;
  if (e.libro?.isValid) { e.libro.setProperty("grim:lanza", true); e.lanza = 6; circulo(p.dimension, e.libro.location, LIBROS[tipo].color, 0.6); }
}

// ---------- Rareza ----------
function sortear(minimo = 3) {
  const op = DADO.filter(([r]) => r >= minimo); let x = Math.random() * op.reduce((s, o) => s + o[1], 0), rareza = op[0][0];
  for (const [r, peso] of op) { rareza = r; if ((x -= peso) < 0) break; }
  const lista = IDS.filter((k) => LIBROS[k].estrella === rareza);
  return lista[Math.floor(Math.random() * lista.length)];
}
function romperSello(p, elegido) {
  const eq = p.getComponent("minecraft:equippable"), it = eq.getEquipment("Mainhand");
  if (it?.typeId !== "grim:grimorios") return;
  if (p.getGameMode() !== GameMode.Creative) {
    if (it.amount > 1) { it.amount--; eq.setEquipment("Mainhand", it); } else eq.setEquipment("Mainhand", undefined);
  }
  const k = elegido ?? sortear(), b = LIBROS[k], d = p.dimension;
  const resto = p.getComponent("minecraft:inventory").container.addItem(new ItemStack("grim:" + k, 1));
  if (resto) d.spawnItem(resto, p.location);
  sello(d, p.location, b.color, 4); circulo(d, V.mas(p.location, { x: 0, y: 1.2, z: 0 }), b.color, 2);
  for (let i = 0; i < 24; i++) chispa(d, V.mas(p.location, { x: Math.cos(i) * 1.2, y: i * 0.1, z: Math.sin(i) * 1.2 }), b.color, 0.35);
  sonido(d, b.estrella === 5 ? "mob.enderdragon.growl" : b.estrella === 4 ? "random.toast" : "random.levelup", p.location, 1, 0.8);
  p.sendMessage(`${b.tono}§l${b.nombre}§r §7te ha elegido. Estrella de ${b.estrella} puntas.`);
  if (b.estrella === 5 && !elegido) world.sendMessage(`§4§l¡Un grimorio prohibido ha despertado!§r §7${p.name} obtuvo ${b.tono}${b.nombre}§7.`);
}

/** En creativo, el libro "Grimorios" abre un menu para elegir cualquiera. */
async function elegir(p) {
  const f = new ActionFormData().title("Grimorios").body("Elige un grimorio:");
  for (const k of IDS) f.button(`${LIBROS[k].nombre}\nEstrella de ${LIBROS[k].estrella} puntas`, `textures/items/grim_${k}`);
  const r = await f.show(p);
  if (!r.canceled && p.isValid) romperSello(p, IDS[r.selection]);
}
/** La primera vez que alguien entra al mundo recibe un libro "Grimorios". */
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn || p.getDynamicProperty("grim:bienvenida")) return;
  const resto = p.getComponent("minecraft:inventory").container.addItem(new ItemStack("grim:grimorios", 1));
  if (resto) p.dimension.spawnItem(resto, p.location);
  p.setDynamicProperty("grim:bienvenida", true);
  p.sendMessage("§d§lGrimorios§r §7está activo: tienes un libro nuevo en tu inventario. Selecciónalo y mantén pulsada la pantalla.");
});

world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId === "grim:grimorios") return p.getGameMode() === GameMode.Creative ? elegir(p) : romperSello(p);
  const tipo = enMano(p);
  if (!tipo || itemStack.typeId !== "grim:" + tipo) return;
  const e = estado(p);
  if (p.isSneaking) pasarPagina(p, e, tipo); else lanzar(p, e, tipo);
});

// Los jefes sueltan grimorios raros
world.afterEvents.entityDie.subscribe(({ deadEntity: m }) => {
  const min = { "minecraft:wither": 5, "minecraft:ender_dragon": 5, "minecraft:warden": 4, "minecraft:elder_guardian": 4 }[m.typeId];
  if (min) seguro(() => m.dimension.spawnItem(new ItemStack("grim:" + sortear(min), 1), m.location));
});
world.afterEvents.playerLeave.subscribe(({ playerId }) => { const e = estados.get(playerId); if (e) { guardarLibro(e); estados.delete(playerId); } });
world.afterEvents.worldLoad.subscribe(cargarTemporales);

system.runInterval(() => { for (const p of world.getAllPlayers()) seguro(() => actualizar(p)); }, 1);
// Limpia libros sueltos (por ejemplo, si el mundo se cerro con uno abierto)
system.runInterval(() => {
  const usados = new Set([...estados.values()].map((e) => e.libro?.id));
  for (const id of ["overworld", "nether", "the_end"])
    for (const l of seguro(() => world.getDimension(id).getEntities({ type: LIBRO })) ?? []) if (!usados.has(l.id)) seguro(() => l.remove());
}, 60);
