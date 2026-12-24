import { world, system, ItemStack, GameMode } from "@minecraft/server";
import { ActionFormData } from "@minecraft/server-ui";
import { LIBROS, VERSION } from "./libros.js";
import { fx, idsEfectos } from "./efectos.js";
import { HECHIZOS } from "./hechizos.js";
import { LIBRO, V, chispa, circulo, sonido, seguro, cargarTemporales } from "./magia.js";

const MANA_MAX = 100, MANA_POR_TICK = 0.4; // 8 de mana por segundo
const TAMANOS = [["Mediano", 0.7], ["Grande", 1], ["Gigante", 1.35]];
const DADO = [[3, 75], [4, 20], [5, 5]];    // probabilidad de cada rareza al romper el sello
const IDS = Object.keys(LIBROS);
const estados = new Map();                  // id del jugador -> estado

const estado = (p) => {
  let e = estados.get(p.id);
  if (!e) estados.set(p.id, (e = { mana: MANA_MAX, pagina: leerPaginas(p), tam: Number(p.getDynamicProperty("grim:tam") ?? 1), escala: 0, listo: {}, lanza: 0, aviso: 0, inclina: 999 }));
  return e;
};
function leerPaginas(p) { try { return JSON.parse(String(p.getDynamicProperty("grim:paginas") ?? "{}")); } catch { return {}; } }
const enMano = (p) => {
  const id = seguro(() => p.getComponent("minecraft:equippable").getEquipment("Mainhand"))?.typeId;
  return id?.startsWith("grim:") && LIBROS[id.slice(5)] ? id.slice(5) : undefined;
};

// ---------- Libro flotante ----------
/** Punto frente al jugador, en la parte baja de la pantalla. Se acerca (y encoge) si hay una pared. */
function lugar(p, tam) {
  const c = p.getHeadLocation(), d = p.getViewDirection(), r = p.getRotation(), v = p.getVelocity();
  const yaw = (r.y * Math.PI) / 180, pit = (r.x * Math.PI) / 180, dist = 1.55 + (tam - 1) * 0.5;
  const arr = { x: -Math.sin(yaw) * Math.sin(pit), y: Math.cos(pit), z: Math.cos(yaw) * Math.sin(pit) };
  const b = seguro(() => p.dimension.getBlockFromRay(c, d, { maxDistance: dist + 0.5, includePassableBlocks: false }));
  const k = b ? Math.max(0.45, Math.min(1, (V.largo(V.menos(V.mas(b.block.location, b.faceLocation), c)) - 0.4) / dist)) : 1;
  return { k, pos: V.mas(V.mas(c, V.por(v, 2)), V.mas(V.por(d, dist * k), V.por(arr, -0.62 * k))) };
}
function guardarLibro(e) {
  const l = e.libro; e.libro = undefined; e.tipo = undefined;
  if (!l?.isValid) return;
  l.setProperty("grim:abierto", false); // se cierra y luego desaparece
  system.runTimeout(() => { if (l.isValid) l.remove(); }, 9);
}
function sacarLibro(p, e, tipo) {
  const l = p.dimension.spawnEntity(LIBRO, lugar(p, e.tam).pos);
  l.setProperty("grim:elemento", LIBROS[tipo].i);
  l.setProperty("grim:pagina", (e.pagina[tipo] ?? 0) + 1);
  l.setProperty("grim:abierto", true);
  e.libro = l; e.tipo = tipo; e.dim = p.dimension.id; e.inclina = 999; e.lanza = 0; e.escala = 0;
  circulo(p.dimension, l.location, LIBROS[tipo].color, 1);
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
  const s = lugar(p, e.tam), escala = s.k * e.tam;
  if (Math.abs(escala - e.escala) > 0.04) { e.escala = escala; e.libro.setProperty("grim:tam", escala); }
  e.libro.teleport(s.pos, { rotation: { x: 0, y: r.y > 0 ? r.y - 180 : r.y + 180 } });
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
function ponerPagina(p, e, tipo, i) {
  e.pagina[tipo] = i; p.setDynamicProperty("grim:paginas", JSON.stringify(e.pagina)); // se recuerda al volver al mundo
  if (e.libro?.isValid && e.tipo === tipo) e.libro.setProperty("grim:pagina", i + 1);
  sonido(p.dimension, "item.book.page_turn", p.location, 1, 1);
  e.aviso = 0; barra(p, e, tipo);
}
/** Pestana para elegir hechizo: icono, nombre, mana y descripcion de cada uno. */
async function menuHechizos(p, e, tipo) {
  const b = LIBROS[tipo], actual = e.pagina[tipo] ?? 0;
  const f = new ActionFormData().title(b.nombre).body(`§7Estrella de ${b.estrella} puntas   §bManá: ${Math.floor(e.mana)}/${MANA_MAX}§r\nElige un hechizo:`);
  HECHIZOS[tipo].forEach((h, i) => f.button(`${i === actual ? "§2» " : ""}§l${h.n}§r §9(${h.m} maná)§r\n§8${h.d}`, `textures/ui/grim/${tipo}${i + 1}`));
  f.button(`Tamaño del libro: ${(TAMANOS.find((t) => t[1] === e.tam) ?? TAMANOS[1])[0]}\n§8Toca para cambiarlo`, "textures/items/grim_grimorios");
  const r = await f.show(p);
  if (r.canceled || r.selection === undefined || !p.isValid) return;
  if (r.selection < 4) return ponerPagina(p, e, tipo, r.selection);
  e.tam = TAMANOS[(TAMANOS.findIndex((t) => t[1] === e.tam) + 1) % TAMANOS.length][1]; p.setDynamicProperty("grim:tam", e.tam);
  return menuHechizos(p, e, tipo);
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
  if (e.libro?.isValid) { e.libro.setProperty("grim:lanza", true); e.lanza = 6; }
  const v = p.getViewDirection();
  fx(p.dimension, "sello_" + tipo, V.mas(p.getHeadLocation(), V.por(v, 2.6)), { dir: v, tam: 0.9, vida: 9 });
  seguro(() => p.playAnimation("animation.grim.lanzar"));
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
  fx(d, "sello_" + k, V.mas(p.location, { x: 0, y: 0.1, z: 0 }), { dir: { x: 0, y: -1, z: 0 }, tam: 1.8, vida: 40 }); fx(d, "impacto_" + k, V.mas(p.location, { x: 0, y: 2.6, z: 0 }), { tam: 1.4, vida: 11 });
  circulo(d, V.mas(p.location, { x: 0, y: 1.2, z: 0 }), b.color, 2);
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
/** Regala un libro "Grimorios" la primera vez y avisa que version esta activa. */
world.afterEvents.playerSpawn.subscribe(({ player: p, initialSpawn }) => {
  if (!initialSpawn) return;
  if (!p.getDynamicProperty("grim:bienvenida")) {
    const resto = p.getComponent("minecraft:inventory").container.addItem(new ItemStack("grim:grimorios", 1));
    if (resto) p.dimension.spawnItem(resto, p.location);
    p.setDynamicProperty("grim:bienvenida", true);
    p.sendMessage("§d§lGrimorios§r §7: tienes un libro nuevo en tu inventario. Selecciónalo y mantén pulsada la pantalla.");
  }
  p.sendMessage(`§d§lGrimorios v${VERSION}§r §7activo. Usar: lanza el hechizo. Agacharse + usar: elegir hechizo.`);
});

world.afterEvents.itemUse.subscribe(({ source: p, itemStack }) => {
  if (itemStack.typeId === "grim:grimorios") return p.getGameMode() === GameMode.Creative ? elegir(p) : romperSello(p);
  const tipo = enMano(p);
  if (!tipo || itemStack.typeId !== "grim:" + tipo) return;
  const e = estado(p);
  if (p.isSneaking) menuHechizos(p, e, tipo).catch(() => {}); else lanzar(p, e, tipo);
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
  const usados = idsEfectos();
  for (const e of estados.values()) if (e.libro) usados.add(e.libro.id);
  for (const id of ["overworld", "nether", "the_end"])
    for (const l of seguro(() => world.getDimension(id).getEntities({ families: ["grimorio"] })) ?? []) if (!usados.has(l.id)) seguro(() => l.remove());
}, 60);
